use tauri::State;

use super::bloquear;
use crate::errores::ErrorApp;
use crate::modelo::rutina::{self, Direccion, Objetivos, Rutina, RutinaResumen};
use crate::EstadoBd;

#[tauri::command]
pub fn listar_rutinas(estado: State<'_, EstadoBd>) -> Result<Vec<RutinaResumen>, ErrorApp> {
    let conexion = bloquear(&estado)?;
    rutina::listar(&conexion)
}

#[tauri::command]
pub fn obtener_rutina(estado: State<'_, EstadoBd>, id: Option<i64>) -> Result<Option<Rutina>, ErrorApp> {
    let conexion = bloquear(&estado)?;
    rutina::obtener(&conexion, id)
}

#[tauri::command]
pub fn crear_rutina(estado: State<'_, EstadoBd>, nombre: String) -> Result<i64, ErrorApp> {
    let conexion = bloquear(&estado)?;
    rutina::crear(&conexion, &nombre)
}

#[tauri::command]
pub fn renombrar_rutina(estado: State<'_, EstadoBd>, id: i64, nombre: String) -> Result<(), ErrorApp> {
    let conexion = bloquear(&estado)?;
    rutina::renombrar(&conexion, id, &nombre)
}

#[tauri::command]
pub fn marcar_rutina_favorita(estado: State<'_, EstadoBd>, id: i64) -> Result<(), ErrorApp> {
    let conexion = bloquear(&estado)?;
    rutina::marcar_favorita(&conexion, id)
}

#[tauri::command]
pub fn eliminar_rutina(estado: State<'_, EstadoBd>, id: i64) -> Result<(), ErrorApp> {
    let conexion = bloquear(&estado)?;
    rutina::eliminar(&conexion, id)
}

#[tauri::command]
pub fn agregar_dia_rutina(
    estado: State<'_, EstadoBd>,
    rutina_id: i64,
    dia_semana: String,
) -> Result<i64, ErrorApp> {
    let conexion = bloquear(&estado)?;
    rutina::agregar_dia(&conexion, rutina_id, &dia_semana)
}

#[tauri::command]
pub fn quitar_dia_rutina(estado: State<'_, EstadoBd>, dia_id: i64) -> Result<(), ErrorApp> {
    let conexion = bloquear(&estado)?;
    rutina::quitar_dia(&conexion, dia_id)
}

#[tauri::command]
pub fn agregar_ejercicio_rutina(
    estado: State<'_, EstadoBd>,
    dia_id: i64,
    ejercicio_id: i64,
    objetivos: Objetivos,
) -> Result<i64, ErrorApp> {
    let conexion = bloquear(&estado)?;
    rutina::agregar_ejercicio(&conexion, dia_id, ejercicio_id, &objetivos)
}

#[tauri::command]
pub fn editar_objetivos_rutina(
    estado: State<'_, EstadoBd>,
    id: i64,
    objetivos: Objetivos,
) -> Result<(), ErrorApp> {
    let conexion = bloquear(&estado)?;
    rutina::editar_objetivos(&conexion, id, &objetivos)
}

#[tauri::command]
pub fn quitar_ejercicio_rutina(estado: State<'_, EstadoBd>, id: i64) -> Result<(), ErrorApp> {
    let conexion = bloquear(&estado)?;
    rutina::quitar_ejercicio(&conexion, id)
}

#[tauri::command]
pub fn mover_ejercicio_rutina(
    estado: State<'_, EstadoBd>,
    id: i64,
    direccion: Direccion,
) -> Result<(), ErrorApp> {
    let conexion = bloquear(&estado)?;
    rutina::mover_ejercicio(&conexion, id, direccion)
}
