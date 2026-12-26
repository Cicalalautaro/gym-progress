import { invoke } from "@tauri-apps/api/core";
import type { TrabajoMusculo } from "../modelos/estadisticas";

export const obtenerResumenRutina = () => invoke<TrabajoMusculo[]>("obtener_resumen_rutina");
