use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};

use super::porcentajes::{self, AsignacionPorcentaje};
use super::rutina;
use crate::errores::ErrorApp;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NombreEjercicio {
    pub id: i64,
    pub nombre: String,
    pub origen: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EjercicioResumen {
    pub id: i64,
    pub nombre: String,
    pub equipamiento: String,
    pub porcentajes: Vec<AsignacionPorcentaje>,
    // La plantilla de su nombre. Vacía si el nombre es propio.
    pub predeterminados: Vec<AsignacionPorcentaje>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NuevoEjercicio {
    pub nombre_ejercicio_id: i64,
    pub equipamiento_id: i64,
    // Si no viene, se copia la configuración predeterminada del nombre.
    pub porcentajes: Option<Vec<AsignacionPorcentaje>>,
}

// Clave de comparación: minúsculas, sin acentos, espacios simples.
pub fn normalizar(texto: &str) -> String {
    texto
        .trim()
        .to_lowercase()
        .chars()
        .map(quitar_acento)
        .collect::<String>()
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

fn quitar_acento(caracter: char) -> char {
    match caracter {
        'á' | 'à' | 'ä' => 'a',
        'é' | 'è' | 'ë' => 'e',
        'í' | 'ì' | 'ï' => 'i',
        'ó' | 'ò' | 'ö' => 'o',
        'ú' | 'ù' | 'ü' => 'u',
        'ñ' => 'n',
        otro => otro,
    }
}

fn mapear_nombre(fila: &rusqlite::Row) -> rusqlite::Result<NombreEjercicio> {
    Ok(NombreEjercicio {
        id: fila.get(0)?,
        nombre: fila.get(1)?,
        origen: fila.get(2)?,
    })
}

pub fn listar_nombres(conexion: &Connection) -> Result<Vec<NombreEjercicio>, ErrorApp> {
    let mut consulta = conexion.prepare("SELECT id, nombre, origen FROM nombres_ejercicio ORDER BY nombre")?;
    let filas = consulta.query_map([], mapear_nombre)?;

    let mut nombres = Vec::new();
    for fila in filas {
        nombres.push(fila?);
    }
    Ok(nombres)
}

pub fn crear_nombre_usuario(conexion: &Connection, nombre: &str) -> Result<i64, ErrorApp> {
    let nombre = nombre.trim();
    if nombre.is_empty() {
        return Err(ErrorApp::Validacion("El nombre no puede estar vacío".into()));
    }

    let clave = normalizar(nombre);
    let existente: Option<String> = conexion
        .query_row(
            "SELECT nombre FROM nombres_ejercicio WHERE clave = ?1",
            params![clave],
            |fila| fila.get(0),
        )
        .optional()?;
    if let Some(existente) = existente {
        return Err(ErrorApp::Validacion(format!("Ya existe \"{existente}\"")));
    }

    conexion.execute(
        "INSERT INTO nombres_ejercicio (nombre, clave, origen) VALUES (?1, ?2, 'usuario')",
        params![nombre, clave],
    )?;
    Ok(conexion.last_insert_rowid())
}

// Nombres que se parecen al escrito: uno contiene al otro. Con menos de 3 letras no avisa.
pub fn buscar_parecidos(conexion: &Connection, nombre: &str) -> Result<Vec<NombreEjercicio>, ErrorApp> {
    let clave = normalizar(nombre);
    if clave.chars().count() < 3 {
        return Ok(Vec::new());
    }

    let mut consulta = conexion.prepare(
        "SELECT id, nombre, origen FROM nombres_ejercicio
         WHERE instr(clave, ?1) > 0 OR instr(?1, clave) > 0
         ORDER BY nombre",
    )?;
    let filas = consulta.query_map(params![clave], mapear_nombre)?;

    let mut parecidos = Vec::new();
    for fila in filas {
        parecidos.push(fila?);
    }
    Ok(parecidos)
}

pub fn listar(conexion: &Connection) -> Result<Vec<EjercicioResumen>, ErrorApp> {
    let mut consulta = conexion.prepare(
        "SELECT e.id, n.nombre, q.nombre, n.id
         FROM ejercicios e
         JOIN nombres_ejercicio n ON n.id = e.nombre_ejercicio_id
         JOIN equipamientos q ON q.id = e.equipamiento_id
         ORDER BY n.nombre, q.nombre",
    )?;
    let filas = consulta.query_map([], |fila| {
        let ejercicio = EjercicioResumen {
            id: fila.get(0)?,
            nombre: fila.get(1)?,
            equipamiento: fila.get(2)?,
            porcentajes: Vec::new(),
            predeterminados: Vec::new(),
        };
        Ok((ejercicio, fila.get(3)?))
    })?;

    let mut ejercicios = Vec::new();
    for fila in filas {
        let (mut ejercicio, nombre_ejercicio_id) = fila?;
        ejercicio.porcentajes = porcentajes::de_ejercicio(conexion, ejercicio.id)?;
        ejercicio.predeterminados = porcentajes::predeterminados(conexion, nombre_ejercicio_id)?;
        ejercicios.push(ejercicio);
    }
    Ok(ejercicios)
}

pub fn crear(conexion: &Connection, nuevo: &NuevoEjercicio) -> Result<i64, ErrorApp> {
    let ya_existe: bool = conexion.query_row(
        "SELECT EXISTS(SELECT 1 FROM ejercicios WHERE nombre_ejercicio_id = ?1 AND equipamiento_id = ?2)",
        params![nuevo.nombre_ejercicio_id, nuevo.equipamiento_id],
        |fila| fila.get(0),
    )?;
    if ya_existe {
        return Err(ErrorApp::Validacion("Ya existe ese ejercicio con ese equipamiento".into()));
    }

    let asignaciones = match &nuevo.porcentajes {
        Some(propios) => propios.clone(),
        None => porcentajes::predeterminados(conexion, nuevo.nombre_ejercicio_id)?,
    };
    porcentajes::validar(conexion, &asignaciones)?;

    let transaccion = conexion.unchecked_transaction()?;
    transaccion.execute(
        "INSERT INTO ejercicios (nombre_ejercicio_id, equipamiento_id) VALUES (?1, ?2)",
        params![nuevo.nombre_ejercicio_id, nuevo.equipamiento_id],
    )?;
    let id = transaccion.last_insert_rowid();
    porcentajes::insertar(&transaccion, id, &asignaciones)?;
    transaccion.commit()?;
    Ok(id)
}

// Reemplaza el reparto completo: lo que no viene en la lista se quita.
pub fn editar_porcentajes(
    conexion: &Connection,
    id: i64,
    asignaciones: &[AsignacionPorcentaje],
) -> Result<(), ErrorApp> {
    porcentajes::validar(conexion, asignaciones)?;
    let existe: bool = conexion.query_row(
        "SELECT EXISTS(SELECT 1 FROM ejercicios WHERE id = ?1)",
        params![id],
        |fila| fila.get(0),
    )?;
    if !existe {
        return Err(ErrorApp::Validacion("Ese ejercicio ya no existe".into()));
    }

    let transaccion = conexion.unchecked_transaction()?;
    transaccion.execute("DELETE FROM ejercicio_porcentajes WHERE ejercicio_id = ?1", params![id])?;
    porcentajes::insertar(&transaccion, id, asignaciones)?;
    transaccion.commit()?;
    Ok(())
}

// No se elimina si tiene series registradas (se perdería historial) o si está en alguna rutina.
pub fn eliminar(conexion: &Connection, id: i64) -> Result<(), ErrorApp> {
    let nombre_ejercicio_id: Option<i64> = conexion
        .query_row(
            "SELECT nombre_ejercicio_id FROM ejercicios WHERE id = ?1",
            params![id],
            |fila| fila.get(0),
        )
        .optional()?;
    let Some(nombre_ejercicio_id) = nombre_ejercicio_id else {
        return Err(ErrorApp::Validacion("Ese ejercicio ya no existe".into()));
    };

    let tiene_series: bool = conexion.query_row(
        "SELECT EXISTS(SELECT 1 FROM series WHERE ejercicio_id = ?1)",
        params![id],
        |fila| fila.get(0),
    )?;
    if tiene_series {
        return Err(ErrorApp::Validacion(
            "No se puede eliminar: tiene series registradas y perderías su historial".into(),
        ));
    }

    let dias = rutina::dias_con_ejercicio(conexion, id)?;
    if !dias.is_empty() {
        return Err(ErrorApp::Validacion(format!(
            "Está en una rutina ({}). Quitalo de ahí y después eliminalo",
            dias.join(", ")
        )));
    }

    let transaccion = conexion.unchecked_transaction()?;
    transaccion.execute("DELETE FROM ejercicios WHERE id = ?1", params![id])?;
    // Un nombre propio que ya no usa ningún ejercicio tampoco queda en el catálogo.
    transaccion.execute(
        "DELETE FROM nombres_ejercicio
         WHERE id = ?1 AND origen = 'usuario'
           AND NOT EXISTS (SELECT 1 FROM ejercicios WHERE nombre_ejercicio_id = ?1)",
        params![nombre_ejercicio_id],
    )?;
    transaccion.commit()?;
    Ok(())
}
