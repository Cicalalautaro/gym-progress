use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};

use crate::errores::ErrorApp;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Ejercicio {
    pub id: i64,
    pub nombre: String,
    pub equipamiento: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NuevoEjercicio {
    pub nombre: String,
    pub equipamiento_id: i64,
}

pub fn listar(conexion: &Connection) -> Result<Vec<Ejercicio>, ErrorApp> {
    let mut consulta = conexion.prepare(
        "SELECT e.id, e.nombre, q.nombre
         FROM ejercicios e
         JOIN equipamientos q ON q.id = e.equipamiento_id
         ORDER BY e.nombre",
    )?;
    let filas = consulta.query_map([], |fila| {
        Ok(Ejercicio {
            id: fila.get(0)?,
            nombre: fila.get(1)?,
            equipamiento: fila.get(2)?,
        })
    })?;

    let mut ejercicios = Vec::new();
    for fila in filas {
        ejercicios.push(fila?);
    }
    Ok(ejercicios)
}

pub fn crear(conexion: &Connection, nuevo: &NuevoEjercicio) -> Result<i64, ErrorApp> {
    let nombre = nuevo.nombre.trim();
    if nombre.is_empty() {
        return Err(ErrorApp::Validacion("El nombre no puede estar vacío".into()));
    }

    conexion.execute(
        "INSERT INTO ejercicios (nombre, equipamiento_id) VALUES (?1, ?2)",
        params![nombre, nuevo.equipamiento_id],
    )?;
    Ok(conexion.last_insert_rowid())
}
