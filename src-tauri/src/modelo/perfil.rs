use std::collections::HashSet;

use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};

use crate::errores::ErrorApp;

const SEXOS: [&str; 2] = ["mujer", "hombre"];

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Perfil {
    pub nombre: String,
    pub fecha_nacimiento: String,
    pub sexo: String,
    pub peso_kg: Option<f64>,
    pub altura_cm: Option<i64>,
    pub ejercicio_favorito_id: Option<i64>,
    pub metas: Vec<Meta>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Meta {
    pub ejercicio_id: i64,
    pub series: i64,
    pub repeticiones: i64,
    pub peso_kg: f64,
}

// Lo mejor que se hizo en el ejercicio favorito y en los que tienen meta.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Marca {
    pub ejercicio_id: i64,
    pub nombre: String,
    pub equipamiento: String,
    pub es_favorito: bool,
    pub mejor_kg: Option<f64>,
    pub meta: Option<AvanceMeta>,
}

// Se mide dentro de una misma sesión: 2 series un lunes y 2 el jueves no son 4 series.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AvanceMeta {
    pub series: i64,
    pub repeticiones: i64,
    pub peso_kg: f64,
    // Lo más que se hizo con al menos ese peso y esas repeticiones.
    pub series_logradas: i64,
    // El mayor peso con el que se completaron todas las series y repeticiones.
    pub peso_logrado_kg: Option<f64>,
}

pub fn obtener(conexion: &Connection) -> Result<Option<Perfil>, ErrorApp> {
    let perfil = conexion
        .query_row(
            "SELECT nombre, fecha_nacimiento, sexo, peso_kg, altura_cm, ejercicio_favorito_id FROM perfil",
            [],
            |fila| {
                Ok(Perfil {
                    nombre: fila.get(0)?,
                    fecha_nacimiento: fila.get(1)?,
                    sexo: fila.get(2)?,
                    peso_kg: fila.get(3)?,
                    altura_cm: fila.get(4)?,
                    ejercicio_favorito_id: fila.get(5)?,
                    metas: Vec::new(),
                })
            },
        )
        .optional()?;
    let Some(mut perfil) = perfil else {
        return Ok(None);
    };

    let mut consulta = conexion.prepare("SELECT ejercicio_id, series, repeticiones, peso_kg FROM metas ORDER BY rowid")?;
    let filas = consulta.query_map([], |fila| {
        Ok(Meta {
            ejercicio_id: fila.get(0)?,
            series: fila.get(1)?,
            repeticiones: fila.get(2)?,
            peso_kg: fila.get(3)?,
        })
    })?;
    for fila in filas {
        perfil.metas.push(fila?);
    }
    Ok(Some(perfil))
}

// Reemplaza el perfil completo, incluida la lista de metas.
pub fn guardar(conexion: &Connection, perfil: &Perfil) -> Result<(), ErrorApp> {
    validar(conexion, perfil)?;

    let transaccion = conexion.unchecked_transaction()?;
    transaccion.execute(
        "INSERT OR REPLACE INTO perfil
            (id, nombre, fecha_nacimiento, sexo, peso_kg, altura_cm, ejercicio_favorito_id)
         VALUES (1, ?1, ?2, ?3, ?4, ?5, ?6)",
        params![
            perfil.nombre.trim(),
            perfil.fecha_nacimiento,
            perfil.sexo,
            perfil.peso_kg,
            perfil.altura_cm,
            perfil.ejercicio_favorito_id
        ],
    )?;
    transaccion.execute("DELETE FROM metas", [])?;
    for meta in &perfil.metas {
        transaccion.execute(
            "INSERT INTO metas (ejercicio_id, series, repeticiones, peso_kg) VALUES (?1, ?2, ?3, ?4)",
            params![meta.ejercicio_id, meta.series, meta.repeticiones, meta.peso_kg],
        )?;
    }
    transaccion.commit()?;
    Ok(())
}

pub fn marcas(conexion: &Connection) -> Result<Vec<Marca>, ErrorApp> {
    let mut consulta = conexion.prepare(
        "SELECT e.id, n.nombre, q.nombre, p.id IS NOT NULL AS es_favorito,
                (SELECT MAX(s.peso_kg) FROM series s WHERE s.ejercicio_id = e.id),
                m.series, m.repeticiones, m.peso_kg
         FROM ejercicios e
         JOIN nombres_ejercicio n ON n.id = e.nombre_ejercicio_id
         JOIN equipamientos q ON q.id = e.equipamiento_id
         LEFT JOIN metas m ON m.ejercicio_id = e.id
         LEFT JOIN perfil p ON p.ejercicio_favorito_id = e.id
         WHERE m.ejercicio_id IS NOT NULL OR p.id IS NOT NULL
         ORDER BY es_favorito DESC, n.nombre, q.nombre",
    )?;
    let filas = consulta.query_map([], |fila| {
        let series: Option<i64> = fila.get(5)?;
        let meta = match series {
            Some(series) => Some(AvanceMeta {
                series,
                repeticiones: fila.get(6)?,
                peso_kg: fila.get(7)?,
                series_logradas: 0,
                peso_logrado_kg: None,
            }),
            None => None,
        };
        Ok(Marca {
            ejercicio_id: fila.get(0)?,
            nombre: fila.get(1)?,
            equipamiento: fila.get(2)?,
            es_favorito: fila.get(3)?,
            mejor_kg: fila.get(4)?,
            meta,
        })
    })?;

    let mut marcas = Vec::new();
    for fila in filas {
        let mut marca = fila?;
        if let Some(meta) = &mut marca.meta {
            medir_avance(conexion, marca.ejercicio_id, meta)?;
        }
        marcas.push(marca);
    }
    Ok(marcas)
}

fn medir_avance(conexion: &Connection, ejercicio_id: i64, meta: &mut AvanceMeta) -> Result<(), ErrorApp> {
    meta.series_logradas = conexion.query_row(
        "SELECT COALESCE(MAX(cantidad), 0) FROM (
             SELECT COUNT(*) AS cantidad FROM series
             WHERE ejercicio_id = ?1 AND repeticiones >= ?2 AND peso_kg >= ?3
             GROUP BY entrenamiento_id)",
        params![ejercicio_id, meta.repeticiones, meta.peso_kg],
        |fila| fila.get(0),
    )?;
    // Con las series de cada sesión ordenadas por peso, la número N es la más liviana de las N mejores.
    meta.peso_logrado_kg = conexion.query_row(
        "SELECT MAX(peso_kg) FROM (
             SELECT peso_kg, ROW_NUMBER() OVER (PARTITION BY entrenamiento_id ORDER BY peso_kg DESC) AS puesto
             FROM series WHERE ejercicio_id = ?1 AND repeticiones >= ?2)
         WHERE puesto = ?3",
        params![ejercicio_id, meta.repeticiones, meta.series],
        |fila| fila.get(0),
    )?;
    Ok(())
}

fn validar(conexion: &Connection, perfil: &Perfil) -> Result<(), ErrorApp> {
    if perfil.nombre.trim().is_empty() {
        return Err(ErrorApp::Validacion("Poné tu nombre".into()));
    }
    let fecha_valida: bool = conexion.query_row(
        "SELECT COALESCE(date(?1) = ?1, 0) AND ?1 BETWEEN '1900-01-01' AND date('now', 'localtime')",
        params![perfil.fecha_nacimiento],
        |fila| fila.get(0),
    )?;
    if !fecha_valida {
        return Err(ErrorApp::Validacion("La fecha de nacimiento no es válida".into()));
    }
    if !SEXOS.contains(&perfil.sexo.as_str()) {
        return Err(ErrorApp::Validacion("Elegí tu sexo".into()));
    }
    if perfil.peso_kg.is_some_and(|peso| !peso.is_finite() || peso <= 0.0) {
        return Err(ErrorApp::Validacion("Tu peso tiene que ser mayor que 0".into()));
    }
    if perfil.altura_cm.is_some_and(|altura| altura < 1) {
        return Err(ErrorApp::Validacion("Tu altura tiene que ser mayor que 0".into()));
    }

    let mut vistos = HashSet::new();
    for meta in &perfil.metas {
        if meta.series < 1 || meta.repeticiones < 1 {
            return Err(ErrorApp::Validacion("Cada objetivo necesita al menos 1 serie y 1 repetición".into()));
        }
        if !meta.peso_kg.is_finite() || meta.peso_kg < 0.0 {
            return Err(ErrorApp::Validacion("El peso de un objetivo no puede ser negativo".into()));
        }
        if !vistos.insert(meta.ejercicio_id) {
            return Err(ErrorApp::Validacion("Hay un ejercicio con más de un objetivo".into()));
        }
    }
    for id in vistos.into_iter().chain(perfil.ejercicio_favorito_id) {
        let existe: bool =
            conexion.query_row("SELECT EXISTS(SELECT 1 FROM ejercicios WHERE id = ?1)", params![id], |fila| {
                fila.get(0)
            })?;
        if !existe {
            return Err(ErrorApp::Validacion("Hay un ejercicio que ya no existe".into()));
        }
    }
    Ok(())
}
