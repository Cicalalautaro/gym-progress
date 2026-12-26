use tauri::State;

use super::bloquear;
use crate::errores::ErrorApp;
use crate::modelo::perfil::{self, Marca, Perfil};
use crate::EstadoBd;

#[tauri::command]
pub fn obtener_perfil(estado: State<'_, EstadoBd>) -> Result<Option<Perfil>, ErrorApp> {
    let conexion = bloquear(&estado)?;
    perfil::obtener(&conexion)
}

#[tauri::command]
pub fn guardar_perfil(estado: State<'_, EstadoBd>, perfil: Perfil) -> Result<(), ErrorApp> {
    let conexion = bloquear(&estado)?;
    perfil::guardar(&conexion, &perfil)
}

#[tauri::command]
pub fn obtener_marcas(estado: State<'_, EstadoBd>) -> Result<Vec<Marca>, ErrorApp> {
    let conexion = bloquear(&estado)?;
    perfil::marcas(&conexion)
}
