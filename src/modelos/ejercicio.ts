import { z } from "zod";

// Espejo de los structs de Rust (serde camelCase).
export interface Ejercicio {
  id: number;
  nombre: string;
  equipamiento: string;
}

export interface Equipamiento {
  id: number;
  nombre: string;
}

export const esquemaNuevoEjercicio = z.object({
  nombre: z.string().trim().min(1, "El nombre es obligatorio"),
  equipamientoId: z.number().int().positive("Elegí un equipamiento"),
});

export type NuevoEjercicio = z.infer<typeof esquemaNuevoEjercicio>;
