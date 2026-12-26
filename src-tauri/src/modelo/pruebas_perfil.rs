use rusqlite::Connection;

use super::ejercicios;
use super::perfil::{self, Meta, Perfil};
use super::pruebas::bd_de_prueba;
use super::pruebas_rutina::{con_rutina_y_lunes, ejercicio};
use super::sesiones::{self, NuevaSerie, NuevaSesion};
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
        metas: vec![Meta { ejercicio_id: banca, peso_kg: 60.0 }],
        ..minimo()
    };
    perfil::guardar(&conexion, &completo).unwrap();
    assert_eq!(perfil::obtener(&conexion).unwrap(), Some(completo));
}

#[test]
fn rechaza_datos_invalidos_sin_guardar_nada() {
    let conexion = bd_de_prueba();
    let banca = ejercicio(&conexion, "Press banca");
    let meta = |ejercicio_id, peso_kg| Meta { ejercicio_id, peso_kg };

    rechaza(&conexion, Perfil { nombre: "  ".into(), ..minimo() });
    for fecha in ["", "10/04/1995", "1995-02-30", "2999-01-01", "1800-01-01"] {
        rechaza(&conexion, Perfil { fecha_nacimiento: fecha.into(), ..minimo() });
    }
    rechaza(&conexion, Perfil { sexo: "".into(), ..minimo() });
    rechaza(&conexion, Perfil { peso_kg: Some(0.0), ..minimo() });
    rechaza(&conexion, Perfil { altura_cm: Some(0), ..minimo() });
    rechaza(&conexion, Perfil { ejercicio_favorito_id: Some(9999), ..minimo() });
    rechaza(&conexion, Perfil { metas: vec![meta(banca, 0.0)], ..minimo() });
    rechaza(&conexion, Perfil { metas: vec![meta(banca, 80.0), meta(banca, 90.0)], ..minimo() });
    rechaza(&conexion, Perfil { metas: vec![meta(9999, 80.0)], ..minimo() });
    assert!(perfil::obtener(&conexion).unwrap().is_none());
}

#[test]
fn las_marcas_comparan_lo_mejor_con_la_meta_y_el_favorito_va_primero() {
    let (conexion, lunes) = con_rutina_y_lunes();
    let banca = ejercicio(&conexion, "Press banca");
    let sentadilla = ejercicio(&conexion, "Sentadilla");
    let series = [80.0, 85.0, 82.5]
        .map(|peso_kg| NuevaSerie { ejercicio_id: banca, peso_kg, repeticiones: 5 })
        .to_vec();
    sesiones::registrar(&conexion, &NuevaSesion { dia_id: Some(lunes), fecha: "2026-01-05".into(), series }).unwrap();
    let datos = Perfil {
        ejercicio_favorito_id: Some(sentadilla),
        metas: vec![Meta { ejercicio_id: banca, peso_kg: 95.0 }],
        ..minimo()
    };
    perfil::guardar(&conexion, &datos).unwrap();

    let marcas = perfil::marcas(&conexion).unwrap();
    assert_eq!(marcas.len(), 2);
    assert!(marcas[0].es_favorito);
    assert_eq!((marcas[0].mejor_kg, marcas[0].meta_kg), (None, None));
    assert!(!marcas[1].es_favorito);
    assert_eq!((marcas[1].mejor_kg, marcas[1].meta_kg), (Some(85.0), Some(95.0)));

    // Eliminar el ejercicio favorito lo saca del perfil, sin tocar el resto.
    ejercicios::eliminar(&conexion, sentadilla).unwrap();
    assert_eq!(perfil::obtener(&conexion).unwrap().unwrap().ejercicio_favorito_id, None);
}
