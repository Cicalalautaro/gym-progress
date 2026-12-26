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
            comandos::catalogos::listar_grupos_musculares,
            comandos::ejercicios::listar_ejercicios,
            comandos::ejercicios::crear_ejercicio,
            comandos::ejercicios::listar_nombres_ejercicio,
            comandos::ejercicios::crear_nombre_ejercicio,
            comandos::ejercicios::buscar_nombres_parecidos,
            comandos::ejercicios::obtener_porcentajes_predeterminados,
            comandos::ejercicios::editar_porcentajes_ejercicio,
            comandos::ejercicios::eliminar_ejercicio,
            comandos::estadisticas::obtener_resumen_rutina,
            comandos::estadisticas::obtener_resumen_entrenado,
            comandos::perfil::obtener_perfil,
            comandos::perfil::guardar_perfil,
            comandos::perfil::obtener_marcas,
            comandos::rutina::listar_rutinas,
            comandos::rutina::obtener_rutina,
            comandos::rutina::crear_rutina,
            comandos::rutina::renombrar_rutina,
            comandos::rutina::marcar_rutina_favorita,
            comandos::rutina::eliminar_rutina,
            comandos::rutina::agregar_dia_rutina,
            comandos::rutina::quitar_dia_rutina,
            comandos::rutina::agregar_ejercicio_rutina,
            comandos::rutina::editar_objetivos_rutina,
            comandos::rutina::quitar_ejercicio_rutina,
            comandos::rutina::mover_ejercicio_rutina,
            comandos::sesiones::registrar_sesion,
            comandos::sesiones::listar_sesiones,
            comandos::sesiones::eliminar_sesion,
            comandos::sesiones::obtener_historial_ejercicio,
        ])
        .run(tauri::generate_context!())
        .expect("error al iniciar la aplicación");
}
