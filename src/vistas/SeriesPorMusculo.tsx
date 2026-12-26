import type { TrabajoMusculo } from "../modelos/estadisticas";
import BarraMusculo from "./BarraMusculo";

interface Props {
  musculos: TrabajoMusculo[];
  periodo: string;
}

export default function SeriesPorMusculo({ musculos, periodo }: Props) {
  const trabajados = musculos.filter((m) => m.series > 0);
  const sinTrabajar = musculos.filter((m) => m.series === 0);
  if (trabajados.length === 0) return null;
  const maximo = trabajados[0].series;

  return (
    <section>
      <h2>Series por músculo</h2>
      <p className="secundario">{periodo}, de más a menos series.</p>
      <div className="grilla">
        {trabajados.map((musculo) => (
          <article key={musculo.grupoMuscularId} className="tarjeta musculo">
            <BarraMusculo musculo={musculo} maximo={maximo} />
            <div className="secundario detalle">
              {musculo.ejercicios} {musculo.ejercicios === 1 ? "ejercicio" : "ejercicios"}
              {musculo.subgrupos.filter((s) => s.series > 0).map((s) => (
                <div key={s.grupoMuscularId} className="fila entre">
                  <span>{s.nombre}</span>
                  <span>{s.series}</span>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
      {sinTrabajar.length > 0 && (
        <p className="secundario">Sin trabajo directo: {sinTrabajar.map((m) => m.nombre).join(", ")}</p>
      )}
    </section>
  );
}
