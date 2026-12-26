use tauri::State;

use super::bloquear;
use crate::errores::ErrorApp;
use crate::modelo::catalogos::{self, Equipamiento, GrupoMuscular};
use crate::EstadoBd;

#[tauri::command]
pub fn listar_equipamientos(estado: State<'_, EstadoBd>) -> Result<Vec<Equipamiento>, ErrorApp> {
    let conexion = bloquear(&estado)?;
    catalogos::listar_equipamientos(&conexion)
}

#[tauri::command]
pub fn listar_grupos_musculares(estado: State<'_, EstadoBd>) -> Result<Vec<GrupoMuscular>, ErrorApp> {
    let conexion = bloquear(&estado)?;
    catalogos::listar_grupos_musculares(&conexion)
}
