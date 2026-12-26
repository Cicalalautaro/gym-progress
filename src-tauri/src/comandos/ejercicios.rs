use tauri::State;

use super::bloquear;
use crate::errores::ErrorApp;
use crate::modelo::ejercicios::{self, EjercicioResumen, NombreEjercicio, NuevoEjercicio};
use crate::modelo::porcentajes::{self, AsignacionPorcentaje};
use crate::EstadoBd;

#[tauri::command]
pub fn listar_ejercicios(estado: State<'_, EstadoBd>) -> Result<Vec<EjercicioResumen>, ErrorApp> {
    let conexion = bloquear(&estado)?;
    ejercicios::listar(&conexion)
}

#[tauri::command]
pub fn crear_ejercicio(estado: State<'_, EstadoBd>, nuevo_ejercicio: NuevoEjercicio) -> Result<i64, ErrorApp> {
    let conexion = bloquear(&estado)?;
    ejercicios::crear(&conexion, &nuevo_ejercicio)
}

#[tauri::command]
pub fn listar_nombres_ejercicio(estado: State<'_, EstadoBd>) -> Result<Vec<NombreEjercicio>, ErrorApp> {
    let conexion = bloquear(&estado)?;
    ejercicios::listar_nombres(&conexion)
}

#[tauri::command]
pub fn crear_nombre_ejercicio(estado: State<'_, EstadoBd>, nombre: String) -> Result<i64, ErrorApp> {
    let conexion = bloquear(&estado)?;
    ejercicios::crear_nombre_usuario(&conexion, &nombre)
}

#[tauri::command]
pub fn buscar_nombres_parecidos(estado: State<'_, EstadoBd>, nombre: String) -> Result<Vec<NombreEjercicio>, ErrorApp> {
    let conexion = bloquear(&estado)?;
    ejercicios::buscar_parecidos(&conexion, &nombre)
}

#[tauri::command]
pub fn obtener_porcentajes_predeterminados(
    estado: State<'_, EstadoBd>,
    nombre_ejercicio_id: i64,
) -> Result<Vec<AsignacionPorcentaje>, ErrorApp> {
    let conexion = bloquear(&estado)?;
    porcentajes::predeterminados(&conexion, nombre_ejercicio_id)
}

#[tauri::command]
pub fn editar_porcentajes_ejercicio(
    estado: State<'_, EstadoBd>,
    id: i64,
    porcentajes: Vec<AsignacionPorcentaje>,
) -> Result<(), ErrorApp> {
    let conexion = bloquear(&estado)?;
    ejercicios::editar_porcentajes(&conexion, id, &porcentajes)
}

#[tauri::command]
pub fn eliminar_ejercicio(estado: State<'_, EstadoBd>, id: i64) -> Result<(), ErrorApp> {
    let conexion = bloquear(&estado)?;
    ejercicios::eliminar(&conexion, id)
}
