use tauri::State;

use crate::errores::ErrorApp;
use crate::modelo::catalogos::{self, Equipamiento};
use crate::EstadoBd;

#[tauri::command]
pub fn listar_equipamientos(estado: State<'_, EstadoBd>) -> Result<Vec<Equipamiento>, ErrorApp> {
    let conexion = estado
        .0
        .lock()
        .map_err(|_| ErrorApp::BaseDatos("la conexión está bloqueada".into()))?;
    catalogos::listar_equipamientos(&conexion)
}
