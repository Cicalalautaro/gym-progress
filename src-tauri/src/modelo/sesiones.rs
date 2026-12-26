use std::collections::BTreeMap;

use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};

use crate::errores::ErrorApp;

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NuevaSesion {
    // El día de rutina que se entrenó. Sin día, es una sesión sin rutina.
    pub dia_id: Option<i64>,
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
    // Como se llamaban al registrarla. La rutina puede haber cambiado o no existir más.
    pub rutina: Option<String>,
    pub dia_semana: Option<String>,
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

// Lo hecho de un ejercicio en una sesión, con los totales que se grafican.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RegistroEjercicio {
    pub sesion_id: i64,
    pub fecha: String,
    pub series: Vec<Serie>,
    pub peso_maximo_kg: f64,
    pub volumen_kg: f64,
    pub repeticiones: i64,
}

// El día de rutina es solo una etiqueta: la sesión puede tener cualquier ejercicio cargado.
pub fn registrar(conexion: &Connection, nueva: &NuevaSesion) -> Result<i64, ErrorApp> {
    validar_fecha(conexion, &nueva.fecha)?;
    let (rutina, dia_semana) = match nueva.dia_id {
        Some(dia_id) => {
            let (rutina, dia_semana) = rutina_y_dia(conexion, dia_id)?;
            (Some(rutina), Some(dia_semana))
        }
        None => (None, None),
    };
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
        let existe: bool = conexion.query_row(
            "SELECT EXISTS(SELECT 1 FROM ejercicios WHERE id = ?1)",
            params![serie.ejercicio_id],
            |fila| fila.get(0),
        )?;
        if !existe {
            return Err(ErrorApp::Validacion("Hay un ejercicio que ya no existe".into()));
        }
    }

    let transaccion = conexion.unchecked_transaction()?;
    transaccion.execute(
        "INSERT INTO entrenamientos (fecha, rutina, dia_semana) VALUES (?1, ?2, ?3)",
        params![nueva.fecha, rutina, dia_semana],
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
        "SELECT id, fecha, rutina, dia_semana
         FROM entrenamientos
         WHERE fecha BETWEEN ?1 AND ?2
         ORDER BY fecha, id",
    )?;
    let filas = consulta.query_map(params![desde, hasta], |fila| {
        Ok(Sesion {
            id: fila.get(0)?,
            fecha: fila.get(1)?,
            rutina: fila.get(2)?,
            dia_semana: fila.get(3)?,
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

// Todas las sesiones de un ejercicio, de la más vieja a la más nueva. No depende de que siga en la rutina.
pub fn historial(conexion: &Connection, ejercicio_id: i64) -> Result<Vec<RegistroEjercicio>, ErrorApp> {
    let mut consulta = conexion.prepare(
        "SELECT e.id, e.fecha, s.peso_kg, s.repeticiones
         FROM series s
         JOIN entrenamientos e ON e.id = s.entrenamiento_id
         WHERE s.ejercicio_id = ?1
         ORDER BY e.fecha, e.id, s.numero_serie",
    )?;
    let mut filas = consulta.query(params![ejercicio_id])?;

    let mut registros: Vec<RegistroEjercicio> = Vec::new();
    while let Some(fila) = filas.next()? {
        let sesion_id: i64 = fila.get(0)?;
        let serie = Serie { peso_kg: fila.get(2)?, repeticiones: fila.get(3)? };
        if registros.last().map(|registro| registro.sesion_id) != Some(sesion_id) {
            registros.push(RegistroEjercicio {
                sesion_id,
                fecha: fila.get(1)?,
                series: Vec::new(),
                peso_maximo_kg: 0.0,
                volumen_kg: 0.0,
                repeticiones: 0,
            });
        }
        if let Some(registro) = registros.last_mut() {
            registro.peso_maximo_kg = registro.peso_maximo_kg.max(serie.peso_kg);
            registro.volumen_kg += serie.peso_kg * serie.repeticiones as f64;
            registro.repeticiones += serie.repeticiones;
            registro.series.push(serie);
        }
    }
    Ok(registros)
}

fn rutina_y_dia(conexion: &Connection, dia_id: i64) -> Result<(String, String), ErrorApp> {
    conexion
        .query_row(
            "SELECT r.nombre, d.dia_semana FROM rutina_dias d
             JOIN rutinas r ON r.id = d.rutina_id WHERE d.id = ?1",
            params![dia_id],
            |fila| Ok((fila.get(0)?, fila.get(1)?)),
        )
        .optional()?
        .ok_or_else(|| ErrorApp::Validacion("Ese día ya no está en la rutina".into()))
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
