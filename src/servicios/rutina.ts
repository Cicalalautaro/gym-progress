import { invoke } from "@tauri-apps/api/core";
import type { DiaSemana, Direccion, Objetivos, Rutina } from "../modelos/rutina";

export const obtenerRutina = () => invoke<Rutina | null>("obtener_rutina");

export const crearRutina = (nombre: string) => invoke<number>("crear_rutina", { nombre });

export const renombrarRutina = (nombre: string) => invoke<void>("renombrar_rutina", { nombre });

export const agregarDia = (diaSemana: DiaSemana) =>
  invoke<number>("agregar_dia_rutina", { diaSemana });

export const quitarDia = (diaId: number) => invoke<void>("quitar_dia_rutina", { diaId });

export const agregarEjercicio = (diaId: number, ejercicioId: number, objetivos: Objetivos) =>
  invoke<number>("agregar_ejercicio_rutina", { diaId, ejercicioId, objetivos });

export const editarObjetivos = (id: number, objetivos: Objetivos) =>
  invoke<void>("editar_objetivos_rutina", { id, objetivos });

export const quitarEjercicio = (id: number) => invoke<void>("quitar_ejercicio_rutina", { id });

export const moverEjercicio = (id: number, direccion: Direccion) =>
  invoke<void>("mover_ejercicio_rutina", { id, direccion });
