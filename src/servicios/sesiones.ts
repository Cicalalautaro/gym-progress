import { invoke } from "@tauri-apps/api/core";
import type { NuevaSesion, Sesion } from "../modelos/sesion";

export const registrarSesion = (nuevaSesion: NuevaSesion) =>
  invoke<number>("registrar_sesion", { nuevaSesion });

export const listarSesiones = (desde: string, hasta: string) =>
  invoke<Sesion[]>("listar_sesiones", { desde, hasta });

export const eliminarSesion = (id: number) => invoke<void>("eliminar_sesion", { id });
