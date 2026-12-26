import { z } from "zod";
import type { DiaSemana } from "./rutina";

// Espejo de los structs de Rust (serde camelCase).
export interface Serie {
  pesoKg: number;
  repeticiones: number;
}

export interface UltimoRegistro {
  fecha: string;
  series: Serie[];
}

export interface EjercicioRealizado {
  ejercicioId: number;
  nombre: string;
  equipamiento: string;
  series: Serie[];
}

export interface Sesion {
  id: number;
  fecha: string;
  diaSemana: DiaSemana;
  ejercicios: EjercicioRealizado[];
}

export interface NuevaSesion {
  diaId: number;
  fecha: string;
  series: (Serie & { ejercicioId: number })[];
}

// Una fila del formulario, antes de validar.
export interface SerieTexto {
  peso: string;
  repeticiones: string;
}

export const esquemaSerie = z.object({
  peso: z
    .string()
    .trim()
    .regex(/^\d{1,4}([.,]\d{1,2})?$/, "poné el peso en kg (0 si no usaste)")
    .transform((texto) => Number(texto.replace(",", "."))),
  repeticiones: z
    .string()
    .trim()
    .regex(/^[1-9]\d{0,3}$/, "poné las repeticiones, desde 1")
    .transform(Number),
});

// "80 kg × 10, 10, 8" y, si cambió el peso, "80 kg × 10 · 82,5 kg × 8"
export function describirSeries(series: Serie[]): string {
  const tramos: { peso: number; repeticiones: number[] }[] = [];
  for (const { pesoKg, repeticiones } of series) {
    const ultimo = tramos[tramos.length - 1];
    if (ultimo?.peso === pesoKg) ultimo.repeticiones.push(repeticiones);
    else tramos.push({ peso: pesoKg, repeticiones: [repeticiones] });
  }
  return tramos
    .map((t) => `${t.peso.toLocaleString("es-AR")} kg × ${t.repeticiones.join(", ")}`)
    .join(" · ");
}
