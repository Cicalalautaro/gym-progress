import { z } from "zod";
import { hoy } from "./fecha";

export type Sexo = "mujer" | "hombre";

// Espejo de los structs de Rust (serde camelCase).
export interface Meta {
  ejercicioId: number;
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
  metaKg: number | null;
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
  peso: string;
}

const aNumero = (texto: string) => Number(texto.replace(",", "."));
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
          peso: z
            .string()
            .trim()
            .refine((t) => DECIMAL.test(t) && aNumero(t) > 0, "Poné cuántos kg querés levantar en cada objetivo"),
        }),
      )
      .transform((metas): Meta[] => metas.map((m) => ({ ejercicioId: m.ejercicioId, pesoKg: aNumero(m.peso) }))),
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
  metas: perfil.metas.map((m) => ({ ejercicioId: String(m.ejercicioId), peso: aTexto(m.pesoKg) })),
});

const kg = (numero: number) => `${numero.toLocaleString("es-AR", { maximumFractionDigits: 2 })} kg`;

export function describirMarca({ mejorKg, metaKg }: Marca): string {
  if (metaKg === null) return mejorKg === null ? "Todavía no lo registraste." : `Tu mejor marca: ${kg(mejorKg)}.`;
  if (mejorKg === null) return `Tu objetivo es ${kg(metaKg)}. Todavía no lo registraste.`;
  if (mejorKg >= metaKg) return `¡Llegaste a tu objetivo de ${kg(metaKg)}! Tu mejor marca: ${kg(mejorKg)}.`;
  return `Estás a ${kg(metaKg - mejorKg)} de tu objetivo (${kg(mejorKg)} de ${kg(metaKg)}).`;
}
