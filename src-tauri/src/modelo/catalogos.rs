use rusqlite::Connection;
use serde::Serialize;

use crate::errores::ErrorApp;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Equipamiento {
    pub id: i64,
    pub nombre: String,
    pub padre_id: Option<i64>,
}

pub fn listar_equipamientos(conexion: &Connection) -> Result<Vec<Equipamiento>, ErrorApp> {
    let mut consulta = conexion.prepare("SELECT id, nombre, padre_id FROM equipamientos ORDER BY nombre")?;
    let filas = consulta.query_map([], |fila| {
        Ok(Equipamiento {
            id: fila.get(0)?,
            nombre: fila.get(1)?,
            padre_id: fila.get(2)?,
        })
    })?;

    let mut equipamientos = Vec::new();
    for fila in filas {
        equipamientos.push(fila?);
    }
    Ok(equipamientos)
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GrupoMuscular {
    pub id: i64,
    pub nombre: String,
    pub padre_id: Option<i64>,
}

pub fn listar_grupos_musculares(conexion: &Connection) -> Result<Vec<GrupoMuscular>, ErrorApp> {
    let mut consulta = conexion.prepare("SELECT id, nombre, padre_id FROM grupos_musculares ORDER BY id")?;
    let filas = consulta.query_map([], |fila| {
        Ok(GrupoMuscular {
            id: fila.get(0)?,
            nombre: fila.get(1)?,
            padre_id: fila.get(2)?,
        })
    })?;

    let mut grupos = Vec::new();
    for fila in filas {
        grupos.push(fila?);
    }
    Ok(grupos)
}
