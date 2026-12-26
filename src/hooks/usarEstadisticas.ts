import { useEffect, useState } from "react";
import { mensajeDeError } from "../modelos/error";
import type { TrabajoMusculo } from "../modelos/estadisticas";
import type { Marca, Perfil } from "../modelos/perfil";
import { obtenerResumenEntrenado } from "../servicios/estadisticas";
import { obtenerMarcas, obtenerPerfil } from "../servicios/perfil";

export const DIAS_ENTRENADOS = 30;

interface Datos {
  entrenado: TrabajoMusculo[];
  marcas: Marca[];
  perfil: Perfil | null;
}

// datos es null mientras carga.
export function usarEstadisticas() {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      obtenerResumenEntrenado(DIAS_ENTRENADOS),
      obtenerMarcas(),
      obtenerPerfil(),
    ])
      .then(([entrenado, marcas, perfil]) => setDatos({ entrenado, marcas, perfil }))
      .catch((e) => setError(mensajeDeError(e)));
  }, []);

  return { datos, error };
}
