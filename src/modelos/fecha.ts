// Fechas como texto AAAA-MM-DD, en hora local. Ordenadas como texto quedan en orden cronológico.
const aTexto = (fecha: Date): string => {
  const dos = (n: number) => String(n).padStart(2, "0");
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
};

export const aFecha = (texto: string): Date => {
  const [anio, mes, dia] = texto.split("-").map(Number);
  return new Date(anio, mes - 1, dia);
};

export const hoy = () => aTexto(new Date());

export const sumarDias = (texto: string, dias: number): string => {
  const fecha = aFecha(texto);
  fecha.setDate(fecha.getDate() + dias);
  return aTexto(fecha);
};

// 0 = lunes, 6 = domingo.
export const indiceDiaSemana = (texto: string): number => (aFecha(texto).getDay() + 6) % 7;

export const lunesDe = (texto: string): string => sumarDias(texto, -indiceDiaSemana(texto));

// "24/12"
export const fechaCorta = (texto: string): string => texto.slice(5).split("-").reverse().join("/");

// "24/12/2026"
export const fechaCompleta = (texto: string): string => texto.split("-").reverse().join("/");

export function edadDe(nacimiento: string): number {
  const actual = hoy();
  const anios = Number(actual.slice(0, 4)) - Number(nacimiento.slice(0, 4));
  return actual.slice(5) < nacimiento.slice(5) ? anios - 1 : anios;
}
