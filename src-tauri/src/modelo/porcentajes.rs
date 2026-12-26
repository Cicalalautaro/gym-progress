use std::collections::HashSet;

use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};

use crate::errores::ErrorApp;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AsignacionPorcentaje {
    pub grupo_muscular_id: i64,
    pub porcentaje: i64,
}

// Reglas: al menos una asignación, solo hojas, sin repetidos, cada porcentaje entre 1 y 100, y suma 100.
pub fn validar(conexion: &Connection, asignaciones: &[AsignacionPorcentaje]) -> Result<(), ErrorApp> {
    if asignaciones.is_empty() {
        return Err(ErrorApp::Validacion("Asigná al menos un grupo muscular".into()));
    }

    let mut vistos = HashSet::new();
    let mut suma: i64 = 0;

    for asignacion in asignaciones {
        if !(1..=100).contains(&asignacion.porcentaje) {
            return Err(ErrorApp::Validacion("Cada porcentaje debe estar entre 1 y 100".into()));
        }
        if !vistos.insert(asignacion.grupo_muscular_id) {
            return Err(ErrorApp::Validacion("Un grupo muscular aparece más de una vez".into()));
        }

        let hijos: i64 = conexion.query_row(
            "SELECT COUNT(*) FROM grupos_musculares WHERE padre_id = ?1",
            params![asignacion.grupo_muscular_id],
            |fila| fila.get(0),
        )?;
        if hijos > 0 {
            let nombre: String = conexion.query_row(
                "SELECT nombre FROM grupos_musculares WHERE id = ?1",
                params![asignacion.grupo_muscular_id],
                |fila| fila.get(0),
            )?;
            return Err(ErrorApp::Validacion(format!(
                "\"{nombre}\" es un grupo padre: asigná el porcentaje a sus subgrupos"
            )));
        }

        suma += asignacion.porcentaje;
    }

    if suma != 100 {
        return Err(ErrorApp::Validacion(format!(
            "Los porcentajes suman {suma} y deben sumar 100"
        )));
    }
    Ok(())
}

// Plantilla del nombre. Un nombre propio no tiene, y devuelve una lista vacía.
pub fn predeterminados(
    conexion: &Connection,
    nombre_ejercicio_id: i64,
) -> Result<Vec<AsignacionPorcentaje>, ErrorApp> {
    leer(
        conexion,
        "SELECT grupo_muscular_id, porcentaje FROM porcentajes_predeterminados
         WHERE nombre_ejercicio_id = ?1 ORDER BY porcentaje DESC, grupo_muscular_id",
        nombre_ejercicio_id,
    )
}

pub fn de_ejercicio(conexion: &Connection, ejercicio_id: i64) -> Result<Vec<AsignacionPorcentaje>, ErrorApp> {
    leer(
        conexion,
        "SELECT grupo_muscular_id, porcentaje FROM ejercicio_porcentajes
         WHERE ejercicio_id = ?1 ORDER BY porcentaje DESC, grupo_muscular_id",
        ejercicio_id,
    )
}

pub fn insertar(
    conexion: &Connection,
    ejercicio_id: i64,
    asignaciones: &[AsignacionPorcentaje],
) -> Result<(), ErrorApp> {
    for asignacion in asignaciones {
        conexion.execute(
            "INSERT INTO ejercicio_porcentajes (ejercicio_id, grupo_muscular_id, porcentaje) VALUES (?1, ?2, ?3)",
            params![ejercicio_id, asignacion.grupo_muscular_id, asignacion.porcentaje],
        )?;
    }
    Ok(())
}

fn leer(conexion: &Connection, sql: &str, id: i64) -> Result<Vec<AsignacionPorcentaje>, ErrorApp> {
    let mut consulta = conexion.prepare(sql)?;
    let filas = consulta.query_map(params![id], |fila| {
        Ok(AsignacionPorcentaje {
            grupo_muscular_id: fila.get(0)?,
            porcentaje: fila.get(1)?,
        })
    })?;

    let mut asignaciones = Vec::new();
    for fila in filas {
        asignaciones.push(fila?);
    }
    Ok(asignaciones)
}
