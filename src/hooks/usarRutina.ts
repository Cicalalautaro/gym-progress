import { useCallback, useEffect, useRef, useState } from "react";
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
  type RutinaResumen,
} from "../modelos/rutina";
import { listarEjercicios } from "../servicios/ejercicios";
import { obtenerResumenRutina } from "../servicios/estadisticas";
import * as servicio from "../servicios/rutina";

// ViewModel de la rutina. Cada acción devuelve true si se guardó.
export function usarRutina() {
  // La que se está mirando. null = la favorita.
  const elegida = useRef<number | null>(null);
  const [rutinas, setRutinas] = useState<RutinaResumen[]>([]);
  const [rutina, setRutina] = useState<Rutina | null>(null);
  const [ejercicios, setEjercicios] = useState<EjercicioResumen[]>([]);
  const [resumen, setResumen] = useState<TrabajoMusculo[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const recargar = useCallback(async () => {
    const [todas, actual, disponibles, musculos] = await Promise.all([
      servicio.listarRutinas(),
      servicio.obtenerRutina(elegida.current),
      listarEjercicios(),
      obtenerResumenRutina(elegida.current),
    ]);
    setRutinas(todas);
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
    rutinas,
    rutina,
    ejercicios,
    resumen,
    cargando,
    error,
    recargar: () => ejecutar(async () => {}),
    elegir: (id: number) =>
      ejecutar(async () => {
        elegida.current = id;
      }),
    // La rutina nueva queda abierta para cargarla.
    crear: (nombre: string) =>
      ejecutar(async () => {
        elegida.current = await servicio.crearRutina(nombre);
      }),
    renombrar: (id: number, nombre: string) => ejecutar(() => servicio.renombrarRutina(id, nombre)),
    marcarFavorita: (id: number) => ejecutar(() => servicio.marcarFavorita(id)),
    eliminar: (id: number) =>
      ejecutar(async () => {
        await servicio.eliminarRutina(id);
        elegida.current = null;
      }),
    agregarDia: (rutinaId: number, dia: DiaSemana) => ejecutar(() => servicio.agregarDia(rutinaId, dia)),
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
