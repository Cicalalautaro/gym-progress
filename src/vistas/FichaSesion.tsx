import { useState } from "react";
import { describirSeries, type Sesion } from "../modelos/sesion";
import BotonIcono from "./BotonIcono";

interface Props {
  sesion: Sesion;
  // Devuelve el mensaje de error, o null si salió bien.
  alEliminar: () => Promise<string | null>;
}

export default function FichaSesion({ sesion, alEliminar }: Props) {
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <li className="tarjeta">
      <div className="fila entre">
        <span>
          <strong>{sesion.diaSemana ? `Rutina del ${sesion.diaSemana}` : "Sesión sin rutina"}</strong>
          {sesion.rutina && <span className="secundario"> · {sesion.rutina}</span>}
        </span>
        {confirmando ? (
          <span className="fila">
            <button type="button" className="peligro" onClick={async () => setError(await alEliminar())}>
              Sí, eliminar
            </button>
            <button type="button" onClick={() => setConfirmando(false)}>
              No
            </button>
          </span>
        ) : (
          <BotonIcono icono="borrar" descripcion="Eliminar sesión" alPulsar={() => setConfirmando(true)} />
        )}
      </div>
      {sesion.ejercicios.map((ej) => (
        <div key={ej.ejercicioId}>
          {ej.nombre} <span className="secundario">· {ej.equipamiento}:</span> {describirSeries(ej.series)}
        </div>
      ))}
      {error && <div role="alert">{error}</div>}
    </li>
  );
}
