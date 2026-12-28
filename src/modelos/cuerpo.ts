import type { Slug } from "react-muscle-highlighter";
import type { GrupoMuscular } from "./ejercicio";

export type Lado = "front" | "back";

// En qué zona del dibujo cae cada músculo del catálogo, de frente y de espalda.
// El dibujo tiene menos detalle: dorsal y romboides comparten zona, igual que las partes de un mismo brazo o pierna.
const ZONAS: Record<string, Partial<Record<Lado, Slug>>> = {
  pecho: { front: "chest" },
  "dorsal ancho": { back: "upper-back" },
  romboides: { back: "upper-back" },
  trapecio: { front: "trapezius", back: "trapezius" },
  "erectores espinales": { back: "lower-back" },
  "deltoides anterior": { front: "deltoids" },
  "deltoides lateral": { front: "deltoids", back: "deltoids" },
  "deltoides posterior": { back: "deltoids" },
  "bíceps cabeza larga": { front: "biceps" },
  "bíceps cabeza corta": { front: "biceps" },
  braquial: { front: "biceps" },
  "tríceps cabeza larga": { front: "triceps", back: "triceps" },
  "tríceps cabeza lateral": { front: "triceps", back: "triceps" },
  "tríceps cabeza medial": { front: "triceps", back: "triceps" },
  "antebrazo flexores": { front: "forearm" },
  "antebrazo extensores": { back: "forearm" },
  "recto abdominal": { front: "abs" },
  oblicuos: { front: "obliques" },
  "glúteo mayor": { back: "gluteal" },
  "glúteo medio": { back: "gluteal" },
  isquiotibiales: { back: "hamstring" },
  "recto femoral": { front: "quadriceps" },
  vastos: { front: "quadriceps" },
  gastrocnemio: { front: "calves", back: "calves" },
  sóleo: { front: "calves", back: "calves" },
};

// Todas las partes del dibujo, para poder darles el color del tema: la librería trae colores fijos en cada una.
export const PARTES: Slug[] = [
  "abs", "adductors", "ankles", "biceps", "calves", "chest", "deltoids", "feet", "forearm", "gluteal", "hair",
  "hamstring", "hands", "head", "knees", "lower-back", "neck", "obliques", "quadriceps", "tibialis", "trapezius",
  "triceps", "upper-back",
];

// Desde este porcentaje el rojo es pleno: casi ningún ejercicio pone más en una sola zona.
const TONO_PLENO = 60;
// Lo mínimo para que un 5 % se distinga de un músculo que no trabaja.
const TONO_MINIMO = 20;

export interface Zona {
  slug: Slug;
  // De TONO_MINIMO a 100.
  tono: number;
}

export function zonasTrabajadas(
  lado: Lado,
  grupos: GrupoMuscular[],
  trabajo: { grupoMuscularId: number; porcentaje: number }[],
): Zona[] {
  const totales = new Map<Slug, number>();
  for (const { grupoMuscularId, porcentaje } of trabajo) {
    const nombre = grupos.find((g) => g.id === grupoMuscularId)?.nombre ?? "";
    const slug = ZONAS[nombre]?.[lado];
    if (slug && porcentaje > 0) totales.set(slug, (totales.get(slug) ?? 0) + porcentaje);
  }
  return [...totales].map(([slug, porcentaje]) => ({
    slug,
    tono: Math.round(TONO_MINIMO + (100 - TONO_MINIMO) * Math.min(1, porcentaje / TONO_PLENO)),
  }));
}
