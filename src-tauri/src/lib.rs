mod bd;
mod comandos;
mod errores;
mod modelo;

use std::sync::Mutex;

use rusqlite::Connection;
use tauri::Manager;

// Única conexión a la base, compartida por todos los comandos.
pub struct EstadoBd(pub Mutex<Connection>);

pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let carpeta = app.path().app_data_dir()?;
            std::fs::create_dir_all(&carpeta)?;
            let conexion = bd::abrir(&carpeta.join("gym.db")).map_err(|e| e.to_string())?;
            app.manage(EstadoBd(Mutex::new(conexion)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            comandos::catalogos::listar_equipamientos,
            comandos::ejercicios::listar_ejercicios,
            comandos::ejercicios::crear_ejercicio,
        ])
        .run(tauri::generate_context!())
        .expect("error al iniciar la aplicación");
}
