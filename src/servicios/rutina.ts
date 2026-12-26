import { invoke } from "@tauri-apps/api/core";
import type { DiaSemana, Direccion, Objetivos, Rutina, RutinaResumen } from "../modelos/rutina";

export const listarRutinas = () => invoke<RutinaResumen[]>("listar_rutinas");

// Sin id, la favorita.
export const obtenerRutina = (id: number | null = null) => invoke<Rutina | null>("obtener_rutina", { id });

export const crearRutina = (nombre: string) => invoke<number>("crear_rutina", { nombre });

export const renombrarRutina = (id: number, nombre: string) =>
  invoke<void>("renombrar_rutina", { id, nombre });

export const marcarFavorita = (id: number) => invoke<void>("marcar_rutina_favorita", { id });

export const eliminarRutina = (id: number) => invoke<void>("eliminar_rutina", { id });

export const agregarDia = (rutinaId: number, diaSemana: DiaSemana) =>
  invoke<number>("agregar_dia_rutina", { rutinaId, diaSemana });

export const quitarDia = (diaId: number) => invoke<void>("quitar_dia_rutina", { diaId });

export const agregarEjercicio = (diaId: number, ejercicioId: number, objetivos: Objetivos) =>
  invoke<number>("agregar_ejercicio_rutina", { diaId, ejercicioId, objetivos });

export const editarObjetivos = (id: number, objetivos: Objetivos) =>
  invoke<void>("editar_objetivos_rutina", { id, objetivos });

export const quitarEjercicio = (id: number) => invoke<void>("quitar_ejercicio_rutina", { id });

export const moverEjercicio = (id: number, direccion: Direccion) =>
  invoke<void>("mover_ejercicio_rutina", { id, direccion });
