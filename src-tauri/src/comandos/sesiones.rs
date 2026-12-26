use tauri::State;

use super::bloquear;
use crate::errores::ErrorApp;
use crate::modelo::sesiones::{self, NuevaSesion, Sesion};
use crate::EstadoBd;

#[tauri::command]
pub fn registrar_sesion(estado: State<'_, EstadoBd>, nueva_sesion: NuevaSesion) -> Result<i64, ErrorApp> {
    let conexion = bloquear(&estado)?;
    sesiones::registrar(&conexion, &nueva_sesion)
}

#[tauri::command]
pub fn listar_sesiones(
    estado: State<'_, EstadoBd>,
    desde: String,
    hasta: String,
) -> Result<Vec<Sesion>, ErrorApp> {
    let conexion = bloquear(&estado)?;
    sesiones::listar(&conexion, &desde, &hasta)
}

#[tauri::command]
pub fn eliminar_sesion(estado: State<'_, EstadoBd>, id: i64) -> Result<(), ErrorApp> {
    let conexion = bloquear(&estado)?;
    sesiones::eliminar(&conexion, id)
}
