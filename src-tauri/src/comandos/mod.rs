use std::sync::MutexGuard;

use rusqlite::Connection;
use tauri::State;

use crate::errores::ErrorApp;
use crate::EstadoBd;

pub mod catalogos;
pub mod ejercicios;
pub mod estadisticas;
pub mod perfil;
pub mod rutina;
pub mod sesiones;

fn bloquear<'a>(estado: &'a State<'_, EstadoBd>) -> Result<MutexGuard<'a, Connection>, ErrorApp> {
    estado
        .0
        .lock()
        .map_err(|_| ErrorApp::BaseDatos("la conexión está bloqueada".into()))
}
