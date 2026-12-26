use rusqlite::Connection;

use super::pruebas_rutina::{con_rutina_y_lunes, ejercicio, OBJETIVOS};
use super::rutina;
use super::sesiones::{self, NuevaSerie, NuevaSesion, Serie};
use crate::errores::ErrorApp;

fn con_banca_el_lunes() -> (Connection, i64, i64) {
    let (conexion, lunes) = con_rutina_y_lunes();
    let banca = ejercicio(&conexion, "Press banca");
    rutina::agregar_ejercicio(&conexion, lunes, banca, &OBJETIVOS).unwrap();
    (conexion, lunes, banca)
}

fn sesion(dia_id: i64, fecha: &str, ejercicio_id: i64, series: &[(f64, i64)]) -> NuevaSesion {
    NuevaSesion {
        dia_id,
        fecha: fecha.into(),
        series: series
            .iter()
            .map(|&(peso_kg, repeticiones)| NuevaSerie { ejercicio_id, peso_kg, repeticiones })
            .collect(),
    }
}

fn mensaje<T: std::fmt::Debug>(resultado: Result<T, ErrorApp>) -> String {
    match resultado.unwrap_err() {
        ErrorApp::Validacion(mensaje) => mensaje,
        otro => panic!("no es de validación: {otro:?}"),
    }
}

#[test]
fn registra_y_lista_por_fechas() {
    let (conexion, lunes, banca) = con_banca_el_lunes();
    let series = [(80.0, 10), (82.5, 8)];
    sesiones::registrar(&conexion, &sesion(lunes, "2026-01-05", banca, &series)).unwrap();
    sesiones::registrar(&conexion, &sesion(lunes, "2026-01-05", banca, &[(0.0, 5)])).unwrap();
    sesiones::registrar(&conexion, &sesion(lunes, "2026-01-12", banca, &series)).unwrap();

    let semana = sesiones::listar(&conexion, "2026-01-05", "2026-01-11").unwrap();
    assert_eq!(semana.len(), 2);
    assert_eq!(semana[0].dia_semana, "lunes");
    assert_eq!(semana[0].ejercicios[0].nombre, "Press banca");
    assert_eq!(
        semana[0].ejercicios[0].series,
        [Serie { peso_kg: 80.0, repeticiones: 10 }, Serie { peso_kg: 82.5, repeticiones: 8 }]
    );
}

#[test]
fn rechaza_fechas_futuras_o_invalidas() {
    let (conexion, lunes, banca) = con_banca_el_lunes();
    let registrar = |fecha: &str| sesiones::registrar(&conexion, &sesion(lunes, fecha, banca, &[(80.0, 10)]));
    assert!(mensaje(registrar("2999-01-01")).contains("futura"));
    for fecha in ["", "ayer", "05/01/2026", "2026-02-30", "2026-1-5"] {
        assert!(mensaje(registrar(fecha)).contains("válida"), "{fecha}");
    }

    let hoy: String = conexion.query_row("SELECT date('now', 'localtime')", [], |fila| fila.get(0)).unwrap();
    registrar(&hoy).unwrap();
}

#[test]
fn rechaza_series_invalidas_y_ejercicios_de_otro_dia_sin_guardar_nada() {
    let (conexion, lunes, banca) = con_banca_el_lunes();
    let remo = ejercicio(&conexion, "Remo");
    let casos = [
        sesion(lunes, "2026-01-05", banca, &[]),
        sesion(lunes, "2026-01-05", banca, &[(80.0, 10), (-1.0, 10)]),
        sesion(lunes, "2026-01-05", banca, &[(80.0, 0)]),
        sesion(lunes, "2026-01-05", remo, &[(60.0, 10)]),
        sesion(lunes + 1, "2026-01-05", banca, &[(80.0, 10)]),
    ];
    for caso in &casos {
        mensaje(sesiones::registrar(&conexion, caso));
    }
    assert!(sesiones::listar(&conexion, "2026-01-01", "2026-12-31").unwrap().is_empty());
}

#[test]
fn el_ultimo_registro_sale_de_la_fecha_y_aparece_en_la_rutina() {
    let (conexion, lunes, banca) = con_banca_el_lunes();
    assert!(sesiones::ultimo_registro(&conexion, banca).unwrap().is_none());

    let reciente = sesiones::registrar(&conexion, &sesion(lunes, "2026-01-12", banca, &[(85.0, 8)])).unwrap();
    // Un entrenamiento olvidado, cargado después pero con fecha anterior.
    sesiones::registrar(&conexion, &sesion(lunes, "2026-01-05", banca, &[(80.0, 10)])).unwrap();

    let rutina = rutina::obtener(&conexion).unwrap().unwrap();
    let ultimo = rutina.dias[0].ejercicios[0].ultimo_registro.as_ref().unwrap();
    assert_eq!(ultimo.fecha, "2026-01-12");
    assert_eq!(ultimo.series, [Serie { peso_kg: 85.0, repeticiones: 8 }]);

    sesiones::eliminar(&conexion, reciente).unwrap();
    mensaje(sesiones::eliminar(&conexion, reciente));
    assert_eq!(sesiones::ultimo_registro(&conexion, banca).unwrap().unwrap().fecha, "2026-01-05");
}
