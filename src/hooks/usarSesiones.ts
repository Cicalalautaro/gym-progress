import { useEffect, useState } from "react";
import { mensajeDeError } from "../modelos/error";
import { hoy, lunesDe, sumarDias } from "../modelos/fecha";
import type { Rutina, RutinaDia } from "../modelos/rutina";
import { esquemaSerie, type NuevaSesion, type SerieTexto, type Sesion } from "../modelos/sesion";
import { obtenerRutina } from "../servicios/rutina";
import { eliminarSesion, listarSesiones, registrarSesion } from "../servicios/sesiones";

// Lo escrito en el formulario, por id de ejercicio.
export type SeriesPorEjercicio = Record<number, SerieTexto[]>;

const estaVacia = (serie: SerieTexto) => serie.peso.trim() === "" && serie.repeticiones.trim() === "";

// ViewModel de las sesiones: una semana (lunes a domingo) y el día elegido.
// Las acciones devuelven el mensaje de error, o null si salió bien.
export function usarSesiones() {
  const [fecha, setFecha] = useState(hoy);
  const [rutina, setRutina] = useState<Rutina | null>(null);
  const [sesiones, setSesiones] = useState<Sesion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const lunes = lunesDe(fecha);

  useEffect(() => {
    // Si se cambia de semana rápido, se ignora la respuesta de la anterior.
    let vigente = true;
    Promise.all([obtenerRutina(), listarSesiones(lunes, sumarDias(lunes, 6))])
      .then(([actual, lista]) => {
        if (!vigente) return;
        setRutina(actual);
        setSesiones(lista);
        setError(null);
      })
      .catch((e) => vigente && setError(mensajeDeError(e)))
      .finally(() => vigente && setCargando(false));
    return () => {
      vigente = false;
    };
  }, [lunes, version]);

  // No se puede elegir una fecha futura.
  const elegirFecha = (nueva: string) => setFecha(nueva > hoy() ? hoy() : nueva);

  const ejecutar = async (accion: () => Promise<unknown>): Promise<string | null> => {
    try {
      await accion();
      setVersion((v) => v + 1);
      return null;
    } catch (e) {
      return mensajeDeError(e);
    }
  };

  // Las filas vacías se ignoran: son series que no se hicieron.
  const registrar = async (dia: RutinaDia, escrito: SeriesPorEjercicio): Promise<string | null> => {
    const series: NuevaSesion["series"] = [];
    for (const { ejercicioId, nombre } of dia.ejercicios) {
      for (const [i, fila] of (escrito[ejercicioId] ?? []).entries()) {
        if (estaVacia(fila)) continue;
        const validada = esquemaSerie.safeParse(fila);
        if (!validada.success) return `${nombre}, serie ${i + 1}: ${validada.error.issues[0].message}`;
        series.push({
          ejercicioId,
          pesoKg: validada.data.peso,
          repeticiones: validada.data.repeticiones,
        });
      }
    }
    if (series.length === 0) return "Cargá al menos una serie";
    return ejecutar(() => registrarSesion({ diaId: dia.id, fecha, series }));
  };

  return {
    fecha,
    lunes,
    rutina,
    sesiones,
    cargando,
    error,
    elegirFecha,
    registrar,
    eliminar: (id: number) => ejecutar(() => eliminarSesion(id)),
  };
}
