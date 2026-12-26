import { useState } from "react";
import { usarHistorial } from "../hooks/usarHistorial";
import { usarNavegacion } from "../hooks/usarNavegacion";
import { fechaCompleta } from "../modelos/fecha";
import { conUnidad, metricasPara, type Metrica } from "../modelos/metrica";
import { describirSeries, type RegistroEjercicio } from "../modelos/sesion";
import GraficoHistorial from "./GraficoHistorial";

function resumir(registros: RegistroEjercicio[], metrica: Metrica): string {
  const valores = registros.map(metrica.valor);
  const mejor = registros[valores.indexOf(Math.max(...valores))];
  const texto = `Mejor: ${conUnidad(metrica.valor(mejor), metrica)} (${fechaCompleta(mejor.fecha)})`;
  if (registros.length === 1) return texto;

  const cambio = valores[valores.length - 1] - valores[0];
  const signo = cambio > 0 ? "+" : "";
  return `${texto} · Desde la primera sesión: ${signo}${conUnidad(cambio, metrica)}`;
}

export default function HistorialEjercicio({ ejercicioId }: { ejercicioId: number }) {
  const { registros, cargando, error } = usarHistorial(ejercicioId);
  const ir = usarNavegacion();
  const [elegida, setElegida] = useState<string | null>(null);

  if (cargando) return <p>Cargando…</p>;
  if (error) return <p role="alert">{error}</p>;
  if (registros.length === 0) {
    return (
      <div className="atajo">
        <span>Todavía no registraste este ejercicio. Cuando lo hagas, acá vas a ver tu avance.</span>
        <button type="button" className="principal" onClick={() => ir("sesiones", "registrar")}>
          Registrar sesión
        </button>
      </div>
    );
  }

  const metricas = metricasPara(registros);
  const metrica = metricas.find((m) => m.id === elegida) ?? metricas[0];

  return (
    <>
      <div className="fila metricas">
        {metricas.map((m) => (
          <button key={m.id} type="button" aria-pressed={m === metrica} onClick={() => setElegida(m.id)}>
            {m.nombre}
          </button>
        ))}
      </div>
      <div className="secundario">{resumir(registros, metrica)}</div>
      {registros.length > 1 ? (
        <GraficoHistorial registros={registros} metrica={metrica} />
      ) : (
        <p>Con una sesión más vas a ver el gráfico.</p>
      )}
      <table className="registros">
        <thead>
          <tr>
            <th scope="col">Fecha</th>
            <th scope="col">Series</th>
          </tr>
        </thead>
        <tbody>
          {[...registros].reverse().map((r) => (
            <tr key={r.sesionId}>
              <td>{fechaCompleta(r.fecha)}</td>
              <td>{describirSeries(r.series)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
