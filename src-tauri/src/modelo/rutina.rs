use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};

use super::sesiones::{self, UltimoRegistro};
use crate::errores::ErrorApp;

// En el orden en que se muestran las columnas de la tabla.
const DIAS_SEMANA: [&str; 7] = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Rutina {
    pub id: i64,
    pub nombre: String,
    pub dias: Vec<RutinaDia>,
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

pub fn obtener(conexion: &Connection) -> Result<Option<Rutina>, ErrorApp> {
    let rutina: Option<(i64, String)> = conexion
        .query_row("SELECT id, nombre FROM rutinas ORDER BY id LIMIT 1", [], |fila| {
            Ok((fila.get(0)?, fila.get(1)?))
        })
        .optional()?;
    let Some((id, nombre)) = rutina else {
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

    Ok(Some(Rutina { id, nombre, dias }))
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

pub fn dias_con_ejercicio(conexion: &Connection, ejercicio_id: i64) -> Result<Vec<String>, ErrorApp> {
    let mut consulta = conexion.prepare(
        "SELECT d.dia_semana FROM rutina_ejercicios r
         JOIN rutina_dias d ON d.id = r.rutina_dia_id
         WHERE r.ejercicio_id = ?1",
    )?;
    let filas = consulta.query_map(params![ejercicio_id], |fila| fila.get(0))?;

    let mut dias: Vec<String> = Vec::new();
    for fila in filas {
        dias.push(fila?);
    }
    dias.sort_by_key(|dia| orden_en_semana(dia));
    Ok(dias)
}

fn orden_en_semana(dia: &str) -> Option<usize> {
    DIAS_SEMANA.iter().position(|nombre| *nombre == dia)
}

// En v1 hay una sola rutina: se crea una vez y después se edita.
pub fn crear(conexion: &Connection, nombre: &str) -> Result<i64, ErrorApp> {
    let nombre = validar_nombre(nombre)?;
    if id_rutina(conexion)?.is_some() {
        return Err(ErrorApp::Validacion("Ya existe una rutina: editala en lugar de crear otra".into()));
    }
    conexion.execute("INSERT INTO rutinas (nombre) VALUES (?1)", params![nombre])?;
    Ok(conexion.last_insert_rowid())
}

pub fn renombrar(conexion: &Connection, nombre: &str) -> Result<(), ErrorApp> {
    let nombre = validar_nombre(nombre)?;
    let id = rutina_existente(conexion)?;
    conexion.execute("UPDATE rutinas SET nombre = ?1 WHERE id = ?2", params![nombre, id])?;
    Ok(())
}

pub fn agregar_dia(conexion: &Connection, dia_semana: &str) -> Result<i64, ErrorApp> {
    if !DIAS_SEMANA.contains(&dia_semana) {
        return Err(ErrorApp::Validacion(format!("\"{dia_semana}\" no es un día de la semana")));
    }
    let rutina_id = rutina_existente(conexion)?;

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

// Un día con sesiones no se borra, para no perder historial.
pub fn quitar_dia(conexion: &Connection, dia_id: i64) -> Result<(), ErrorApp> {
    let tiene_sesiones: bool = conexion.query_row(
        "SELECT EXISTS(SELECT 1 FROM entrenamientos WHERE rutina_dia_id = ?1)",
        params![dia_id],
        |fila| fila.get(0),
    )?;
    if tiene_sesiones {
        return Err(ErrorApp::Validacion(
            "Ese día tiene sesiones registradas y no se puede quitar".into(),
        ));
    }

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

fn id_rutina(conexion: &Connection) -> Result<Option<i64>, ErrorApp> {
    Ok(conexion
        .query_row("SELECT id FROM rutinas ORDER BY id LIMIT 1", [], |fila| fila.get(0))
        .optional()?)
}

fn rutina_existente(conexion: &Connection) -> Result<i64, ErrorApp> {
    id_rutina(conexion)?.ok_or_else(|| ErrorApp::Validacion("Primero creá la rutina".into()))
}

fn validar_nombre(nombre: &str) -> Result<&str, ErrorApp> {
    let nombre = nombre.trim();
    if nombre.is_empty() {
        return Err(ErrorApp::Validacion("El nombre no puede estar vacío".into()));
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
