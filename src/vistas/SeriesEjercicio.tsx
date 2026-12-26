import { PROPIO_PESO } from "../modelos/ejercicio";
import type { SerieTexto } from "../modelos/sesion";
import BotonIcono from "./BotonIcono";
import Icono from "./Icono";

interface Props {
  nombre: string;
  equipamiento: string;
  detalle: string;
  series: SerieTexto[];
  // El del perfil, si se cargó.
  pesoPropioKg: number | null;
  alCambiar: (series: SerieTexto[]) => void;
  // Solo para los que se sumaron a mano.
  alQuitar?: () => void;
}

export default function SeriesEjercicio({
  nombre,
  equipamiento,
  detalle,
  series,
  pesoPropioKg,
  alCambiar,
  alQuitar,
}: Props) {
  const cambiar = (indice: number, cambio: Partial<SerieTexto>) =>
    alCambiar(series.map((s, i) => (i === indice ? { ...s, ...cambio } : s)));

  // La serie nueva arranca con el peso de la anterior.
  const agregar = () => alCambiar([...series, { peso: series[series.length - 1]?.peso ?? "", repeticiones: "" }]);

  // Copia la primera serie en las que siguen vacías.
  const completar = () => {
    const [primera, ...resto] = series;
    alCambiar([
      primera,
      ...resto.map((s) => ({
        peso: s.peso || primera.peso,
        repeticiones: s.repeticiones || primera.repeticiones,
      })),
    ]);
  };

  const usarPesoPropio = (kg: number) =>
    alCambiar(series.map((s) => ({ ...s, peso: String(kg).replace(".", ",") })));

  return (
    <fieldset>
      <legend>
        <strong>{nombre}</strong> <span className="secundario">· {equipamiento}</span>
      </legend>
      <div className="fila entre">
        <span className="secundario">{detalle}</span>
        {alQuitar && (
          <BotonIcono icono="borrar" descripcion={`Quitar ${nombre} de la sesión`} alPulsar={alQuitar} />
        )}
      </div>
      <div className="series">
        {series.map((serie, i) => (
          <div key={i} className="fila">
            <span className="secundario">{i + 1}</span>
            <input
              aria-label={`${nombre}, serie ${i + 1}, peso`}
              inputMode="decimal"
              placeholder="kg"
              value={serie.peso}
              onChange={(e) => cambiar(i, { peso: e.target.value })}
            />
            ×
            <input
              aria-label={`${nombre}, serie ${i + 1}, repeticiones`}
              inputMode="numeric"
              placeholder="reps"
              value={serie.repeticiones}
              onChange={(e) => cambiar(i, { repeticiones: e.target.value })}
            />
            {series.length > 1 && (
              <BotonIcono
                icono="borrar"
                descripcion={`Quitar serie ${i + 1} de ${nombre}`}
                alPulsar={() => alCambiar(series.filter((_, j) => j !== i))}
              />
            )}
          </div>
        ))}
      </div>
      <div className="fila acciones">
        <button type="button" onClick={completar}>
          Repetir la primera
        </button>
        <button type="button" onClick={agregar}>
          <Icono nombre="agregar" /> Serie
        </button>
        {equipamiento === PROPIO_PESO && pesoPropioKg !== null && (
          <button type="button" onClick={() => usarPesoPropio(pesoPropioKg)}>
            Usar mi peso ({pesoPropioKg.toLocaleString("es-AR")} kg)
          </button>
        )}
      </div>
    </fieldset>
  );
}
