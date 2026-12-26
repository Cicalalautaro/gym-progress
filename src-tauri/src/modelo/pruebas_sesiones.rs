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
        dia_id: Some(dia_id),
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
    assert_eq!(semana[0].dia_semana.as_deref(), Some("lunes"));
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
fn rechaza_series_invalidas_y_dias_o_ejercicios_inexistentes_sin_guardar_nada() {
    let (conexion, lunes, banca) = con_banca_el_lunes();
    let casos = [
        sesion(lunes, "2026-01-05", banca, &[]),
        sesion(lunes, "2026-01-05", banca, &[(80.0, 10), (-1.0, 10)]),
        sesion(lunes, "2026-01-05", banca, &[(80.0, 0)]),
        sesion(lunes, "2026-01-05", 9999, &[(60.0, 10)]),
        sesion(lunes + 1, "2026-01-05", banca, &[(80.0, 10)]),
    ];
    for caso in &casos {
        mensaje(sesiones::registrar(&conexion, caso));
    }
    assert!(sesiones::listar(&conexion, "2026-01-01", "2026-12-31").unwrap().is_empty());
}

#[test]
fn acepta_ejercicios_que_no_son_de_ese_dia() {
    let (conexion, lunes, banca) = con_banca_el_lunes();
    let abdominales = ejercicio(&conexion, "Abdominales");
    let mut mixta = sesion(lunes, "2026-01-05", banca, &[(80.0, 10)]);
    mixta.series.extend(sesion(lunes, "2026-01-05", abdominales, &[(0.0, 20), (0.0, 15)]).series);
    sesiones::registrar(&conexion, &mixta).unwrap();

    let guardada = &sesiones::listar(&conexion, "2026-01-05", "2026-01-05").unwrap()[0];
    let nombres: Vec<&str> = guardada.ejercicios.iter().map(|e| e.nombre.as_str()).collect();
    assert_eq!(nombres, ["Press banca", "Abdominales"]);
    assert_eq!(sesiones::historial(&conexion, abdominales).unwrap()[0].repeticiones, 35);
    // La rutina no cambia.
    assert_eq!(rutina::obtener(&conexion, None).unwrap().unwrap().dias[0].ejercicios.len(), 1);
}

#[test]
fn el_ultimo_registro_sale_de_la_fecha_y_aparece_en_la_rutina() {
    let (conexion, lunes, banca) = con_banca_el_lunes();
    assert!(sesiones::ultimo_registro(&conexion, banca).unwrap().is_none());

    let reciente = sesiones::registrar(&conexion, &sesion(lunes, "2026-01-12", banca, &[(85.0, 8)])).unwrap();
    // Un entrenamiento olvidado, cargado después pero con fecha anterior.
    sesiones::registrar(&conexion, &sesion(lunes, "2026-01-05", banca, &[(80.0, 10)])).unwrap();

    let rutina = rutina::obtener(&conexion, None).unwrap().unwrap();
    let ultimo = rutina.dias[0].ejercicios[0].ultimo_registro.as_ref().unwrap();
    assert_eq!(ultimo.fecha, "2026-01-12");
    assert_eq!(ultimo.series, [Serie { peso_kg: 85.0, repeticiones: 8 }]);

    sesiones::eliminar(&conexion, reciente).unwrap();
    mensaje(sesiones::eliminar(&conexion, reciente));
    assert_eq!(sesiones::ultimo_registro(&conexion, banca).unwrap().unwrap().fecha, "2026-01-05");
}

#[test]
fn el_historial_va_en_orden_con_sus_totales_y_sobrevive_a_la_rutina() {
    let (conexion, lunes, banca) = con_banca_el_lunes();
    sesiones::registrar(&conexion, &sesion(lunes, "2026-01-12", banca, &[(85.0, 8)])).unwrap();
    sesiones::registrar(&conexion, &sesion(lunes, "2026-01-05", banca, &[(80.0, 10), (82.5, 8)])).unwrap();

    let en_rutina = rutina::obtener(&conexion, None).unwrap().unwrap().dias[0].ejercicios[0].id;
    rutina::quitar_ejercicio(&conexion, en_rutina).unwrap();

    let historial = sesiones::historial(&conexion, banca).unwrap();
    let fechas: Vec<&str> = historial.iter().map(|registro| registro.fecha.as_str()).collect();
    assert_eq!(fechas, ["2026-01-05", "2026-01-12"]);
    assert_eq!(historial[0].series.len(), 2);
    assert_eq!(historial[0].peso_maximo_kg, 82.5);
    assert_eq!(historial[0].volumen_kg, 1460.0);
    assert_eq!(historial[0].repeticiones, 18);

    let remo = ejercicio(&conexion, "Remo");
    assert!(sesiones::historial(&conexion, remo).unwrap().is_empty());
}

#[test]
fn las_sesiones_sobreviven_a_la_rutina_y_pueden_no_tener_una() {
    let (conexion, lunes, banca) = con_banca_el_lunes();
    sesiones::registrar(&conexion, &sesion(lunes, "2026-01-05", banca, &[(80.0, 10)])).unwrap();
    let libre = NuevaSesion { dia_id: None, ..sesion(lunes, "2026-01-06", banca, &[(82.5, 8)]) };
    sesiones::registrar(&conexion, &libre).unwrap();

    let rutina_id = rutina::obtener(&conexion, None).unwrap().unwrap().id;
    rutina::eliminar(&conexion, rutina_id).unwrap();
    assert!(rutina::obtener(&conexion, None).unwrap().is_none());

    let guardadas = sesiones::listar(&conexion, "2026-01-05", "2026-01-06").unwrap();
    assert_eq!(guardadas[0].rutina.as_deref(), Some("Mi rutina"));
    assert_eq!(guardadas[0].dia_semana.as_deref(), Some("lunes"));
    assert_eq!((&guardadas[1].rutina, &guardadas[1].dia_semana), (&None, &None));
    assert_eq!(sesiones::historial(&conexion, banca).unwrap().len(), 2);
}
