use std::path::Path;

use rusqlite::{params, Connection};

// Cada migración es inmutable una vez publicada. Los cambios de esquema van como entradas nuevas.
const MIGRACIONES: &[(i64, &str, &str)] = &[(
    1,
    "esquema inicial",
    include_str!("../migrations/0001_init.sql"),
)];

pub fn abrir(ruta: &Path) -> rusqlite::Result<Connection> {
    let conexion = Connection::open(ruta)?;
    conexion.execute_batch("PRAGMA foreign_keys = ON;")?;
    aplicar_migraciones(&conexion)?;
    Ok(conexion)
}

pub(crate) fn aplicar_migraciones(conexion: &Connection) -> rusqlite::Result<()> {
    conexion.execute_batch(
        "CREATE TABLE IF NOT EXISTS migraciones_aplicadas (
            version      INTEGER PRIMARY KEY,
            descripcion  TEXT NOT NULL,
            aplicada_en  TEXT NOT NULL DEFAULT (datetime('now'))
        );",
    )?;

    for (version, descripcion, sql) in MIGRACIONES {
        let ya_aplicada: bool = conexion.query_row(
            "SELECT EXISTS(SELECT 1 FROM migraciones_aplicadas WHERE version = ?1)",
            params![version],
            |fila| fila.get(0),
        )?;
        if ya_aplicada {
            continue;
        }

        let transaccion = conexion.unchecked_transaction()?;
        transaccion.execute_batch(sql)?;
        transaccion.execute(
            "INSERT INTO migraciones_aplicadas (version, descripcion) VALUES (?1, ?2)",
            params![version, descripcion],
        )?;
        transaccion.commit()?;
    }
    Ok(())
}
