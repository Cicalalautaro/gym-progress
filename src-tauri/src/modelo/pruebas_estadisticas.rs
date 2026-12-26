use super::estadisticas::{self, TrabajoMusculo};
use super::pruebas::bd_de_prueba;
use super::pruebas_rutina::{con_rutina_y_lunes, ejercicio, OBJETIVOS};
use super::rutina::{self, Objetivos};

fn buscar<'a>(musculos: &'a [TrabajoMusculo], nombre: &str) -> &'a TrabajoMusculo {
    musculos.iter().find(|musculo| musculo.nombre == nombre).unwrap()
}

#[test]
fn sin_rutina_todos_los_musculos_estan_en_cero() {
    let resumen = estadisticas::resumen_de_rutina(&bd_de_prueba()).unwrap();
    assert_eq!(resumen.len(), 11);
    assert!(resumen.iter().all(|musculo| musculo.series == 0 && musculo.ejercicios == 0));
}

#[test]
fn un_grupo_cuenta_cada_serie_una_vez_y_aplica_el_umbral() {
    let (conexion, lunes) = con_rutina_y_lunes();
    let banca = ejercicio(&conexion, "Press banca");
    rutina::agregar_ejercicio(&conexion, lunes, banca, &OBJETIVOS).unwrap();

    let resumen = estadisticas::resumen_de_rutina(&conexion).unwrap();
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
    let jueves = rutina::agregar_dia(&conexion, "jueves").unwrap();
    let banca = ejercicio(&conexion, "Press banca");
    let mariposa = ejercicio(&conexion, "Mariposa");
    let tres = Objetivos { series: 3, ..OBJETIVOS };
    rutina::agregar_ejercicio(&conexion, lunes, banca, &OBJETIVOS).unwrap();
    rutina::agregar_ejercicio(&conexion, jueves, banca, &tres).unwrap();
    rutina::agregar_ejercicio(&conexion, jueves, mariposa, &tres).unwrap();

    let resumen = estadisticas::resumen_de_rutina(&conexion).unwrap();
    assert_eq!(resumen[0].nombre, "pecho");
    assert_eq!((resumen[0].ejercicios, resumen[0].series), (2, 10));
}
