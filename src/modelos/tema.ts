// Los colores de cada tema están en src/estilos.css, bajo el mismo id.
export const TEMAS = [
  { id: "grafito", nombre: "Grafito" },
  { id: "lima", nombre: "Lima" },
  { id: "brasa", nombre: "Brasa" },
  { id: "violeta", nombre: "Violeta" },
  { id: "rojo", nombre: "Rojo" },
  { id: "amarillo", nombre: "Amarillo" },
  { id: "claro", nombre: "Claro" },
] as const;

export type Tema = (typeof TEMAS)[number]["id"];

export const TEMA_INICIAL: Tema = "grafito";
