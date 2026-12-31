import { useState } from "react";
import type { RutinaResumen } from "../modelos/rutina";
import FormularioNombre from "./FormularioNombre";
import Icono from "./Icono";

interface Props {
  rutinas: RutinaResumen[];
  actualId: number;
  alElegir: (id: number) => void;
  // Devuelve true si se guardó.
  alCrear: (nombre: string) => Promise<boolean>;
}

const COLORES = 6;

// Las rutinas en una fila, como los marcadores de un navegador.
export default function EtiquetasRutina({ rutinas, actualId, alElegir, alCrear }: Props) {
  const [creando, setCreando] = useState(false);

  return (
    <div className="etiquetas" role="group" aria-label="Tus rutinas">
      {rutinas.map(({ id, nombre, favorita }) => (
        <button
          key={id}
          type="button"
          className="etiqueta"
          title={favorita ? `${nombre} (favorita)` : nombre}
          aria-pressed={id === actualId}
          onClick={() => alElegir(id)}
        >
          {/* El color sale del id, así cada rutina conserva el suyo aunque se eliminen otras. */}
          <span className={favorita ? "icono-rutina llena" : "icono-rutina"} style={{ color: `var(--serie-${(id % COLORES) + 1})` }}>
            <Icono nombre={favorita ? "favorita" : "pesa"} />
          </span>
          <span className="nombre">{nombre}</span>
        </button>
      ))}
      {creando ? (
        <FormularioNombre textoBoton="Crear" alGuardar={alCrear} alCancelar={() => setCreando(false)} />
      ) : (
        <button type="button" className="etiqueta secundario" onClick={() => setCreando(true)}>
          <Icono nombre="agregar" /> Nueva rutina
        </button>
      )}
    </div>
  );
}
