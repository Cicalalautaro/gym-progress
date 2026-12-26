// Fechas como texto AAAA-MM-DD, en hora local. Ordenadas como texto quedan en orden cronológico.
const aTexto = (fecha: Date): string => {
  const dos = (n: number) => String(n).padStart(2, "0");
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
};

const aFecha = (texto: string): Date => {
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
