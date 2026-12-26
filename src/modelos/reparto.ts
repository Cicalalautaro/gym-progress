import type { TrabajoMusculo } from "./estadisticas";

export interface Porcion {
  nombre: string;
  // Entre 0 y 1.
  parte: number;
  color: string;
}

// Más porciones no se distinguen bien: el resto se junta en "otros".
const MAXIMO = 6;

export function repartir(musculos: TrabajoMusculo[]): Porcion[] {
  const total = sumar(musculos);
  if (total === 0) return [];
  const ordenados = [...musculos].sort((a, b) => b.seriesRepartidas - a.seriesRepartidas);
  const porciones = ordenados.slice(0, MAXIMO).map((m, i) => ({
    nombre: m.nombre,
    parte: m.seriesRepartidas / total,
    color: `var(--serie-${i + 1})`,
  }));
  const otros = sumar(ordenados.slice(MAXIMO)) / total;
  return [...porciones, { nombre: "otros", parte: otros, color: "var(--serie-otros)" }].filter((p) => p.parte > 0);
}

const sumar = (musculos: TrabajoMusculo[]) => musculos.reduce((suma, m) => suma + m.seriesRepartidas, 0);
