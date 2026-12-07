use tauri::State;

use crate::errores::ErrorApp;
use crate::modelo::ejercicios::{self, Ejercicio, NuevoEjercicio};
use crate::EstadoBd;

#[tauri::command]
pub fn listar_ejercicios(estado: State<'_, EstadoBd>) -> Result<Vec<Ejercicio>, ErrorApp> {
    let conexion = estado
        .0
        .lock()
        .map_err(|_| ErrorApp::BaseDatos("la conexión está bloqueada".into()))?;
    ejercicios::listar(&conexion)
}

#[tauri::command]
pub fn crear_ejercicio(
    estado: State<'_, EstadoBd>,
    nuevo_ejercicio: NuevoEjercicio,
) -> Result<i64, ErrorApp> {
    let conexion = estado
        .0
        .lock()
        .map_err(|_| ErrorApp::BaseDatos("la conexión está bloqueada".into()))?;
    ejercicios::crear(&conexion, &nuevo_ejercicio)
}
