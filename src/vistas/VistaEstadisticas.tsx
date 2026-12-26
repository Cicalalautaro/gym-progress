import { usarEstadisticas } from "../hooks/usarEstadisticas";
import BarraMusculo from "./BarraMusculo";

export default function VistaEstadisticas() {
  const { musculos, cargando, error } = usarEstadisticas();

  if (cargando) return <p>Cargando…</p>;
  if (error) return <p role="alert">{error}</p>;

  const trabajados = musculos.filter((m) => m.series > 0);
  const sinTrabajar = musculos.filter((m) => m.series === 0);
  if (trabajados.length === 0) {
    return <p>Agregá ejercicios a la rutina para ver qué músculos trabajás.</p>;
  }
  const maximo = trabajados[0].series;

  return (
    <section>
      <h2>Series planificadas por semana</h2>
      <p className="secundario">Según tu rutina, de más a menos series.</p>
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
