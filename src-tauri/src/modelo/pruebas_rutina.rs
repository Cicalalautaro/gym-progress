use rusqlite::{params, Connection};

use super::ejercicios::{self, NuevoEjercicio};
use super::porcentajes::AsignacionPorcentaje;
use super::pruebas::{bd_de_prueba, id_por_nombre};
use super::rutina::{self, Direccion, Objetivos};
use crate::errores::ErrorApp;

pub(super) const OBJETIVOS: Objetivos = Objetivos { series: 4, repeticiones: 10, peso_kg: None };

pub(super) fn ejercicio(conexion: &Connection, nombre: &str) -> i64 {
    let nuevo = NuevoEjercicio {
        nombre_ejercicio_id: id_por_nombre(conexion, "nombres_ejercicio", nombre),
        equipamiento_id: id_por_nombre(conexion, "equipamientos", "barra"),
        porcentajes: None,
    };
    ejercicios::crear(conexion, &nuevo).unwrap()
}

pub(super) fn con_rutina_y_lunes() -> (Connection, i64) {
    let conexion = bd_de_prueba();
    rutina::crear(&conexion, "Mi rutina").unwrap();
    let lunes = rutina::agregar_dia(&conexion, "lunes").unwrap();
    (conexion, lunes)
}

fn nombres_del_primer_dia(conexion: &Connection) -> Vec<String> {
    let rutina = rutina::obtener(conexion).unwrap().unwrap();
    rutina.dias[0].ejercicios.iter().map(|e| e.nombre.clone()).collect()
}

fn es_validacion<T>(resultado: Result<T, ErrorApp>) -> bool {
    matches!(resultado, Err(ErrorApp::Validacion(_)))
}

#[test]
fn solo_se_puede_crear_una_rutina() {
    let conexion = bd_de_prueba();
    assert!(rutina::obtener(&conexion).unwrap().is_none());
    assert!(es_validacion(rutina::crear(&conexion, "   ")));

    rutina::crear(&conexion, " Mi rutina ").unwrap();
    assert!(es_validacion(rutina::crear(&conexion, "Otra")));

    rutina::renombrar(&conexion, "Fuerza").unwrap();
    assert_eq!(rutina::obtener(&conexion).unwrap().unwrap().nombre, "Fuerza");
}

#[test]
fn sin_rutina_no_se_agregan_dias() {
    assert!(es_validacion(rutina::agregar_dia(&bd_de_prueba(), "lunes")));
}

#[test]
fn los_dias_salen_en_orden_de_semana_y_no_se_repiten() {
    let conexion = bd_de_prueba();
    rutina::crear(&conexion, "Mi rutina").unwrap();
    for dia in ["viernes", "lunes", "miércoles"] {
        rutina::agregar_dia(&conexion, dia).unwrap();
    }
    assert!(es_validacion(rutina::agregar_dia(&conexion, "lunes")));
    assert!(es_validacion(rutina::agregar_dia(&conexion, "feriado")));

    let dias: Vec<String> = rutina::obtener(&conexion)
        .unwrap()
        .unwrap()
        .dias
        .into_iter()
        .map(|dia| dia.dia_semana)
        .collect();
    assert_eq!(dias, ["lunes", "miércoles", "viernes"]);
}

#[test]
fn guarda_y_edita_los_objetivos() {
    let (conexion, lunes) = con_rutina_y_lunes();
    let banca = ejercicio(&conexion, "Press banca");
    let id = rutina::agregar_ejercicio(&conexion, lunes, banca, &OBJETIVOS).unwrap();
    let nuevos = Objetivos { series: 5, repeticiones: 5, peso_kg: Some(82.5) };
    rutina::editar_objetivos(&conexion, id, &nuevos).unwrap();

    let rutina = rutina::obtener(&conexion).unwrap().unwrap();
    let guardado = &rutina.dias[0].ejercicios[0];
    assert_eq!(guardado.series_objetivo, Some(5));
    assert_eq!(guardado.repeticiones_objetivo, Some(5));
    assert_eq!(guardado.peso_objetivo_kg, Some(82.5));
    assert_eq!(guardado.equipamiento, "barra");
}

#[test]
fn rechaza_objetivos_invalidos_y_ejercicio_repetido_en_el_dia() {
    let (conexion, lunes) = con_rutina_y_lunes();
    let banca = ejercicio(&conexion, "Press banca");
    let sin_series = Objetivos { series: 0, ..OBJETIVOS };
    let peso_negativo = Objetivos { peso_kg: Some(-1.0), ..OBJETIVOS };
    assert!(es_validacion(rutina::agregar_ejercicio(&conexion, lunes, banca, &sin_series)));
    assert!(es_validacion(rutina::agregar_ejercicio(&conexion, lunes, banca, &peso_negativo)));

    rutina::agregar_ejercicio(&conexion, lunes, banca, &OBJETIVOS).unwrap();
    assert!(es_validacion(rutina::agregar_ejercicio(&conexion, lunes, banca, &OBJETIVOS)));

    let jueves = rutina::agregar_dia(&conexion, "jueves").unwrap();
    rutina::agregar_ejercicio(&conexion, jueves, banca, &OBJETIVOS).unwrap();
}

#[test]
fn reordena_tambien_despues_de_quitar_uno_del_medio() {
    let (conexion, lunes) = con_rutina_y_lunes();
    let mut ids = Vec::new();
    for nombre in ["Press banca", "Remo", "Sentadilla"] {
        let ejercicio_id = ejercicio(&conexion, nombre);
        ids.push(rutina::agregar_ejercicio(&conexion, lunes, ejercicio_id, &OBJETIVOS).unwrap());
    }

    rutina::mover_ejercicio(&conexion, ids[2], Direccion::Arriba).unwrap();
    assert_eq!(nombres_del_primer_dia(&conexion), ["Press banca", "Sentadilla", "Remo"]);

    rutina::mover_ejercicio(&conexion, ids[0], Direccion::Arriba).unwrap();
    assert_eq!(nombres_del_primer_dia(&conexion), ["Press banca", "Sentadilla", "Remo"]);

    rutina::quitar_ejercicio(&conexion, ids[2]).unwrap();
    rutina::mover_ejercicio(&conexion, ids[0], Direccion::Abajo).unwrap();
    assert_eq!(nombres_del_primer_dia(&conexion), ["Remo", "Press banca"]);
}

#[test]
fn quitar_un_dia_respeta_las_sesiones_registradas() {
    let (conexion, lunes) = con_rutina_y_lunes();
    let banca = ejercicio(&conexion, "Press banca");
    rutina::agregar_ejercicio(&conexion, lunes, banca, &OBJETIVOS).unwrap();
    let martes = rutina::agregar_dia(&conexion, "martes").unwrap();
    conexion
        .execute(
            "INSERT INTO entrenamientos (rutina_dia_id, fecha) VALUES (?1, '2026-12-21')",
            params![lunes],
        )
        .unwrap();

    assert!(es_validacion(rutina::quitar_dia(&conexion, lunes)));
    rutina::quitar_dia(&conexion, martes).unwrap();
    assert!(es_validacion(rutina::quitar_dia(&conexion, martes)));
    assert_eq!(nombres_del_primer_dia(&conexion), ["Press banca"]);
}

#[test]
fn quitar_de_la_rutina_conserva_el_historial() {
    let (conexion, lunes) = con_rutina_y_lunes();
    let banca = ejercicio(&conexion, "Press banca");
    let id = rutina::agregar_ejercicio(&conexion, lunes, banca, &OBJETIVOS).unwrap();
    conexion
        .execute("INSERT INTO entrenamientos (rutina_dia_id, fecha) VALUES (?1, '2026-12-21')", params![lunes])
        .unwrap();
    conexion
        .execute(
            "INSERT INTO series (entrenamiento_id, ejercicio_id, numero_serie, peso_kg, repeticiones)
             VALUES (?1, ?2, 1, 80, 10)",
            params![conexion.last_insert_rowid(), banca],
        )
        .unwrap();

    rutina::quitar_ejercicio(&conexion, id).unwrap();
    let series: i64 = conexion
        .query_row("SELECT COUNT(*) FROM series WHERE ejercicio_id = ?1", params![banca], |fila| fila.get(0))
        .unwrap();
    assert_eq!(series, 1);
}

#[test]
fn eliminar_ejercicio_respeta_la_rutina_y_el_historial() {
    let (conexion, lunes) = con_rutina_y_lunes();
    let banca = ejercicio(&conexion, "Press banca");
    let en_rutina = rutina::agregar_ejercicio(&conexion, lunes, banca, &OBJETIVOS).unwrap();
    let error = ejercicios::eliminar(&conexion, banca).unwrap_err();
    assert!(matches!(error, ErrorApp::Validacion(ref mensaje) if mensaje.contains("lunes")));

    rutina::quitar_ejercicio(&conexion, en_rutina).unwrap();
    conexion
        .execute("INSERT INTO entrenamientos (rutina_dia_id, fecha) VALUES (?1, '2026-12-21')", params![lunes])
        .unwrap();
    let sesion = conexion.last_insert_rowid();
    conexion
        .execute(
            "INSERT INTO series (entrenamiento_id, ejercicio_id, numero_serie, peso_kg, repeticiones)
             VALUES (?1, ?2, 1, 80, 10)",
            params![sesion, banca],
        )
        .unwrap();
    let error = ejercicios::eliminar(&conexion, banca).unwrap_err();
    assert!(matches!(error, ErrorApp::Validacion(ref mensaje) if mensaje.contains("historial")));

    conexion.execute("DELETE FROM series", []).unwrap();
    ejercicios::eliminar(&conexion, banca).unwrap();
    assert!(ejercicios::listar(&conexion).unwrap().is_empty());
    assert!(es_validacion(ejercicios::eliminar(&conexion, banca)));
    // El nombre del catálogo base se conserva: se puede volver a crear.
    ejercicio(&conexion, "Press banca");
}

#[test]
fn eliminar_el_ultimo_ejercicio_de_un_nombre_propio_libera_el_nombre() {
    let conexion = bd_de_prueba();
    let nombre_id = ejercicios::crear_nombre_usuario(&conexion, "Remo sentado").unwrap();
    let crear = |equipamiento: &str| {
        let nuevo = NuevoEjercicio {
            nombre_ejercicio_id: nombre_id,
            equipamiento_id: id_por_nombre(&conexion, "equipamientos", equipamiento),
            porcentajes: Some(vec![AsignacionPorcentaje {
                grupo_muscular_id: id_por_nombre(&conexion, "grupos_musculares", "dorsal ancho"),
                porcentaje: 100,
            }]),
        };
        ejercicios::crear(&conexion, &nuevo).unwrap()
    };
    let (con_polea, con_barra) = (crear("polea"), crear("barra"));
    let sigue = || ejercicios::listar_nombres(&conexion).unwrap().iter().any(|n| n.id == nombre_id);

    ejercicios::eliminar(&conexion, con_polea).unwrap();
    assert!(sigue());
    ejercicios::eliminar(&conexion, con_barra).unwrap();
    assert!(!sigue());
}
