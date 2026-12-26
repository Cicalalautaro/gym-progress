use super::estadisticas::{self, TrabajoMusculo};
use super::pruebas::bd_de_prueba;
use super::pruebas_rutina::{con_rutina_y_lunes, ejercicio, OBJETIVOS, RUTINA};
use super::rutina::{self, Objetivos};
use super::sesiones::{self, NuevaSerie, NuevaSesion};

fn buscar<'a>(musculos: &'a [TrabajoMusculo], nombre: &str) -> &'a TrabajoMusculo {
    musculos.iter().find(|musculo| musculo.nombre == nombre).unwrap()
}

#[test]
fn sin_rutina_todos_los_musculos_estan_en_cero() {
    let resumen = estadisticas::resumen_de_rutina(&bd_de_prueba(), None).unwrap();
    assert_eq!(resumen.len(), 11);
    assert!(resumen.iter().all(|musculo| musculo.series == 0 && musculo.ejercicios == 0));
}

#[test]
fn un_grupo_cuenta_cada_serie_una_vez_y_aplica_el_umbral() {
    let (conexion, lunes) = con_rutina_y_lunes();
    let banca = ejercicio(&conexion, "Press banca");
    rutina::agregar_ejercicio(&conexion, lunes, banca, &OBJETIVOS).unwrap();

    let resumen = estadisticas::resumen_de_rutina(&conexion, None).unwrap();
    assert_eq!(buscar(&resumen, "pecho").series, 4);
    assert_eq!(buscar(&resumen, "espalda").series, 0);

    let triceps = buscar(&resumen, "tríceps");
    assert_eq!((triceps.ejercicios, triceps.series), (1, 4));
    // Entre las tres cabezas suman 25 %, pero ninguna llega sola al umbral.
    assert!(triceps.subgrupos.iter().all(|cabeza| cabeza.series == 0));
    // Deltoides anterior tiene 15 %: por debajo del umbral no cuenta.
    assert_eq!(buscar(&resumen, "hombros").series, 0);
}

#[test]
fn el_mismo_ejercicio_en_dos_dias_suma_series_pero_es_un_ejercicio() {
    let (conexion, lunes) = con_rutina_y_lunes();
    let jueves = rutina::agregar_dia(&conexion, RUTINA, "jueves").unwrap();
    let banca = ejercicio(&conexion, "Press banca");
    let mariposa = ejercicio(&conexion, "Mariposa");
    let tres = Objetivos { series: 3, ..OBJETIVOS };
    rutina::agregar_ejercicio(&conexion, lunes, banca, &OBJETIVOS).unwrap();
    rutina::agregar_ejercicio(&conexion, jueves, banca, &tres).unwrap();
    rutina::agregar_ejercicio(&conexion, jueves, mariposa, &tres).unwrap();

    let resumen = estadisticas::resumen_de_rutina(&conexion, None).unwrap();
    assert_eq!(resumen[0].nombre, "pecho");
    assert_eq!((resumen[0].ejercicios, resumen[0].series), (2, 10));
}

#[test]
fn cada_rutina_tiene_su_resumen_y_las_series_repartidas_suman_el_total() {
    let (conexion, lunes) = con_rutina_y_lunes();
    let banca = ejercicio(&conexion, "Press banca");
    rutina::agregar_ejercicio(&conexion, lunes, banca, &OBJETIVOS).unwrap();
    let otra = rutina::crear(&conexion, "Otra").unwrap();

    let resumen = estadisticas::resumen_de_rutina(&conexion, Some(RUTINA)).unwrap();
    let total: f64 = resumen.iter().map(|musculo| musculo.series_repartidas).sum();
    assert!((total - 4.0).abs() < 1e-9);
    // Lo que no llega al umbral no suma series, pero sí cuenta en el reparto.
    assert!((buscar(&resumen, "hombros").series_repartidas - 0.6).abs() < 1e-9);

    let vacia = estadisticas::resumen_de_rutina(&conexion, Some(otra)).unwrap();
    assert!(vacia.iter().all(|musculo| musculo.series == 0));
}

#[test]
fn lo_entrenado_cuenta_solo_las_series_del_periodo() {
    let (conexion, lunes) = con_rutina_y_lunes();
    let banca = ejercicio(&conexion, "Press banca");
    for (dias_atras, cantidad) in [(0, 3), (29, 2), (30, 5)] {
        let fecha: String = conexion
            .query_row("SELECT date('now', 'localtime', -?1 || ' days')", [dias_atras], |fila| fila.get(0))
            .unwrap();
        let series = vec![NuevaSerie { ejercicio_id: banca, peso_kg: 80.0, repeticiones: 10 }; cantidad];
        sesiones::registrar(&conexion, &NuevaSesion { dia_id: Some(lunes), fecha, series }).unwrap();
    }

    let resumen = estadisticas::resumen_entrenado(&conexion, 30).unwrap();
    let pecho = buscar(&resumen, "pecho");
    assert_eq!((pecho.ejercicios, pecho.series), (1, 5));
}
