use std::collections::BTreeMap;

use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};

use crate::errores::ErrorApp;

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NuevaSesion {
    pub dia_id: i64,
    pub fecha: String,
    // En el orden en que se hicieron.
    pub series: Vec<NuevaSerie>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NuevaSerie {
    pub ejercicio_id: i64,
    pub peso_kg: f64,
    pub repeticiones: i64,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Sesion {
    pub id: i64,
    pub fecha: String,
    pub dia_semana: String,
    pub ejercicios: Vec<EjercicioRealizado>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EjercicioRealizado {
    pub ejercicio_id: i64,
    pub nombre: String,
    pub equipamiento: String,
    pub series: Vec<Serie>,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Serie {
    pub peso_kg: f64,
    pub repeticiones: i64,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UltimoRegistro {
    pub fecha: String,
    pub series: Vec<Serie>,
}

// Solo sobre un día de la rutina y con sus ejercicios. Se puede dejar alguno sin series, si no se hizo.
pub fn registrar(conexion: &Connection, nueva: &NuevaSesion) -> Result<i64, ErrorApp> {
    validar_fecha(conexion, &nueva.fecha)?;
    if nueva.series.is_empty() {
        return Err(ErrorApp::Validacion("Cargá al menos una serie".into()));
    }
    for serie in &nueva.series {
        if !serie.peso_kg.is_finite() || serie.peso_kg < 0.0 {
            return Err(ErrorApp::Validacion("El peso no puede ser negativo".into()));
        }
        if serie.repeticiones < 1 {
            return Err(ErrorApp::Validacion("Cada serie necesita al menos una repetición".into()));
        }
        let es_del_dia: bool = conexion.query_row(
            "SELECT EXISTS(SELECT 1 FROM rutina_ejercicios WHERE rutina_dia_id = ?1 AND ejercicio_id = ?2)",
            params![nueva.dia_id, serie.ejercicio_id],
            |fila| fila.get(0),
        )?;
        if !es_del_dia {
            return Err(ErrorApp::Validacion("Hay un ejercicio que no es de ese día de la rutina".into()));
        }
    }

    let transaccion = conexion.unchecked_transaction()?;
    transaccion.execute(
        "INSERT INTO entrenamientos (rutina_dia_id, fecha) VALUES (?1, ?2)",
        params![nueva.dia_id, nueva.fecha],
    )?;
    let id = transaccion.last_insert_rowid();
    let mut numeros: BTreeMap<i64, i64> = BTreeMap::new();
    for serie in &nueva.series {
        let numero = numeros.entry(serie.ejercicio_id).or_insert(0);
        *numero += 1;
        transaccion.execute(
            "INSERT INTO series (entrenamiento_id, ejercicio_id, numero_serie, peso_kg, repeticiones)
             VALUES (?1, ?2, ?3, ?4, ?5)",
            params![id, serie.ejercicio_id, *numero, serie.peso_kg, serie.repeticiones],
        )?;
    }
    transaccion.commit()?;
    Ok(id)
}

// Sesiones entre dos fechas, las dos incluidas.
pub fn listar(conexion: &Connection, desde: &str, hasta: &str) -> Result<Vec<Sesion>, ErrorApp> {
    let mut consulta = conexion.prepare(
        "SELECT e.id, e.fecha, d.dia_semana
         FROM entrenamientos e
         JOIN rutina_dias d ON d.id = e.rutina_dia_id
         WHERE e.fecha BETWEEN ?1 AND ?2
         ORDER BY e.fecha, e.id",
    )?;
    let filas = consulta.query_map(params![desde, hasta], |fila| {
        Ok(Sesion {
            id: fila.get(0)?,
            fecha: fila.get(1)?,
            dia_semana: fila.get(2)?,
            ejercicios: Vec::new(),
        })
    })?;

    let mut sesiones = Vec::new();
    for fila in filas {
        let mut sesion = fila?;
        sesion.ejercicios = ejercicios_de_sesion(conexion, sesion.id)?;
        sesiones.push(sesion);
    }
    Ok(sesiones)
}

fn ejercicios_de_sesion(conexion: &Connection, sesion_id: i64) -> Result<Vec<EjercicioRealizado>, ErrorApp> {
    let mut consulta = conexion.prepare(
        "SELECT s.ejercicio_id, n.nombre, q.nombre, s.peso_kg, s.repeticiones
         FROM series s
         JOIN ejercicios e ON e.id = s.ejercicio_id
         JOIN nombres_ejercicio n ON n.id = e.nombre_ejercicio_id
         JOIN equipamientos q ON q.id = e.equipamiento_id
         WHERE s.entrenamiento_id = ?1
         ORDER BY s.id",
    )?;
    let mut filas = consulta.query(params![sesion_id])?;

    let mut ejercicios: Vec<EjercicioRealizado> = Vec::new();
    while let Some(fila) = filas.next()? {
        let ejercicio_id: i64 = fila.get(0)?;
        let serie = Serie { peso_kg: fila.get(3)?, repeticiones: fila.get(4)? };
        match ejercicios.iter_mut().find(|e| e.ejercicio_id == ejercicio_id) {
            Some(ejercicio) => ejercicio.series.push(serie),
            None => ejercicios.push(EjercicioRealizado {
                ejercicio_id,
                nombre: fila.get(1)?,
                equipamiento: fila.get(2)?,
                series: vec![serie],
            }),
        }
    }
    Ok(ejercicios)
}

pub fn eliminar(conexion: &Connection, id: i64) -> Result<(), ErrorApp> {
    // Las series se borran en cascada.
    let borradas = conexion.execute("DELETE FROM entrenamientos WHERE id = ?1", params![id])?;
    if borradas == 0 {
        return Err(ErrorApp::Validacion("Esa sesión ya no existe".into()));
    }
    Ok(())
}

// Lo último según la fecha de la sesión, no según cuándo se cargó.
pub fn ultimo_registro(conexion: &Connection, ejercicio_id: i64) -> Result<Option<UltimoRegistro>, ErrorApp> {
    let ultima: Option<(i64, String)> = conexion
        .query_row(
            "SELECT e.id, e.fecha FROM entrenamientos e
             WHERE EXISTS (SELECT 1 FROM series s WHERE s.entrenamiento_id = e.id AND s.ejercicio_id = ?1)
             ORDER BY e.fecha DESC, e.id DESC LIMIT 1",
            params![ejercicio_id],
            |fila| Ok((fila.get(0)?, fila.get(1)?)),
        )
        .optional()?;
    let Some((sesion_id, fecha)) = ultima else {
        return Ok(None);
    };

    let mut consulta = conexion.prepare(
        "SELECT peso_kg, repeticiones FROM series
         WHERE entrenamiento_id = ?1 AND ejercicio_id = ?2 ORDER BY numero_serie",
    )?;
    let filas = consulta.query_map(params![sesion_id, ejercicio_id], |fila| {
        Ok(Serie { peso_kg: fila.get(0)?, repeticiones: fila.get(1)? })
    })?;
    let mut series = Vec::new();
    for fila in filas {
        series.push(fila?);
    }
    Ok(Some(UltimoRegistro { fecha, series }))
}

// date() devuelve NULL o corrige la fecha si no es válida, así que solo pasa AAAA-MM-DD exacto.
fn validar_fecha(conexion: &Connection, fecha: &str) -> Result<(), ErrorApp> {
    let (es_valida, es_futura): (bool, bool) = conexion.query_row(
        "SELECT COALESCE(date(?1) = ?1, 0), ?1 > date('now', 'localtime')",
        params![fecha],
        |fila| Ok((fila.get(0)?, fila.get(1)?)),
    )?;
    if !es_valida {
        return Err(ErrorApp::Validacion("La fecha no es válida".into()));
    }
    if es_futura {
        return Err(ErrorApp::Validacion("No se pueden cargar sesiones con fecha futura".into()));
    }
    Ok(())
}
