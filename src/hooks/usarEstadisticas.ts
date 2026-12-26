import { useEffect, useState } from "react";
import { mensajeDeError } from "../modelos/error";
import type { TrabajoMusculo } from "../modelos/estadisticas";
import { obtenerResumenRutina } from "../servicios/estadisticas";

export function usarEstadisticas() {
  const [musculos, setMusculos] = useState<TrabajoMusculo[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    obtenerResumenRutina()
      .then(setMusculos)
      .catch((e) => setError(mensajeDeError(e)))
      .finally(() => setCargando(false));
  }, []);

  return { musculos, cargando, error };
}
