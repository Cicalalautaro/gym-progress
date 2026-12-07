use rusqlite::Connection;
use serde::Serialize;

use crate::errores::ErrorApp;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Equipamiento {
    pub id: i64,
    pub nombre: String,
}

pub fn listar_equipamientos(conexion: &Connection) -> Result<Vec<Equipamiento>, ErrorApp> {
    let mut consulta = conexion.prepare("SELECT id, nombre FROM equipamientos ORDER BY nombre")?;
    let filas = consulta.query_map([], |fila| {
        Ok(Equipamiento {
            id: fila.get(0)?,
            nombre: fila.get(1)?,
        })
    })?;

    let mut equipamientos = Vec::new();
    for fila in filas {
        equipamientos.push(fila?);
    }
    Ok(equipamientos)
}
