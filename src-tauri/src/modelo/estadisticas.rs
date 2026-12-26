use std::collections::{BTreeMap, HashSet};

use rusqlite::Connection;
use serde::Serialize;

use super::catalogos;
use crate::errores::ErrorApp;

// Por debajo de este porcentaje, un ejercicio no cuenta para el músculo.
const UMBRAL_PARTICIPACION: i64 = 20;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TrabajoMusculo {
    pub grupo_muscular_id: i64,
    pub nombre: String,
    pub ejercicios: usize,
    pub series: i64,
    pub subgrupos: Vec<TrabajoMusculo>,
}

// Series de un ejercicio y cómo se reparten. Hoy salen de la rutina; las sesiones pueden usar el mismo cálculo.
struct Trabajo {
    ejercicio_id: i64,
    series: i64,
    porcentajes: Vec<(i64, i64)>, // (grupo muscular, porcentaje)
}

// Lo que la rutina planifica para una semana, por músculo. Incluye los músculos sin trabajo.
pub fn resumen_de_rutina(conexion: &Connection) -> Result<Vec<TrabajoMusculo>, ErrorApp> {
    let mut consulta = conexion.prepare(
        "SELECT r.id, r.ejercicio_id, COALESCE(r.series_objetivo, 0), p.grupo_muscular_id, p.porcentaje
         FROM rutina_ejercicios r
         JOIN ejercicio_porcentajes p ON p.ejercicio_id = r.ejercicio_id",
    )?;
    let mut filas = consulta.query([])?;

    let mut trabajos: BTreeMap<i64, Trabajo> = BTreeMap::new();
    while let Some(fila) = filas.next()? {
        let (ejercicio_id, series) = (fila.get(1)?, fila.get(2)?);
        trabajos
            .entry(fila.get(0)?)
            .or_insert_with(|| Trabajo { ejercicio_id, series, porcentajes: Vec::new() })
            .porcentajes
            .push((fila.get(3)?, fila.get(4)?));
    }

    por_musculo(conexion, &trabajos.into_values().collect::<Vec<_>>())
}

fn por_musculo(conexion: &Connection, trabajos: &[Trabajo]) -> Result<Vec<TrabajoMusculo>, ErrorApp> {
    let grupos = catalogos::listar_grupos_musculares(conexion)?;

    let mut resumen = Vec::new();
    for raiz in grupos.iter().filter(|grupo| grupo.padre_id.is_none()) {
        let mut subgrupos = Vec::new();
        let mut ids = vec![raiz.id];
        for hijo in grupos.iter().filter(|grupo| grupo.padre_id == Some(raiz.id)) {
            ids.push(hijo.id);
            subgrupos.push(medir(hijo.id, &hijo.nombre, &[hijo.id], trabajos));
        }
        ordenar(&mut subgrupos);

        let mut total = medir(raiz.id, &raiz.nombre, &ids, trabajos);
        total.subgrupos = subgrupos;
        resumen.push(total);
    }
    ordenar(&mut resumen);
    Ok(resumen)
}

// En un grupo con subgrupos se suman los porcentajes y cada serie cuenta una sola vez:
// 4 series de press banca son 4 de tríceps, no 4 por cada cabeza.
fn medir(id: i64, nombre: &str, ids: &[i64], trabajos: &[Trabajo]) -> TrabajoMusculo {
    let mut ejercicios = HashSet::new();
    let mut series = 0;
    for trabajo in trabajos {
        let porcentaje: i64 = trabajo
            .porcentajes
            .iter()
            .filter(|(grupo, _)| ids.contains(grupo))
            .map(|(_, porcentaje)| porcentaje)
            .sum();
        if porcentaje >= UMBRAL_PARTICIPACION {
            ejercicios.insert(trabajo.ejercicio_id);
            series += trabajo.series;
        }
    }
    TrabajoMusculo {
        grupo_muscular_id: id,
        nombre: nombre.to_string(),
        ejercicios: ejercicios.len(),
        series,
        subgrupos: Vec::new(),
    }
}

// De más a menos series. El orden es estable: los empates quedan como en el catálogo.
fn ordenar(musculos: &mut [TrabajoMusculo]) {
    musculos.sort_by_key(|musculo| -musculo.series);
}
