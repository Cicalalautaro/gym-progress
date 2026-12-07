use serde::Serialize;

// Llega al frontend como { tipo: "...", mensaje: "..." }.
#[derive(Debug, Serialize)]
#[serde(tag = "tipo", content = "mensaje", rename_all = "camelCase")]
pub enum ErrorApp {
    BaseDatos(String),
    Validacion(String),
}

impl From<rusqlite::Error> for ErrorApp {
    fn from(error: rusqlite::Error) -> Self {
        ErrorApp::BaseDatos(error.to_string())
    }
}
