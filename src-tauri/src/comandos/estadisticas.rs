use tauri::State;

use super::bloquear;
use crate::errores::ErrorApp;
use crate::modelo::estadisticas::{self, TrabajoMusculo};
use crate::EstadoBd;

#[tauri::command]
pub fn obtener_resumen_rutina(estado: State<'_, EstadoBd>) -> Result<Vec<TrabajoMusculo>, ErrorApp> {
    let conexion = bloquear(&estado)?;
    estadisticas::resumen_de_rutina(&conexion)
}
