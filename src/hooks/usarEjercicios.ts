import { useCallback, useEffect, useState } from "react";
import {
  esquemaEquipamiento,
  esquemaNombreNuevo,
  esquemaPorcentajes,
  type AsignacionPorcentaje,
  type EjercicioResumen,
  type Equipamiento,
  type FilaPorcentaje,
  type GrupoMuscular,
  type NombreEjercicio,
} from "../modelos/ejercicio";
import { mensajeDeError } from "../modelos/error";
import type { Sexo } from "../modelos/perfil";
import {
  buscarNombresParecidos,
  crearEjercicio,
  crearNombreEjercicio,
  editarPorcentajesEjercicio,
  eliminarEjercicio,
  listarEjercicios,
  listarEquipamientos,
  listarGruposMusculares,
  listarNombresEjercicio,
  obtenerPorcentajesPredeterminados,
} from "../servicios/ejercicios";
import { obtenerPerfil } from "../servicios/perfil";

export interface DatosAlta {
  nombreExistenteId: number | null;
  nombreNuevo: string;
  equipamientoId: number;
  porcentajes: FilaPorcentaje[];
}

export const aFilas = (porcentajes: AsignacionPorcentaje[]): FilaPorcentaje[] =>
  porcentajes.map((p) => ({
    grupoMuscularId: String(p.grupoMuscularId),
    porcentaje: String(p.porcentaje),
  }));

// ViewModel: pide datos al backend, valida la entrada y expone el estado a la vista.
export function usarEjercicios() {
  const [ejercicios, setEjercicios] = useState<EjercicioResumen[]>([]);
  const [nombres, setNombres] = useState<NombreEjercicio[]>([]);
  const [equipamientos, setEquipamientos] = useState<Equipamiento[]>([]);
  const [grupos, setGrupos] = useState<GrupoMuscular[]>([]);
  // El cuerpo que se dibuja. Sin perfil, el masculino.
  const [sexo, setSexo] = useState<Sexo>("hombre");
  const [error, setError] = useState<string | null>(null);

  const recargar = useCallback(async () => {
    try {
      const [ej, nom, eq, gr, perfil] = await Promise.all([
        listarEjercicios(),
        listarNombresEjercicio(),
        listarEquipamientos(),
        listarGruposMusculares(),
        obtenerPerfil(),
      ]);
      setEjercicios(ej);
      setNombres(nom);
      setEquipamientos(eq);
      setGrupos(gr);
      if (perfil) setSexo(perfil.sexo);
    } catch (e) {
      setError(mensajeDeError(e));
    }
  }, []);

  useEffect(() => {
    recargar();
  }, [recargar]);

  const buscarParecidos = useCallback(async (texto: string): Promise<NombreEjercicio[]> => {
    try {
      return await buscarNombresParecidos(texto);
    } catch (e) {
      setError(mensajeDeError(e));
      return [];
    }
  }, []);

  const buscarPlantilla = async (nombreEjercicioId: number): Promise<FilaPorcentaje[]> => {
    try {
      return aFilas(await obtenerPorcentajesPredeterminados(nombreEjercicioId));
    } catch (e) {
      setError(mensajeDeError(e));
      return [];
    }
  };

  // Devuelve el id del ejercicio creado, o null si no se pudo.
  const agregar = async (datos: DatosAlta): Promise<number | null> => {
    try {
      // Todo se valida antes de crear el nombre, para no dejar en el catálogo un nombre sin ejercicio.
      const nombre = esquemaNombreNuevo.safeParse(datos.nombreNuevo);
      if (datos.nombreExistenteId === null && !nombre.success) {
        setError(nombre.error.issues[0].message);
        return null;
      }
      const equipamiento = esquemaEquipamiento.safeParse(datos.equipamientoId);
      if (!equipamiento.success) {
        setError(equipamiento.error.issues[0].message);
        return null;
      }
      const porcentajes = esquemaPorcentajes.safeParse(datos.porcentajes);
      if (!porcentajes.success) {
        setError(porcentajes.error.issues[0].message);
        return null;
      }

      const nombreEjercicioId =
        datos.nombreExistenteId ?? (await crearNombreEjercicio(datos.nombreNuevo.trim()));
      const id = await crearEjercicio({
        nombreEjercicioId,
        equipamientoId: equipamiento.data,
        porcentajes: porcentajes.data,
      });
      setError(null);
      await recargar();
      return id;
    } catch (e) {
      setError(mensajeDeError(e));
      return null;
    }
  };

  // Devuelve el mensaje de error, o null si se guardó. Cada ficha muestra el suyo.
  const editarPorcentajes = async (id: number, filas: FilaPorcentaje[]): Promise<string | null> => {
    const porcentajes = esquemaPorcentajes.safeParse(filas);
    if (!porcentajes.success) return porcentajes.error.issues[0].message;
    try {
      await editarPorcentajesEjercicio(id, porcentajes.data);
      await recargar();
      return null;
    } catch (e) {
      return mensajeDeError(e);
    }
  };

  const eliminar = async (id: number): Promise<string | null> => {
    try {
      await eliminarEjercicio(id);
      await recargar();
      return null;
    } catch (e) {
      return mensajeDeError(e);
    }
  };

  return {
    ejercicios,
    nombres,
    equipamientos,
    grupos,
    sexo,
    error,
    buscarParecidos,
    buscarPlantilla,
    agregar,
    editarPorcentajes,
    eliminar,
  };
}
