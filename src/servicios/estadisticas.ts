import { invoke } from "@tauri-apps/api/core";
import type { TrabajoMusculo } from "../modelos/estadisticas";

// Sin id, la rutina favorita.
export const obtenerResumenRutina = (rutinaId: number | null = null) =>
  invoke<TrabajoMusculo[]>("obtener_resumen_rutina", { rutinaId });

export const obtenerResumenEntrenado = (dias: number) =>
  invoke<TrabajoMusculo[]>("obtener_resumen_entrenado", { dias });
