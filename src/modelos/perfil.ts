import { z } from "zod";
import { hoy } from "./fecha";

export type Sexo = "mujer" | "hombre";

// Espejo de los structs de Rust (serde camelCase).
export interface Meta {
  ejercicioId: number;
  series: number;
  repeticiones: number;
  // 0 si es con el propio cuerpo.
  pesoKg: number;
}

export interface Perfil {
  nombre: string;
  fechaNacimiento: string;
  sexo: Sexo;
  pesoKg: number | null;
  alturaCm: number | null;
  ejercicioFavoritoId: number | null;
  metas: Meta[];
}

export interface Marca {
  ejercicioId: number;
  nombre: string;
  equipamiento: string;
  esFavorito: boolean;
  mejorKg: number | null;
  meta: AvanceMeta | null;
}

// Se mide dentro de una misma sesión.
export interface AvanceMeta {
  series: number;
  repeticiones: number;
  pesoKg: number;
  // Lo más que se hizo con al menos ese peso y esas repeticiones.
  seriesLogradas: number;
  // El mayor peso con el que se completaron todas las series y repeticiones.
  pesoLogradoKg: number | null;
}

// Lo que escribe el usuario en el formulario, antes de validar.
export interface PerfilTexto {
  nombre: string;
  fechaNacimiento: string;
  sexo: string;
  peso: string;
  altura: string;
  ejercicioFavoritoId: string;
  metas: MetaTexto[];
}

export interface MetaTexto {
  ejercicioId: string;
  series: string;
  repeticiones: string;
  peso: string;
}

const aNumero = (texto: string) => Number(texto.replace(",", "."));
const ENTERO = /^[1-9]\d{0,2}$/;
const DECIMAL = /^\d{1,4}([.,]\d{1,2})?$/;

export const esquemaPerfil = z
  .object({
    nombre: z.string().trim().min(1, "Poné tu nombre"),
    fechaNacimiento: z
      .string()
      .min(1, "Poné tu fecha de nacimiento")
      .refine((fecha) => fecha >= "1900-01-01" && fecha <= hoy(), "La fecha de nacimiento no es válida"),
    sexo: z.enum(["mujer", "hombre"], { message: "Elegí tu sexo" }),
    peso: z
      .string()
      .trim()
      .refine((t) => t === "" || (DECIMAL.test(t) && aNumero(t) > 0), "Peso: poné un número, por ejemplo 72,5"),
    altura: z
      .string()
      .trim()
      .regex(/^([1-9]\d{1,2})?$/, "Altura: ponela en centímetros, por ejemplo 172"),
    ejercicioFavoritoId: z.string(),
    metas: z
      .array(
        z.object({
          ejercicioId: z.string().min(1, "Elegí un ejercicio en cada objetivo").transform(Number),
          series: z.string().trim().regex(ENTERO, "Poné las series de cada objetivo, desde 1"),
          repeticiones: z.string().trim().regex(ENTERO, "Poné las repeticiones de cada objetivo, desde 1"),
          peso: z.string().trim().regex(DECIMAL, "Poné los kg de cada objetivo (0 si es con tu cuerpo)"),
        }),
      )
      .transform((metas): Meta[] => 
        metas.map((m) => ({
          ejercicioId: m.ejercicioId,
          series: Number(m.series),
          repeticiones: Number(m.repeticiones),
          pesoKg: aNumero(m.peso),
        })),
      ),
  })
  .transform(
    (p): Perfil => ({
      nombre: p.nombre,
      fechaNacimiento: p.fechaNacimiento,
      sexo: p.sexo,
      pesoKg: p.peso === "" ? null : aNumero(p.peso),
      alturaCm: p.altura === "" ? null : Number(p.altura),
      ejercicioFavoritoId: p.ejercicioFavoritoId === "" ? null : Number(p.ejercicioFavoritoId),
      metas: p.metas,
    }),
  );

export const PERFIL_VACIO: PerfilTexto = {
  nombre: "",
  fechaNacimiento: "",
  sexo: "",
  peso: "",
  altura: "",
  ejercicioFavoritoId: "",
  metas: [],
};

const aTexto = (numero: number | null) => (numero === null ? "" : String(numero).replace(".", ","));

export const perfilATexto = (perfil: Perfil): PerfilTexto => ({
  nombre: perfil.nombre,
  fechaNacimiento: perfil.fechaNacimiento,
  sexo: perfil.sexo,
  peso: aTexto(perfil.pesoKg),
  altura: aTexto(perfil.alturaCm),
  ejercicioFavoritoId: aTexto(perfil.ejercicioFavoritoId),
  metas: perfil.metas.map((m) => ({
    ejercicioId: String(m.ejercicioId),
    series: String(m.series),
    repeticiones: String(m.repeticiones),
    peso: aTexto(m.pesoKg),
  })),
});

export const describirKg = (numero: number) => `${numero.toLocaleString("es-AR", { maximumFractionDigits: 2 })} kg`;

const describirPeso = (pesoKg: number) => (pesoKg > 0 ? ` con ${describirKg(pesoKg)}` : "");

export const describirMeta = ({ series, repeticiones, pesoKg }: AvanceMeta): string =>
  `${series} × ${repeticiones}${describirPeso(pesoKg)}`;

export const cumplida = (meta: AvanceMeta): boolean => meta.seriesLogradas >= meta.series;

export function describirAvance(meta: AvanceMeta, mejorKg: number | null): string {
  const { series, repeticiones, pesoKg, seriesLogradas, pesoLogradoKg } = meta;
  if (cumplida(meta)) return "¡Lo lograste!";
  if (mejorKg === null) return "Todavía no lo registraste.";

  const partes: string[] = [];
  if (pesoLogradoKg !== null) {
    partes.push(`Ya hacés ${series} × ${repeticiones}${describirPeso(pesoLogradoKg)}: estás a ${describirKg(pesoKg - pesoLogradoKg)}.`);
  }
  if (seriesLogradas > 0) {
    partes.push(`Hiciste ${seriesLogradas} de las ${series} series${describirPeso(pesoKg)}.`);
  }
  if (partes.length > 0) return partes.join(" ");
  return `Todavía no completaste ${series} × ${repeticiones} en una sesión.`;
}

// Entre 0 y 1. Cuenta lo que esté más cerca: el peso con todas las series, o las series con todo el peso.
export function progreso(meta: AvanceMeta): number {
  const porSeries = meta.seriesLogradas / meta.series;
  const porPeso = meta.pesoKg > 0 ? (meta.pesoLogradoKg ?? 0) / meta.pesoKg : 0;
  return Math.min(1, Math.max(porSeries, porPeso));
}
