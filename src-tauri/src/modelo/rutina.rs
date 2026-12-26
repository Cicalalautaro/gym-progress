use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};

use super::ejercicios::normalizar;
use super::sesiones::{self, UltimoRegistro};
use crate::errores::ErrorApp;

// En el orden en que se muestran las columnas de la tabla.
const DIAS_SEMANA: [&str; 7] = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];

const NO_EXISTE: &str = "Esa rutina ya no existe";

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Rutina {
    pub id: i64,
    pub nombre: String,
    pub favorita: bool,
    pub dias: Vec<RutinaDia>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RutinaResumen {
    pub id: i64,
    pub nombre: String,
    pub favorita: bool,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RutinaDia {
    pub id: i64,
    pub dia_semana: String,
    pub ejercicios: Vec<RutinaEjercicio>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RutinaEjercicio {
    pub id: i64,
    pub ejercicio_id: i64,
    pub nombre: String,
    pub equipamiento: String,
    pub series_objetivo: Option<i64>,
    pub repeticiones_objetivo: Option<i64>,
    pub peso_objetivo_kg: Option<f64>,
    pub ultimo_registro: Option<UltimoRegistro>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Objetivos {
    pub series: i64,
    pub repeticiones: i64,
    pub peso_kg: Option<f64>,
}

#[derive(Debug, Clone, Copy, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Direccion {
    Arriba,
    Abajo,
}

pub fn listar(conexion: &Connection) -> Result<Vec<RutinaResumen>, ErrorApp> {
    let mut consulta = conexion.prepare("SELECT id, nombre, favorita FROM rutinas ORDER BY id")?;
    let filas = consulta.query_map([], |fila| {
        Ok(RutinaResumen { id: fila.get(0)?, nombre: fila.get(1)?, favorita: fila.get(2)? })
    })?;

    let mut rutinas = Vec::new();
    for fila in filas {
        rutinas.push(fila?);
    }
    Ok(rutinas)
}

// Sin id, la favorita.
pub fn obtener(conexion: &Connection, id: Option<i64>) -> Result<Option<Rutina>, ErrorApp> {
    let rutina: Option<(i64, String, bool)> = conexion
        .query_row(
            "SELECT id, nombre, favorita FROM rutinas WHERE id = ?1 OR (?1 IS NULL AND favorita = 1)",
            params![id],
            |fila| Ok((fila.get(0)?, fila.get(1)?, fila.get(2)?)),
        )
        .optional()?;
    let Some((id, nombre, favorita)) = rutina else {
        return Ok(None);
    };

    let mut consulta = conexion.prepare("SELECT id, dia_semana FROM rutina_dias WHERE rutina_id = ?1")?;
    let filas = consulta.query_map(params![id], |fila| {
        Ok(RutinaDia {
            id: fila.get(0)?,
            dia_semana: fila.get(1)?,
            ejercicios: Vec::new(),
        })
    })?;

    let mut dias = Vec::new();
    for fila in filas {
        let mut dia = fila?;
        dia.ejercicios = ejercicios_del_dia(conexion, dia.id)?;
        dias.push(dia);
    }
    dias.sort_by_key(|dia| orden_en_semana(&dia.dia_semana));

    Ok(Some(Rutina { id, nombre, favorita, dias }))
}

fn ejercicios_del_dia(conexion: &Connection, dia_id: i64) -> Result<Vec<RutinaEjercicio>, ErrorApp> {
    let mut consulta = conexion.prepare(
        "SELECT r.id, r.ejercicio_id, n.nombre, q.nombre,
                r.series_objetivo, r.repeticiones_objetivo, r.peso_objetivo_kg
         FROM rutina_ejercicios r
         JOIN ejercicios e ON e.id = r.ejercicio_id
         JOIN nombres_ejercicio n ON n.id = e.nombre_ejercicio_id
         JOIN equipamientos q ON q.id = e.equipamiento_id
         WHERE r.rutina_dia_id = ?1
         ORDER BY r.posicion",
    )?;
    let filas = consulta.query_map(params![dia_id], |fila| {
        Ok(RutinaEjercicio {
            id: fila.get(0)?,
            ejercicio_id: fila.get(1)?,
            nombre: fila.get(2)?,
            equipamiento: fila.get(3)?,
            series_objetivo: fila.get(4)?,
            repeticiones_objetivo: fila.get(5)?,
            peso_objetivo_kg: fila.get(6)?,
            ultimo_registro: None,
        })
    })?;

    let mut ejercicios = Vec::new();
    for fila in filas {
        let mut ejercicio = fila?;
        ejercicio.ultimo_registro = sesiones::ultimo_registro(conexion, ejercicio.ejercicio_id)?;
        ejercicios.push(ejercicio);
    }
    Ok(ejercicios)
}

// Por ejemplo "lunes de Fuerza".
pub fn dias_con_ejercicio(conexion: &Connection, ejercicio_id: i64) -> Result<Vec<String>, ErrorApp> {
    let mut consulta = conexion.prepare(
        "SELECT u.id, d.dia_semana, u.nombre FROM rutina_ejercicios r
         JOIN rutina_dias d ON d.id = r.rutina_dia_id
         JOIN rutinas u ON u.id = d.rutina_id
         WHERE r.ejercicio_id = ?1",
    )?;
    let filas = consulta.query_map(params![ejercicio_id], |fila| {
        Ok((fila.get(0)?, fila.get(1)?, fila.get(2)?))
    })?;

    let mut dias: Vec<(i64, String, String)> = Vec::new();
    for fila in filas {
        dias.push(fila?);
    }
    dias.sort_by_key(|(rutina_id, dia, _)| (*rutina_id, orden_en_semana(dia)));
    Ok(dias.into_iter().map(|(_, dia, rutina)| format!("{dia} de {rutina}")).collect())
}

fn orden_en_semana(dia: &str) -> Option<usize> {
    DIAS_SEMANA.iter().position(|nombre| *nombre == dia)
}

// La primera queda como favorita.
pub fn crear(conexion: &Connection, nombre: &str) -> Result<i64, ErrorApp> {
    let nombre = validar_nombre(conexion, nombre, None)?;
    conexion.execute(
        "INSERT INTO rutinas (nombre, favorita) VALUES (?1, NOT EXISTS (SELECT 1 FROM rutinas))",
        params![nombre],
    )?;
    Ok(conexion.last_insert_rowid())
}

pub fn renombrar(conexion: &Connection, id: i64, nombre: &str) -> Result<(), ErrorApp> {
    let nombre = validar_nombre(conexion, nombre, Some(id))?;
    let editadas = conexion.execute("UPDATE rutinas SET nombre = ?1 WHERE id = ?2", params![nombre, id])?;
    exigir_encontrado(editadas, NO_EXISTE)
}

pub fn marcar_favorita(conexion: &Connection, id: i64) -> Result<(), ErrorApp> {
    // Hay una sola favorita: primero se desmarca la anterior. Si el id no existe, no queda nada a medias.
    let transaccion = conexion.unchecked_transaction()?;
    transaccion.execute("UPDATE rutinas SET favorita = 0 WHERE favorita = 1", [])?;
    let marcadas = transaccion.execute("UPDATE rutinas SET favorita = 1 WHERE id = ?1", params![id])?;
    exigir_encontrado(marcadas, NO_EXISTE)?;
    transaccion.commit()?;
    Ok(())
}

// Las sesiones registradas se conservan: no dependen de la rutina. Si era la favorita, pasa a serlo la más vieja.
pub fn eliminar(conexion: &Connection, id: i64) -> Result<(), ErrorApp> {
    let transaccion = conexion.unchecked_transaction()?;
    let borradas = transaccion.execute("DELETE FROM rutinas WHERE id = ?1", params![id])?;
    exigir_encontrado(borradas, NO_EXISTE)?;
    transaccion.execute(
        "UPDATE rutinas SET favorita = 1
         WHERE id = (SELECT MIN(id) FROM rutinas) AND NOT EXISTS (SELECT 1 FROM rutinas WHERE favorita = 1)",
        [],
    )?;
    transaccion.commit()?;
    Ok(())
}

pub fn agregar_dia(conexion: &Connection, rutina_id: i64, dia_semana: &str) -> Result<i64, ErrorApp> {
    if !DIAS_SEMANA.contains(&dia_semana) {
        return Err(ErrorApp::Validacion(format!("\"{dia_semana}\" no es un día de la semana")));
    }
    let existe: bool = conexion.query_row(
        "SELECT EXISTS(SELECT 1 FROM rutinas WHERE id = ?1)",
        params![rutina_id],
        |fila| fila.get(0),
    )?;
    if !existe {
        return Err(ErrorApp::Validacion(NO_EXISTE.into()));
    }

    let ya_existe: bool = conexion.query_row(
        "SELECT EXISTS(SELECT 1 FROM rutina_dias WHERE rutina_id = ?1 AND dia_semana = ?2)",
        params![rutina_id, dia_semana],
        |fila| fila.get(0),
    )?;
    if ya_existe {
        return Err(ErrorApp::Validacion(format!("La rutina ya tiene el día {dia_semana}")));
    }

    conexion.execute(
        "INSERT INTO rutina_dias (rutina_id, dia_semana) VALUES (?1, ?2)",
        params![rutina_id, dia_semana],
    )?;
    Ok(conexion.last_insert_rowid())
}

pub fn quitar_dia(conexion: &Connection, dia_id: i64) -> Result<(), ErrorApp> {
    let borrados = conexion.execute("DELETE FROM rutina_dias WHERE id = ?1", params![dia_id])?;
    exigir_encontrado(borrados, "Ese día ya no está en la rutina")
}

pub fn agregar_ejercicio(
    conexion: &Connection,
    dia_id: i64,
    ejercicio_id: i64,
    objetivos: &Objetivos,
) -> Result<i64, ErrorApp> {
    validar_objetivos(objetivos)?;

    // Las series apuntan al ejercicio y no a la celda: repetido en un día, no se podrían distinguir.
    let ya_existe: bool = conexion.query_row(
        "SELECT EXISTS(SELECT 1 FROM rutina_ejercicios WHERE rutina_dia_id = ?1 AND ejercicio_id = ?2)",
        params![dia_id, ejercicio_id],
        |fila| fila.get(0),
    )?;
    if ya_existe {
        return Err(ErrorApp::Validacion("Ese ejercicio ya está en ese día".into()));
    }

    conexion.execute(
        "INSERT INTO rutina_ejercicios
            (rutina_dia_id, ejercicio_id, posicion, series_objetivo, repeticiones_objetivo, peso_objetivo_kg)
         VALUES (?1, ?2,
            (SELECT COALESCE(MAX(posicion), 0) + 1 FROM rutina_ejercicios WHERE rutina_dia_id = ?1),
            ?3, ?4, ?5)",
        params![dia_id, ejercicio_id, objetivos.series, objetivos.repeticiones, objetivos.peso_kg],
    )?;
    Ok(conexion.last_insert_rowid())
}

pub fn editar_objetivos(conexion: &Connection, id: i64, objetivos: &Objetivos) -> Result<(), ErrorApp> {
    validar_objetivos(objetivos)?;
    let editados = conexion.execute(
        "UPDATE rutina_ejercicios
         SET series_objetivo = ?1, repeticiones_objetivo = ?2, peso_objetivo_kg = ?3
         WHERE id = ?4",
        params![objetivos.series, objetivos.repeticiones, objetivos.peso_kg, id],
    )?;
    exigir_encontrado(editados, "Ese ejercicio ya no está en la rutina")
}

// Solo lo saca de la rutina: el ejercicio y sus series registradas se conservan.
pub fn quitar_ejercicio(conexion: &Connection, id: i64) -> Result<(), ErrorApp> {
    let borrados = conexion.execute("DELETE FROM rutina_ejercicios WHERE id = ?1", params![id])?;
    exigir_encontrado(borrados, "Ese ejercicio ya no está en la rutina")
}

// Intercambia la posición con el vecino. Si ya está en el borde, no hace nada.
pub fn mover_ejercicio(conexion: &Connection, id: i64, direccion: Direccion) -> Result<(), ErrorApp> {
    let actual: Option<(i64, i64)> = conexion
        .query_row(
            "SELECT rutina_dia_id, posicion FROM rutina_ejercicios WHERE id = ?1",
            params![id],
            |fila| Ok((fila.get(0)?, fila.get(1)?)),
        )
        .optional()?;
    let Some((dia_id, posicion)) = actual else {
        return Err(ErrorApp::Validacion("Ese ejercicio ya no está en la rutina".into()));
    };

    let sql_vecino = match direccion {
        Direccion::Arriba => {
            "SELECT id, posicion FROM rutina_ejercicios
             WHERE rutina_dia_id = ?1 AND posicion < ?2 ORDER BY posicion DESC LIMIT 1"
        }
        Direccion::Abajo => {
            "SELECT id, posicion FROM rutina_ejercicios
             WHERE rutina_dia_id = ?1 AND posicion > ?2 ORDER BY posicion LIMIT 1"
        }
    };
    let vecino: Option<(i64, i64)> = conexion
        .query_row(sql_vecino, params![dia_id, posicion], |fila| Ok((fila.get(0)?, fila.get(1)?)))
        .optional()?;
    let Some((vecino_id, vecino_posicion)) = vecino else {
        return Ok(());
    };

    // La posición es única por día: se libera con un valor temporal antes de intercambiar.
    let cambiar = "UPDATE rutina_ejercicios SET posicion = ?1 WHERE id = ?2";
    let transaccion = conexion.unchecked_transaction()?;
    transaccion.execute(cambiar, params![-1, id])?;
    transaccion.execute(cambiar, params![posicion, vecino_id])?;
    transaccion.execute(cambiar, params![vecino_posicion, id])?;
    transaccion.commit()?;
    Ok(())
}

// Dos rutinas no pueden llamarse igual: no se distinguirían en el selector.
fn validar_nombre<'a>(conexion: &Connection, nombre: &'a str, propia: Option<i64>) -> Result<&'a str, ErrorApp> {
    let nombre = nombre.trim();
    if nombre.is_empty() {
        return Err(ErrorApp::Validacion("El nombre no puede estar vacío".into()));
    }
    let clave = normalizar(nombre);
    if listar(conexion)?.iter().any(|rutina| Some(rutina.id) != propia && normalizar(&rutina.nombre) == clave) {
        return Err(ErrorApp::Validacion(format!("Ya hay una rutina que se llama \"{nombre}\"")));
    }
    Ok(nombre)
}

fn validar_objetivos(objetivos: &Objetivos) -> Result<(), ErrorApp> {
    if objetivos.series < 1 || objetivos.repeticiones < 1 {
        return Err(ErrorApp::Validacion("Las series y repeticiones deben ser al menos 1".into()));
    }
    if objetivos.peso_kg.is_some_and(|peso| !peso.is_finite() || peso < 0.0) {
        return Err(ErrorApp::Validacion("El peso objetivo no puede ser negativo".into()));
    }
    Ok(())
}

fn exigir_encontrado(filas: usize, mensaje: &str) -> Result<(), ErrorApp> {
    if filas == 0 {
        return Err(ErrorApp::Validacion(mensaje.into()));
    }
    Ok(())
}
