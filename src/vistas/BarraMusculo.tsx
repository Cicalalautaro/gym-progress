import type { TrabajoMusculo } from "../modelos/estadisticas";

interface Props {
  musculo: TrabajoMusculo;
  // Series que equivalen a la barra llena.
  maximo: number;
}

export default function BarraMusculo({ musculo, maximo }: Props) {
  return (
    <div>
      <div className="fila entre">
        <span className="capital">{musculo.nombre}</span>
        <span className="secundario">
          {musculo.series} {musculo.series === 1 ? "serie" : "series"}
        </span>
      </div>
      <div className="barra">
        <div style={{ width: `${(musculo.series / Math.max(1, maximo)) * 100}%` }} />
      </div>
    </div>
  );
}
