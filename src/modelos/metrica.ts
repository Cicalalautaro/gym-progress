import type { RegistroEjercicio } from "./sesion";

export interface Metrica {
  id: string;
  nombre: string;
  unidad: string;
  valor: (registro: RegistroEjercicio) => number;
}

const PESO_MAXIMO: Metrica = {
  id: "peso",
  nombre: "Peso máximo",
  unidad: "kg",
  valor: (r) => r.pesoMaximoKg,
};
const REPETICIONES: Metrica = {
  id: "repeticiones",
  nombre: "Repeticiones",
  unidad: "reps",
  valor: (r) => r.repeticiones,
};
const VOLUMEN: Metrica = {
  id: "volumen",
  nombre: "Volumen",
  unidad: "kg",
  valor: (r) => r.volumenKg,
};

// Si siempre se cargó 0 kg, el peso y el volumen no dicen nada: quedan las repeticiones.
export const metricasPara = (registros: RegistroEjercicio[]): Metrica[] =>
  registros.some((r) => r.pesoMaximoKg > 0) ? [PESO_MAXIMO, VOLUMEN, REPETICIONES] : [REPETICIONES];

export const conUnidad = (valor: number, metrica: Metrica): string =>
  `${valor.toLocaleString("es-AR")} ${metrica.unidad}`;
