import { useCallback, useEffect, useState } from "react";
import type { EjercicioResumen } from "../modelos/ejercicio";
import { mensajeDeError } from "../modelos/error";
import type { TrabajoMusculo } from "../modelos/estadisticas";
import {
  esquemaObjetivos,
  type DiaSemana,
  type Direccion,
  type Objetivos,
  type ObjetivosTexto,
  type Rutina,
} from "../modelos/rutina";
import { listarEjercicios } from "../servicios/ejercicios";
import { obtenerResumenRutina } from "../servicios/estadisticas";
import * as servicio from "../servicios/rutina";

// ViewModel de la rutina. Cada acción devuelve true si se guardó.
export function usarRutina() {
  const [rutina, setRutina] = useState<Rutina | null>(null);
  const [ejercicios, setEjercicios] = useState<EjercicioResumen[]>([]);
  const [resumen, setResumen] = useState<TrabajoMusculo[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const recargar = useCallback(async () => {
    const [actual, disponibles, musculos] = await Promise.all([
      servicio.obtenerRutina(),
      listarEjercicios(),
      obtenerResumenRutina(),
    ]);
    setRutina(actual);
    setEjercicios(disponibles);
    setResumen(musculos);
  }, []);

  useEffect(() => {
    recargar()
      .catch((e) => setError(mensajeDeError(e)))
      .finally(() => setCargando(false));
  }, [recargar]);

  const ejecutar = async (accion: () => Promise<unknown>): Promise<boolean> => {
    try {
      await accion();
      await recargar();
      setError(null);
      return true;
    } catch (e) {
      setError(mensajeDeError(e));
      return false;
    }
  };

  const conObjetivos = async (
    texto: ObjetivosTexto,
    accion: (objetivos: Objetivos) => Promise<unknown>,
  ): Promise<boolean> => {
    const validado = esquemaObjetivos.safeParse(texto);
    if (!validado.success) {
      setError(validado.error.issues[0].message);
      return false;
    }
    return ejecutar(() => accion(validado.data));
  };

  return {
    rutina,
    ejercicios,
    resumen,
    cargando,
    error,
    crear: (nombre: string) => ejecutar(() => servicio.crearRutina(nombre)),
    renombrar: (nombre: string) => ejecutar(() => servicio.renombrarRutina(nombre)),
    agregarDia: (dia: DiaSemana) => ejecutar(() => servicio.agregarDia(dia)),
    quitarDia: (diaId: number) => ejecutar(() => servicio.quitarDia(diaId)),
    agregarEjercicio: (diaId: number, ejercicioId: number, texto: ObjetivosTexto) =>
      conObjetivos(texto, (o) => servicio.agregarEjercicio(diaId, ejercicioId, o)),
    editarObjetivos: (id: number, texto: ObjetivosTexto) =>
      conObjetivos(texto, (o) => servicio.editarObjetivos(id, o)),
    quitarEjercicio: (id: number) => ejecutar(() => servicio.quitarEjercicio(id)),
    moverEjercicio: (id: number, direccion: Direccion) =>
      ejecutar(() => servicio.moverEjercicio(id, direccion)),
  };
}
