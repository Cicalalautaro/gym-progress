import { useEffect, useState } from "react";
import { mensajeDeError } from "../modelos/error";
import type { RegistroEjercicio } from "../modelos/sesion";
import { obtenerHistorialEjercicio } from "../servicios/sesiones";

export function usarHistorial(ejercicioId: number) {
  const [registros, setRegistros] = useState<RegistroEjercicio[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    obtenerHistorialEjercicio(ejercicioId)
      .then(setRegistros)
      .catch((e) => setError(mensajeDeError(e)))
      .finally(() => setCargando(false));
  }, [ejercicioId]);

  return { registros, cargando, error };
}
