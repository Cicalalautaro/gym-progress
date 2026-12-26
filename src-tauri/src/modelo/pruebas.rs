use rusqlite::{params, Connection};

use super::catalogos;
use super::ejercicios::{self, NuevoEjercicio};
use super::porcentajes::{self, AsignacionPorcentaje};
use super::rutina;
use super::sesiones;
use crate::bd;
use crate::errores::ErrorApp;

pub(super) fn bd_de_prueba() -> Connection {
    let conexion = Connection::open_in_memory().unwrap();
    conexion.execute_batch("PRAGMA foreign_keys = ON;").unwrap();
    bd::aplicar_migraciones(&conexion).unwrap();
    conexion
}

pub(super) fn id_por_nombre(conexion: &Connection, tabla: &str, nombre: &str) -> i64 {
    conexion
        .query_row(
            &format!("SELECT id FROM {tabla} WHERE nombre = ?1"),
            params![nombre],
            |fila| fila.get(0),
        )
        .unwrap()
}

fn asignacion(conexion: &Connection, grupo: &str, porcentaje: i64) -> AsignacionPorcentaje {
    AsignacionPorcentaje {
        grupo_muscular_id: id_por_nombre(conexion, "grupos_musculares", grupo),
        porcentaje,
    }
}

#[test]
fn normalizar_quita_acentos_mayusculas_y_espacios() {
    assert_eq!(ejercicios::normalizar("  Press   BANCA "), "press banca");
    assert_eq!(ejercicios::normalizar("Jalón"), "jalon");
}

#[test]
fn los_predeterminados_suman_100_y_no_apuntan_a_padres() {
    let conexion = bd_de_prueba();

    let mut consulta = conexion
        .prepare(
            "SELECT n.nombre, SUM(p.porcentaje) FROM porcentajes_predeterminados p
             JOIN nombres_ejercicio n ON n.id = p.nombre_ejercicio_id
             GROUP BY n.id",
        )
        .unwrap();
    let sumas: Vec<(String, i64)> = consulta
        .query_map([], |fila| Ok((fila.get(0)?, fila.get(1)?)))
        .unwrap()
        .map(|fila| fila.unwrap())
        .collect();

    assert_eq!(sumas.len(), 24);
    for (nombre, suma) in sumas {
        assert_eq!(suma, 100, "{nombre} no suma 100");
    }

    let en_padres: i64 = conexion
        .query_row(
            "SELECT COUNT(*) FROM porcentajes_predeterminados p
             WHERE EXISTS (SELECT 1 FROM grupos_musculares h WHERE h.padre_id = p.grupo_muscular_id)",
            [],
            |fila| fila.get(0),
        )
        .unwrap();
    assert_eq!(en_padres, 0, "hay porcentajes asignados a grupos padre");
}

#[test]
fn crear_nombre_rechaza_duplicados_aunque_cambie_mayusculas_y_acentos() {
    let conexion = bd_de_prueba();
    let error = ejercicios::crear_nombre_usuario(&conexion, "  PRESS  Banca ").unwrap_err();
    assert!(matches!(error, ErrorApp::Validacion(ref mensaje) if mensaje.contains("Press banca")));
}

#[test]
fn crear_nombre_usuario_guarda_el_origen() {
    let conexion = bd_de_prueba();
    let id = ejercicios::crear_nombre_usuario(&conexion, "Remo en polea").unwrap();
    let origen: String = conexion
        .query_row("SELECT origen FROM nombres_ejercicio WHERE id = ?1", params![id], |fila| fila.get(0))
        .unwrap();
    assert_eq!(origen, "usuario");
}

#[test]
fn buscar_parecidos_avisa_y_no_avisa_con_texto_corto() {
    let conexion = bd_de_prueba();
    let parecidos = ejercicios::buscar_parecidos(&conexion, "banca").unwrap();
    assert!(parecidos.iter().any(|nombre| nombre.nombre == "Press banca"));
    assert!(ejercicios::buscar_parecidos(&conexion, "ab").unwrap().is_empty());
}

#[test]
fn crear_ejercicio_copia_la_configuracion_predeterminada() {
    let conexion = bd_de_prueba();
    let nuevo = NuevoEjercicio {
        nombre_ejercicio_id: id_por_nombre(&conexion, "nombres_ejercicio", "Press banca"),
        equipamiento_id: id_por_nombre(&conexion, "equipamientos", "barra"),
        porcentajes: None,
    };
    let id = ejercicios::crear(&conexion, &nuevo).unwrap();

    let copiados: i64 = conexion
        .query_row(
            "SELECT COUNT(*) FROM ejercicio_porcentajes WHERE ejercicio_id = ?1",
            params![id],
            |fila| fila.get(0),
        )
        .unwrap();
    assert_eq!(copiados, 5);

    let lista = ejercicios::listar(&conexion).unwrap();
    assert_eq!(lista.len(), 1);
    assert_eq!(lista[0].nombre, "Press banca");
    assert_eq!(lista[0].equipamiento, "barra");
}

#[test]
fn no_permite_el_mismo_ejercicio_dos_veces() {
    let conexion = bd_de_prueba();
    let nuevo = NuevoEjercicio {
        nombre_ejercicio_id: id_por_nombre(&conexion, "nombres_ejercicio", "Remo"),
        equipamiento_id: id_por_nombre(&conexion, "equipamientos", "mancuerna"),
        porcentajes: None,
    };
    ejercicios::crear(&conexion, &nuevo).unwrap();
    let error = ejercicios::crear(&conexion, &nuevo).unwrap_err();
    assert!(matches!(error, ErrorApp::Validacion(_)));
}

#[test]
fn porcentajes_propios_deben_sumar_100() {
    let conexion = bd_de_prueba();
    let nuevo = NuevoEjercicio {
        nombre_ejercicio_id: id_por_nombre(&conexion, "nombres_ejercicio", "Fondos"),
        equipamiento_id: id_por_nombre(&conexion, "equipamientos", "propio peso"),
        porcentajes: Some(vec![
            asignacion(&conexion, "pecho", 90),
            asignacion(&conexion, "tríceps cabeza lateral", 5),
        ]),
    };
    let error = ejercicios::crear(&conexion, &nuevo).unwrap_err();
    assert!(matches!(error, ErrorApp::Validacion(ref mensaje) if mensaje.contains("95")));
}

#[test]
fn no_permite_asignar_porcentajes_a_un_grupo_padre() {
    let conexion = bd_de_prueba();
    let nuevo = NuevoEjercicio {
        nombre_ejercicio_id: id_por_nombre(&conexion, "nombres_ejercicio", "Remo"),
        equipamiento_id: id_por_nombre(&conexion, "equipamientos", "barra"),
        porcentajes: Some(vec![asignacion(&conexion, "espalda", 100)]),
    };
    let error = ejercicios::crear(&conexion, &nuevo).unwrap_err();
    assert!(matches!(error, ErrorApp::Validacion(ref mensaje) if mensaje.contains("padre")));
}

#[test]
fn ejercicio_propio_con_porcentajes_personalizados() {
    let conexion = bd_de_prueba();
    let nombre_id = ejercicios::crear_nombre_usuario(&conexion, "Remo en polea").unwrap();
    let nuevo = NuevoEjercicio {
        nombre_ejercicio_id: nombre_id,
        equipamiento_id: id_por_nombre(&conexion, "equipamientos", "polea"),
        porcentajes: Some(vec![asignacion(&conexion, "dorsal ancho", 100)]),
    };
    let id = ejercicios::crear(&conexion, &nuevo).unwrap();

    let guardados: i64 = conexion
        .query_row(
            "SELECT COUNT(*) FROM ejercicio_porcentajes WHERE ejercicio_id = ?1",
            params![id],
            |fila| fila.get(0),
        )
        .unwrap();
    assert_eq!(guardados, 1);
}

#[test]
fn la_polea_es_un_tipo_de_maquina() {
    let conexion = bd_de_prueba();
    let maquina = id_por_nombre(&conexion, "equipamientos", "máquina");
    let equipamientos = catalogos::listar_equipamientos(&conexion).unwrap();
    let polea = equipamientos.iter().find(|eq| eq.nombre == "polea").unwrap();
    assert_eq!(polea.padre_id, Some(maquina));
}

#[test]
fn editar_porcentajes_reemplaza_el_reparto() {
    let conexion = bd_de_prueba();
    let nuevo = NuevoEjercicio {
        nombre_ejercicio_id: id_por_nombre(&conexion, "nombres_ejercicio", "Press banca"),
        equipamiento_id: id_por_nombre(&conexion, "equipamientos", "barra"),
        porcentajes: None,
    };
    let id = ejercicios::crear(&conexion, &nuevo).unwrap();
    let reparto = [asignacion(&conexion, "deltoides anterior", 30), asignacion(&conexion, "pecho", 70)];
    ejercicios::editar_porcentajes(&conexion, id, &reparto).unwrap();

    let leer = || -> Vec<i64> {
        let lista = ejercicios::listar(&conexion).unwrap();
        lista[0].porcentajes.iter().map(|p| p.porcentaje).collect()
    };
    assert_eq!(leer(), [70, 30]);

    // Un reparto inválido no toca lo guardado, y la plantilla del nombre no cambia.
    let invalido = [asignacion(&conexion, "pecho", 50)];
    assert!(ejercicios::editar_porcentajes(&conexion, id, &invalido).is_err());
    assert_eq!(leer(), [70, 30]);
    let plantilla = porcentajes::predeterminados(&conexion, nuevo.nombre_ejercicio_id).unwrap();
    assert_eq!(plantilla.len(), 5);

    assert!(ejercicios::editar_porcentajes(&conexion, id + 1, &reparto).is_err());
}

#[test]
fn un_nombre_propio_no_tiene_plantilla() {
    let conexion = bd_de_prueba();
    let id = ejercicios::crear_nombre_usuario(&conexion, "Remo en polea").unwrap();
    assert!(porcentajes::predeterminados(&conexion, id).unwrap().is_empty());
}

#[test]
fn los_predeterminados_del_ejercicio_no_cambian_al_editar_sus_porcentajes() {
    let conexion = bd_de_prueba();
    let nuevo = NuevoEjercicio {
        nombre_ejercicio_id: id_por_nombre(&conexion, "nombres_ejercicio", "Press banca"),
        equipamiento_id: id_por_nombre(&conexion, "equipamientos", "barra"),
        porcentajes: None,
    };
    let id = ejercicios::crear(&conexion, &nuevo).unwrap();
    let original = ejercicios::listar(&conexion).unwrap()[0].porcentajes.len();
    ejercicios::editar_porcentajes(&conexion, id, &[asignacion(&conexion, "pecho", 100)]).unwrap();

    let editado = &ejercicios::listar(&conexion).unwrap()[0];
    assert_eq!(editado.porcentajes.len(), 1);
    assert_eq!(editado.predeterminados.len(), original);
}

#[test]
fn la_migracion_2_conserva_la_rutina_y_la_deja_favorita() {
    let conexion = Connection::open_in_memory().unwrap();
    conexion.execute_batch("PRAGMA foreign_keys = ON;").unwrap();
    conexion.execute_batch(bd::MIGRACIONES[0].2).unwrap();
    conexion.execute_batch("INSERT INTO rutinas (nombre) VALUES ('Mi rutina');").unwrap();
    conexion.execute_batch(bd::MIGRACIONES[1].2).unwrap();
    assert_eq!(rutina::obtener(&conexion, None).unwrap().unwrap().nombre, "Mi rutina");
}

#[test]
fn la_migracion_3_conserva_las_sesiones_con_sus_series() {
    let conexion = Connection::open_in_memory().unwrap();
    conexion.execute_batch("PRAGMA foreign_keys = ON;").unwrap();
    conexion.execute_batch(bd::MIGRACIONES[0].2).unwrap();
    conexion.execute_batch(bd::MIGRACIONES[1].2).unwrap();
    conexion
        .execute_batch(
            "INSERT INTO rutinas (nombre, favorita) VALUES ('Fuerza', 1);
             INSERT INTO rutina_dias (rutina_id, dia_semana) VALUES (1, 'lunes');
             INSERT INTO ejercicios (nombre_ejercicio_id, equipamiento_id) VALUES (1, 2);
             INSERT INTO entrenamientos (id, rutina_dia_id, fecha) VALUES (4, 1, '2026-01-05'), (7, 1, '2026-01-12');
             INSERT INTO series (entrenamiento_id, ejercicio_id, numero_serie, peso_kg, repeticiones)
             VALUES (4, 1, 1, 80, 10), (4, 1, 2, 82.5, 8), (7, 1, 1, 85, 6);",
        )
        .unwrap();

    // Como en la app: dentro de una transacción y con las claves foráneas activas.
    let transaccion = conexion.unchecked_transaction().unwrap();
    transaccion.execute_batch(bd::MIGRACIONES[2].2).unwrap();
    transaccion.commit().unwrap();

    let guardadas = sesiones::listar(&conexion, "2026-01-01", "2026-01-31").unwrap();
    assert_eq!(guardadas.iter().map(|s| s.id).collect::<Vec<_>>(), [4, 7]);
    assert_eq!(guardadas[0].rutina.as_deref(), Some("Fuerza"));
    assert_eq!(guardadas[0].dia_semana.as_deref(), Some("lunes"));
    assert_eq!(guardadas[0].ejercicios[0].series.len(), 2);

    // La referencia quedó bien: eliminar una sesión borra solo sus series.
    sesiones::eliminar(&conexion, 4).unwrap();
    let series: i64 = conexion.query_row("SELECT COUNT(*) FROM series", [], |fila| fila.get(0)).unwrap();
    assert_eq!(series, 1);
}
