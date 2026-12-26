import { useEffect, useState } from "react";
import type { EjercicioResumen } from "../modelos/ejercicio";
import { mensajeDeError } from "../modelos/error";
import { esquemaPerfil, type Perfil, type PerfilTexto } from "../modelos/perfil";
import { listarEjercicios } from "../servicios/ejercicios";
import { guardarPerfil, obtenerPerfil } from "../servicios/perfil";

export function usarPerfil() {
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [ejercicios, setEjercicios] = useState<EjercicioResumen[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([obtenerPerfil(), listarEjercicios()])
      .then(([guardado, disponibles]) => {
        setPerfil(guardado);
        setEjercicios(disponibles);
      })
      .catch((e) => setError(mensajeDeError(e)))
      .finally(() => setCargando(false));
  }, []);

  // Devuelve el mensaje de error, o null si se guardó.
  const guardar = async (texto: PerfilTexto): Promise<string | null> => {
    const validado = esquemaPerfil.safeParse(texto);
    if (!validado.success) return validado.error.issues[0].message;
    try {
      await guardarPerfil(validado.data);
      setPerfil(validado.data);
      return null;
    } catch (e) {
      return mensajeDeError(e);
    }
  };

  return { perfil, ejercicios, cargando, error, guardar };
}
