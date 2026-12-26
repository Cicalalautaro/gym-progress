import { useState, type FormEvent } from "react";
import type { SeriesPorEjercicio } from "../hooks/usarSesiones";
import type { EjercicioResumen } from "../modelos/ejercicio";
import { fechaCorta } from "../modelos/fecha";
import type { RutinaDia, RutinaEjercicio } from "../modelos/rutina";
import { describirSeries, estaVacia, type SerieTexto, type UltimoRegistro } from "../modelos/sesion";
import DialogoEjercicio from "./DialogoEjercicio";
import SeriesEjercicio from "./SeriesEjercicio";

interface Props {
  dias: RutinaDia[];
  // null: sin rutina.
  diaSugerido: RutinaDia | null;
  // Todos los cargados en la app, para sumar los que no son de ese día.
  ejercicios: EjercicioResumen[];
  pesoPropioKg: number | null;
  recargarEjercicios: () => Promise<EjercicioResumen[]>;
  buscarUltimo: (ejercicioId: number) => Promise<UltimoRegistro | null>;
  alGuardar: (
    dia: RutinaDia | null,
    ejercicios: { ejercicioId: number; nombre: string }[],
    series: SeriesPorEjercicio,
  ) => Promise<string | null>;
  alCerrar: () => void;
}

interface Extra {
  ejercicioId: number;
  nombre: string;
  equipamiento: string;
  ultimoRegistro: UltimoRegistro | null;
}

const VACIA: SerieTexto = { peso: "", repeticiones: "" };

// Tantas filas como series objetivo.
const filasIniciales = (dia: RutinaDia | null): SeriesPorEjercicio =>
  Object.fromEntries(
    (dia?.ejercicios ?? []).map((ej) => [ej.ejercicioId, Array(ej.seriesObjetivo ?? 1).fill(VACIA)]),
  );

const objetivo = (ej: RutinaEjercicio) => {
  const peso = ej.pesoObjetivoKg === null ? "" : ` · ${ej.pesoObjetivoKg.toLocaleString("es-AR")} kg`;
  return `Objetivo: ${ej.seriesObjetivo ?? "–"} × ${ej.repeticionesObjetivo ?? "–"}${peso}`;
};

const conUltimo = (texto: string, ultimo: UltimoRegistro | null) =>
  ultimo ? `${texto} | Último (${fechaCorta(ultimo.fecha)}): ${describirSeries(ultimo.series)}` : texto;

export default function FormularioSesion({
  dias,
  diaSugerido,
  ejercicios,
  pesoPropioKg,
  recargarEjercicios,
  buscarUltimo,
  alGuardar,
  alCerrar,
}: Props) {
  const [dia, setDia] = useState(diaSugerido);
  const [series, setSeries] = useState(() => filasIniciales(diaSugerido));
  const [sumados, setSumados] = useState<Extra[]>([]);
  const [cargandoNuevo, setCargandoNuevo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const delDia = dia?.ejercicios ?? [];
  const esDelDia = (ejercicioId: number) => delDia.some((ej) => ej.ejercicioId === ejercicioId);
  // Si se cambia a un día que ya tiene un ejercicio sumado, se muestra una sola vez.
  const extras = sumados.filter((ej) => !esDelDia(ej.ejercicioId));
  const opciones = ejercicios.filter(
    (ej) => !esDelDia(ej.id) && !extras.some((extra) => extra.ejercicioId === ej.id),
  );
  const enSesion = [...delDia, ...extras];

  // Al cambiar de día, los ejercicios sumados se conservan con lo que ya se escribió.
  const elegirDia = (id: string) => {
    const elegido = dias.find((d) => String(d.id) === id) ?? null;
    const nuevas = filasIniciales(elegido);
    for (const { ejercicioId } of sumados) {
      const escritas = series[ejercicioId] ?? [VACIA];
      if (!nuevas[ejercicioId] || escritas.some((s) => !estaVacia(s))) nuevas[ejercicioId] = escritas;
    }
    setDia(elegido);
    setSeries(nuevas);
    setError(null);
  };

  const cambiarSeries = (ejercicioId: number, nuevas: SerieTexto[]) =>
    setSeries((actuales) => ({ ...actuales, [ejercicioId]: nuevas }));

  const sumar = async (id: number, disponibles = ejercicios) => {
    const elegido = disponibles.find((ej) => ej.id === id);
    if (!elegido) return;
    const { nombre, equipamiento } = elegido;
    const ultimoRegistro = await buscarUltimo(id);
    setSeries((actuales) => ({ ...actuales, [id]: actuales[id] ?? [VACIA] }));
    setSumados((actuales) => [
      ...actuales.filter((ej) => ej.ejercicioId !== id),
      { ejercicioId: id, nombre, equipamiento, ultimoRegistro },
    ]);
  };

  const quitar = (id: number) => {
    setSumados((actuales) => actuales.filter((ej) => ej.ejercicioId !== id));
    cambiarSeries(id, [VACIA]);
  };

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault();
    setGuardando(true);
    const mensaje = await alGuardar(dia, enSesion, series);
    setGuardando(false);
    if (mensaje) setError(mensaje);
    else alCerrar();
  };

  return (
    <>
      <form className="tarjeta sesion" onSubmit={enviar}>
        {dias.length > 0 && (
          <label className="fila">
            Qué entrenaste
            <select value={dia?.id ?? ""} onChange={(e) => elegirDia(e.target.value)}>
              {dias.map((d) => (
                <option key={d.id} value={d.id}>
                  Rutina del {d.diaSemana}
                </option>
              ))}
              <option value="">Sin rutina</option>
            </select>
          </label>
        )}

        {enSesion.length === 0 && <div>Agregá los ejercicios que hiciste.</div>}

        {delDia.map((ej) => (
          <SeriesEjercicio
            key={ej.ejercicioId}
            nombre={ej.nombre}
            equipamiento={ej.equipamiento}
            pesoPropioKg={pesoPropioKg}
            detalle={conUltimo(objetivo(ej), ej.ultimoRegistro)}
            series={series[ej.ejercicioId]}
            alCambiar={(nuevas) => cambiarSeries(ej.ejercicioId, nuevas)}
          />
        ))}

        {extras.map((ej) => (
          <SeriesEjercicio
            key={ej.ejercicioId}
            nombre={ej.nombre}
            equipamiento={ej.equipamiento}
            pesoPropioKg={pesoPropioKg}
            detalle={conUltimo(dia ? "Fuera de la rutina de ese día" : "Sin objetivo", ej.ultimoRegistro)}
            series={series[ej.ejercicioId]}
            alCambiar={(nuevas) => cambiarSeries(ej.ejercicioId, nuevas)}
            alQuitar={() => quitar(ej.ejercicioId)}
          />
        ))}

        <div className="fila">
          {opciones.length > 0 && (
            <select
              aria-label="Agregar otro ejercicio"
              value=""
              onChange={(e) => sumar(Number(e.target.value))}
            >
              <option value="">+ Agregar otro ejercicio</option>
              {opciones.map((ej) => (
                <option key={ej.id} value={ej.id}>
                  {ej.nombre} · {ej.equipamiento}
                </option>
              ))}
            </select>
          )}
          <button type="button" className="discreto" onClick={() => setCargandoNuevo(true)}>
            ¿No aparece? Cargalo acá
          </button>
        </div>

        {error && <div role="alert">{error}</div>}
        <div className="fila">
          <button type="submit" className="principal" disabled={guardando || enSesion.length === 0}>
            Guardar sesión
          </button>
          <button type="button" onClick={alCerrar}>
            Cancelar
          </button>
        </div>
      </form>
      {/* Va afuera del formulario de la sesión: tiene el suyo. */}
      {cargandoNuevo && (
        <DialogoEjercicio
          alCerrar={() => setCargandoNuevo(false)}
          alCrear={async (id) => {
            setCargandoNuevo(false);
            await sumar(id, await recargarEjercicios());
          }}
        />
      )}
    </>
  );
}
