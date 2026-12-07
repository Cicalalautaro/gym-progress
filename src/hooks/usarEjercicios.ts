import { useCallback, useEffect, useState } from "react";
import { esquemaNuevoEjercicio, type Ejercicio, type Equipamiento, type NuevoEjercicio } from "../modelos/ejercicio";
import { crearEjercicio, listarEjercicios, listarEquipamientos } from "../servicios/ejercicios";

// ViewModel: pide datos al backend, valida la entrada y expone el estado a la vista.
export function usarEjercicios() {
  const [ejercicios, setEjercicios] = useState<Ejercicio[]>([]);
  const [equipamientos, setEquipamientos] = useState<Equipamiento[]>([]);
  const [error, setError] = useState<string | null>(null);

  const recargar = useCallback(async () => {
    try {
      setEjercicios(await listarEjercicios());
    } catch (e) {
      setError(mensajeDeError(e));
    }
  }, []);

  useEffect(() => {
    listarEquipamientos().then(setEquipamientos).catch((e) => setError(mensajeDeError(e)));
    recargar();
  }, [recargar]);

  const agregar = async (datos: NuevoEjercicio): Promise<boolean> => {
    const validado = esquemaNuevoEjercicio.safeParse(datos);
    if (!validado.success) {
      setError(validado.error.issues[0].message);
      return false;
    }
    try {
      await crearEjercicio(validado.data);
      setError(null);
      await recargar();
      return true;
    } catch (e) {
      setError(mensajeDeError(e));
      return false;
    }
  };

  return { ejercicios, equipamientos, error, agregar };
}

// Los errores de Rust llegan como { tipo, mensaje }.
function mensajeDeError(e: unknown): string {
  if (typeof e === "object" && e !== null && "mensaje" in e) {
    return String((e as { mensaje: unknown }).mensaje);
  }
  return String(e);
}
