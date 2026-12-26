import { useState, type FormEvent } from "react";
import type { SeriesPorEjercicio } from "../hooks/usarSesiones";
import { fechaCorta } from "../modelos/fecha";
import type { RutinaDia, RutinaEjercicio } from "../modelos/rutina";
import { describirSeries, type SerieTexto } from "../modelos/sesion";
import Icono from "./Icono";

interface Props {
  dias: RutinaDia[];
  diaSugerido: RutinaDia;
  alGuardar: (dia: RutinaDia, series: SeriesPorEjercicio) => Promise<string | null>;
  alCerrar: () => void;
}

const VACIA: SerieTexto = { peso: "", repeticiones: "" };

// Tantas filas como series objetivo.
const filasIniciales = (dia: RutinaDia): SeriesPorEjercicio =>
  Object.fromEntries(
    dia.ejercicios.map((ej) => [ej.ejercicioId, Array(ej.seriesObjetivo ?? 1).fill(VACIA)]),
  );

const objetivo = (ej: RutinaEjercicio) => {
  const peso = ej.pesoObjetivoKg === null ? "" : ` · ${ej.pesoObjetivoKg.toLocaleString("es-AR")} kg`;
  return `Objetivo: ${ej.seriesObjetivo ?? "–"} × ${ej.repeticionesObjetivo ?? "–"}${peso}`;
};

export default function FormularioSesion({ dias, diaSugerido, alGuardar, alCerrar }: Props) {
  const [dia, setDia] = useState(diaSugerido);
  const [series, setSeries] = useState(() => filasIniciales(diaSugerido));
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const elegirDia = (id: number) => {
    const elegido = dias.find((d) => d.id === id);
    if (!elegido) return;
    setDia(elegido);
    setSeries(filasIniciales(elegido));
    setError(null);
  };

  const cambiar = (ejercicioId: number, indice: number, cambio: Partial<SerieTexto>) =>
    setSeries({
      ...series,
      [ejercicioId]: series[ejercicioId].map((s, i) => (i === indice ? { ...s, ...cambio } : s)),
    });

  // La serie nueva arranca con el peso de la anterior.
  const agregar = (ejercicioId: number) => {
    const actuales = series[ejercicioId];
    const peso = actuales[actuales.length - 1]?.peso ?? "";
    setSeries({ ...series, [ejercicioId]: [...actuales, { peso, repeticiones: "" }] });
  };

  // Copia la primera serie en las que siguen vacías.
  const completar = (ejercicioId: number) => {
    const [primera, ...resto] = series[ejercicioId];
    setSeries({
      ...series,
      [ejercicioId]: [
        primera,
        ...resto.map((s) => ({
          peso: s.peso || primera.peso,
          repeticiones: s.repeticiones || primera.repeticiones,
        })),
      ],
    });
  };

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault();
    setGuardando(true);
    const mensaje = await alGuardar(dia, series);
    setGuardando(false);
    if (mensaje) setError(mensaje);
    else alCerrar();
  };

  return (
    <form className="tarjeta sesion" onSubmit={enviar}>
      <label className="fila">
        Rutina del
        <select value={dia.id} onChange={(e) => elegirDia(Number(e.target.value))}>
          {dias.map((d) => (
            <option key={d.id} value={d.id}>
              {d.diaSemana}
            </option>
          ))}
        </select>
      </label>

      {dia.ejercicios.length === 0 && <div>Ese día no tiene ejercicios. Agregalos en Rutina.</div>}

      {dia.ejercicios.map((ej) => (
        <fieldset key={ej.id}>
          <legend>
            <strong>{ej.nombre}</strong> <span className="secundario">· {ej.equipamiento}</span>
          </legend>
          <div className="secundario">
            {objetivo(ej)}
            {ej.ultimoRegistro &&
              ` | Último (${fechaCorta(ej.ultimoRegistro.fecha)}): ${describirSeries(ej.ultimoRegistro.series)}`}
          </div>
          <div className="series">
            {series[ej.ejercicioId].map((serie, i) => (
              <div key={i} className="fila">
                <span className="secundario">{i + 1}</span>
                <input
                  aria-label={`${ej.nombre}, serie ${i + 1}, peso`}
                  inputMode="decimal"
                  placeholder="kg"
                  value={serie.peso}
                  onChange={(e) => cambiar(ej.ejercicioId, i, { peso: e.target.value })}
                />
                ×
                <input
                  aria-label={`${ej.nombre}, serie ${i + 1}, repeticiones`}
                  inputMode="numeric"
                  placeholder="reps"
                  value={serie.repeticiones}
                  onChange={(e) => cambiar(ej.ejercicioId, i, { repeticiones: e.target.value })}
                />
              </div>
            ))}
          </div>
          <div className="fila acciones">
            <button type="button" onClick={() => completar(ej.ejercicioId)}>
              Repetir la primera
            </button>
            <button type="button" onClick={() => agregar(ej.ejercicioId)}>
              <Icono nombre="agregar" /> Serie
            </button>
          </div>
        </fieldset>
      ))}

      {error && <div role="alert">{error}</div>}
      <div className="fila">
        <button type="submit" className="principal" disabled={guardando || dia.ejercicios.length === 0}>
          Guardar sesión
        </button>
        <button type="button" onClick={alCerrar}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
