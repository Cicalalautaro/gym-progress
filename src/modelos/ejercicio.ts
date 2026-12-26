import { z } from "zod";

// El equipamiento de los ejercicios en los que se levanta el propio cuerpo.
export const PROPIO_PESO = "propio peso";

// Espejo de los structs de Rust (serde camelCase).
export interface NombreEjercicio {
  id: number;
  nombre: string;
  origen: "base" | "usuario";
}

export interface Equipamiento {
  id: number;
  nombre: string;
  padreId: number | null;
}

export interface AsignacionPorcentaje {
  grupoMuscularId: number;
  porcentaje: number;
}

export interface GrupoMuscular {
  id: number;
  nombre: string;
  padreId: number | null;
}

export interface EjercicioResumen {
  id: number;
  nombre: string;
  equipamiento: string;
  porcentajes: AsignacionPorcentaje[];
  // La plantilla de su nombre. Vacía si el nombre es propio.
  predeterminados: AsignacionPorcentaje[];
}

// Una fila del editor de porcentajes, antes de validar.
export interface FilaPorcentaje {
  grupoMuscularId: string;
  porcentaje: string;
}

export interface NuevoEjercicio {
  nombreEjercicioId: number;
  equipamientoId: number;
  porcentajes: AsignacionPorcentaje[];
}

// Las mismas reglas que valida Rust, para avisar antes de guardar nada.
export const esquemaPorcentajes = z
  .array(
    z.object({
      grupoMuscularId: z.string().min(1, "Elegí un músculo en cada fila").transform(Number),
      porcentaje: z
        .string()
        .trim()
        .regex(/^([1-9]\d?|100)$/, "Cada porcentaje tiene que ser un número entero entre 1 y 100")
        .transform(Number),
    }),
  )
  .min(1, "Asigná al menos un músculo")
  .superRefine((filas, ctx) => {
    if (new Set(filas.map((f) => f.grupoMuscularId)).size !== filas.length) {
      ctx.addIssue({ code: "custom", message: "Un músculo aparece más de una vez" });
    }
    const suma = filas.reduce((total, f) => total + f.porcentaje, 0);
    if (suma !== 100) {
      ctx.addIssue({ code: "custom", message: `Los porcentajes suman ${suma} y tienen que sumar 100` });
    }
  });

export const esquemaEquipamiento = z.number().int().positive("Elegí un equipamiento");

export const esquemaNombreNuevo = z.string().trim().min(1, "El nombre no puede estar vacío");
