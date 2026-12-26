import { invoke } from "@tauri-apps/api/core";
import type {
  AsignacionPorcentaje,
  EjercicioResumen,
  Equipamiento,
  GrupoMuscular,
  NombreEjercicio,
  NuevoEjercicio,
} from "../modelos/ejercicio";

// Única capa que conoce los nombres de los comandos de Rust.
export const listarEjercicios = () => invoke<EjercicioResumen[]>("listar_ejercicios");

export const crearEjercicio = (nuevo: NuevoEjercicio) =>
  invoke<number>("crear_ejercicio", { nuevoEjercicio: nuevo });

export const listarEquipamientos = () => invoke<Equipamiento[]>("listar_equipamientos");

export const listarNombresEjercicio = () => invoke<NombreEjercicio[]>("listar_nombres_ejercicio");

export const crearNombreEjercicio = (nombre: string) =>
  invoke<number>("crear_nombre_ejercicio", { nombre });

export const buscarNombresParecidos = (nombre: string) =>
  invoke<NombreEjercicio[]>("buscar_nombres_parecidos", { nombre });

export const listarGruposMusculares = () => invoke<GrupoMuscular[]>("listar_grupos_musculares");

export const obtenerPorcentajesPredeterminados = (nombreEjercicioId: number) =>
  invoke<AsignacionPorcentaje[]>("obtener_porcentajes_predeterminados", { nombreEjercicioId });

export const editarPorcentajesEjercicio = (id: number, porcentajes: AsignacionPorcentaje[]) =>
  invoke<void>("editar_porcentajes_ejercicio", { id, porcentajes });

export const eliminarEjercicio = (id: number) => invoke<void>("eliminar_ejercicio", { id });
