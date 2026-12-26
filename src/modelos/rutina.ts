import { z } from "zod";
import type { UltimoRegistro } from "./sesion";

export const DIAS_SEMANA = [
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
  "domingo",
] as const;

export type DiaSemana = (typeof DIAS_SEMANA)[number];
export type Direccion = "arriba" | "abajo";

// Espejo de los structs de Rust (serde camelCase).
export interface RutinaEjercicio {
  id: number;
  ejercicioId: number;
  nombre: string;
  equipamiento: string;
  seriesObjetivo: number | null;
  repeticionesObjetivo: number | null;
  pesoObjetivoKg: number | null;
  ultimoRegistro: UltimoRegistro | null;
}

export interface RutinaDia {
  id: number;
  diaSemana: DiaSemana;
  ejercicios: RutinaEjercicio[];
}

export interface RutinaResumen {
  id: number;
  nombre: string;
  // La activa: la que se abre primero y la que se ofrece al registrar una sesión.
  favorita: boolean;
}

export interface Rutina extends RutinaResumen {
  dias: RutinaDia[];
}

export interface Objetivos {
  series: number;
  repeticiones: number;
  pesoKg: number | null;
}

// Lo que escribe el usuario en el formulario, antes de validar.
export interface ObjetivosTexto {
  series: string;
  repeticiones: string;
  peso: string;
}

const entero = (campo: string) =>
  z
    .string()
    .trim()
    .regex(/^[1-9]\d{0,3}$/, `${campo}: poné un número entero, desde 1`)
    .transform(Number);

// El peso es opcional y acepta coma o punto decimal.
export const esquemaObjetivos = z
  .object({
    series: entero("Series"),
    repeticiones: entero("Repeticiones"),
    peso: z
      .string()
      .trim()
      .regex(/^(\d{1,4}([.,]\d{1,2})?)?$/, "Peso: poné un número, por ejemplo 22,5")
      .transform((texto) => (texto === "" ? null : Number(texto.replace(",", ".")))),
  })
  .transform(({ series, repeticiones, peso }): Objetivos => ({ series, repeticiones, pesoKg: peso }));
