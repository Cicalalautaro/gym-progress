import type { TrabajoMusculo } from "../modelos/estadisticas";
import BarraMusculo from "./BarraMusculo";

// Describe el plan de la rutina. Lo que se entrenó de verdad está en Estadísticas.
interface Props {
  musculos: TrabajoMusculo[];
  cantidadDias: number;
}

// Con más días, la tabla necesita más lugar: el panel muestra menos músculos y desde 4 días pasa a una línea.
export const resumenEnLinea = (cantidadDias: number) => cantidadDias >= 4;
const musculosVisibles = (cantidadDias: number) => (cantidadDias <= 2 ? 6 : 3);

export default function ResumenMusculos({ musculos, cantidadDias }: Props) {
  const principales = musculos.filter((m) => m.series > 0).slice(0, musculosVisibles(cantidadDias));
  if (principales.length === 0) return null;

  if (resumenEnLinea(cantidadDias)) {
    return (
      <aside className="fila resumen-linea">
        <span>
          <span className="secundario">Lo que más trabaja por semana: </span>
          {principales.map((m) => `${m.nombre} ${m.series}`).join(" · ")}
        </span>
      </aside>
    );
  }

  return (
    <aside className="tarjeta resumen">
      <h3>Lo que más trabaja por semana</h3>
      {principales.map((m) => (
        <BarraMusculo key={m.grupoMuscularId} musculo={m} maximo={principales[0].series} />
      ))}
    </aside>
  );
}
