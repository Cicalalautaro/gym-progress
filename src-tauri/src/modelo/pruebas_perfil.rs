use rusqlite::Connection;

use super::ejercicios;
use super::perfil::{self, Meta, Perfil};
use super::pruebas::bd_de_prueba;
use super::pruebas_rutina::ejercicio;
use super::sesiones::{self, NuevaSerie, NuevaSesion};
use crate::bd;
use crate::errores::ErrorApp;

fn minimo() -> Perfil {
    Perfil {
        nombre: "Ana".into(),
        fecha_nacimiento: "1995-04-10".into(),
        sexo: "mujer".into(),
        peso_kg: None,
        altura_cm: None,
        ejercicio_favorito_id: None,
        metas: Vec::new(),
    }
}

fn rechaza(conexion: &Connection, perfil: Perfil) {
    assert!(matches!(perfil::guardar(conexion, &perfil), Err(ErrorApp::Validacion(_))), "{perfil:?}");
}

#[test]
fn alcanza_con_los_obligatorios_y_se_puede_volver_a_guardar() {
    let conexion = bd_de_prueba();
    assert!(perfil::obtener(&conexion).unwrap().is_none());
    perfil::guardar(&conexion, &minimo()).unwrap();
    assert_eq!(perfil::obtener(&conexion).unwrap(), Some(minimo()));

    let banca = ejercicio(&conexion, "Press banca");
    let completo = Perfil {
        peso_kg: Some(62.5),
        altura_cm: Some(168),
        ejercicio_favorito_id: Some(banca),
        metas: vec![Meta { ejercicio_id: banca, series: 4, repeticiones: 10, peso_kg: 60.0 }],
        ..minimo()
    };
    perfil::guardar(&conexion, &completo).unwrap();
    assert_eq!(perfil::obtener(&conexion).unwrap(), Some(completo));
}

#[test]
fn rechaza_datos_invalidos_sin_guardar_nada() {
    let conexion = bd_de_prueba();
    let banca = ejercicio(&conexion, "Press banca");
    let meta = |ejercicio_id, peso_kg| Meta { ejercicio_id, series: 4, repeticiones: 10, peso_kg };

    rechaza(&conexion, Perfil { nombre: "  ".into(), ..minimo() });
    for fecha in ["", "10/04/1995", "1995-02-30", "2999-01-01", "1800-01-01"] {
        rechaza(&conexion, Perfil { fecha_nacimiento: fecha.into(), ..minimo() });
    }
    rechaza(&conexion, Perfil { sexo: "".into(), ..minimo() });
    rechaza(&conexion, Perfil { peso_kg: Some(0.0), ..minimo() });
    rechaza(&conexion, Perfil { altura_cm: Some(0), ..minimo() });
    rechaza(&conexion, Perfil { ejercicio_favorito_id: Some(9999), ..minimo() });
    rechaza(&conexion, Perfil { metas: vec![meta(banca, -1.0)], ..minimo() });
    rechaza(&conexion, Perfil { metas: vec![Meta { series: 0, ..meta(banca, 80.0) }], ..minimo() });
    rechaza(&conexion, Perfil { metas: vec![Meta { repeticiones: 0, ..meta(banca, 80.0) }], ..minimo() });
    rechaza(&conexion, Perfil { metas: vec![meta(banca, 80.0), meta(banca, 90.0)], ..minimo() });
    rechaza(&conexion, Perfil { metas: vec![meta(9999, 80.0)], ..minimo() });
    assert!(perfil::obtener(&conexion).unwrap().is_none());
}

fn registrar(conexion: &Connection, fecha: &str, ejercicio_id: i64, series: &[(f64, i64)]) {
    let series = series
        .iter()
        .map(|&(peso_kg, repeticiones)| NuevaSerie { ejercicio_id, peso_kg, repeticiones })
        .collect();
    sesiones::registrar(conexion, &NuevaSesion { dia_id: None, fecha: fecha.into(), series }).unwrap();
}

#[test]
fn el_avance_se_mide_dentro_de_una_sesion() {
    let conexion = bd_de_prueba();
    let banca = ejercicio(&conexion, "Press banca");
    let metas = vec![Meta { ejercicio_id: banca, series: 4, repeticiones: 10, peso_kg: 80.0 }];
    perfil::guardar(&conexion, &Perfil { metas, ..minimo() }).unwrap();
    let avance = || {
        let meta = perfil::marcas(&conexion).unwrap().remove(0).meta.unwrap();
        (meta.series_logradas, meta.peso_logrado_kg)
    };
    assert_eq!(avance(), (0, None));

    // Tres series alcanzan las repeticiones: no completan las cuatro.
    registrar(&conexion, "2026-01-05", banca, &[(70.0, 10), (70.0, 10), (70.0, 12), (70.0, 9)]);
    assert_eq!(avance(), (0, None));

    registrar(&conexion, "2026-01-12", banca, &[(75.0, 10), (70.0, 10), (72.5, 10), (70.0, 10), (90.0, 5)]);
    assert_eq!(avance(), (0, Some(70.0)));

    // Dos series en cada una de dos sesiones no suman cuatro.
    registrar(&conexion, "2026-01-19", banca, &[(80.0, 10), (82.5, 11)]);
    registrar(&conexion, "2026-01-26", banca, &[(80.0, 10), (80.0, 10)]);
    assert_eq!(avance(), (2, Some(70.0)));

    registrar(&conexion, "2026-02-02", banca, &[(80.0, 10); 4]);
    assert_eq!(avance(), (4, Some(80.0)));
}

#[test]
fn el_favorito_va_primero_y_puede_no_tener_meta() {
    let conexion = bd_de_prueba();
    let banca = ejercicio(&conexion, "Press banca");
    let sentadilla = ejercicio(&conexion, "Sentadilla");
    registrar(&conexion, "2026-01-05", banca, &[(80.0, 5), (85.0, 5)]);
    let datos = Perfil {
        ejercicio_favorito_id: Some(sentadilla),
        metas: vec![Meta { ejercicio_id: banca, series: 1, repeticiones: 1, peso_kg: 95.0 }],
        ..minimo()
    };
    perfil::guardar(&conexion, &datos).unwrap();

    let marcas = perfil::marcas(&conexion).unwrap();
    assert_eq!(marcas.len(), 2);
    assert!(marcas[0].es_favorito && marcas[0].meta.is_none());
    assert_eq!(marcas[0].mejor_kg, None);
    assert!(!marcas[1].es_favorito && marcas[1].meta.is_some());
    assert_eq!(marcas[1].mejor_kg, Some(85.0));

    // Eliminar el ejercicio favorito lo saca del perfil, sin tocar el resto.
    ejercicios::eliminar(&conexion, sentadilla).unwrap();
    assert_eq!(perfil::obtener(&conexion).unwrap().unwrap().ejercicio_favorito_id, None);
}

#[test]
fn la_migracion_4_conserva_las_metas() {
    let conexion = Connection::open_in_memory().unwrap();
    conexion.execute_batch("PRAGMA foreign_keys = ON;").unwrap();
    for (_, _, sql) in &bd::MIGRACIONES[..3] {
        conexion.execute_batch(sql).unwrap();
    }
    let banca = ejercicio(&conexion, "Press banca");
    conexion.execute("INSERT INTO metas (ejercicio_id, peso_kg) VALUES (?1, 92.5)", [banca]).unwrap();
    conexion.execute_batch(bd::MIGRACIONES[3].2).unwrap();
    let meta: (i64, i64, f64) = conexion
        .query_row("SELECT series, repeticiones, peso_kg FROM metas", [], |f| Ok((f.get(0)?, f.get(1)?, f.get(2)?)))
        .unwrap();
    assert_eq!(meta, (1, 1, 92.5));
}
