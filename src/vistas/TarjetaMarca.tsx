import { PROPIO_PESO } from "../modelos/ejercicio";
import { describirMarca, type Marca } from "../modelos/perfil";

interface Props {
  marca: Marca;
  pesoPropioKg: number | null;
}

export default function TarjetaMarca({ marca, pesoPropioKg }: Props) {
  const { nombre, equipamiento, esFavorito, mejorKg, metaKg } = marca;
  const veces = pesoPropioKg && mejorKg && equipamiento !== PROPIO_PESO ? mejorKg / pesoPropioKg : null;

  return (
    <article className="tarjeta musculo">
      <div className="fila entre">
        <span>
          <strong>{nombre}</strong> <span className="secundario">· {equipamiento}</span>
        </span>
        {esFavorito && <span className="secundario">Favorito</span>}
      </div>
      <div>{describirMarca(marca)}</div>
      {veces !== null && (
        <div className="secundario">
          Levantaste {veces.toLocaleString("es-AR", { maximumFractionDigits: 2 })} veces tu peso.
        </div>
      )}
      {metaKg !== null && (
        <div className="barra">
          <div style={{ width: `${Math.min(1, (mejorKg ?? 0) / metaKg) * 100}%` }} />
        </div>
      )}
    </article>
  );
}
