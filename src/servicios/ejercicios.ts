import { invoke } from "@tauri-apps/api/core";
import type { Ejercicio, Equipamiento, NuevoEjercicio } from "../modelos/ejercicio";

// Única capa que conoce los nombres de los comandos de Rust.
export const listarEjercicios = () => invoke<Ejercicio[]>("listar_ejercicios");

export const listarEquipamientos = () => invoke<Equipamiento[]>("listar_equipamientos");

export const crearEjercicio = (nuevo: NuevoEjercicio) =>
  invoke<number>("crear_ejercicio", { nuevoEjercicio: nuevo });
