import { PROPIO_PESO } from "../modelos/ejercicio";
import { cumplida, describirAvance, describirKg, describirMeta, progreso, type Marca } from "../modelos/perfil";
import BotonHistorial from "./BotonHistorial";
import Icono from "./Icono";

interface Props {
  marca: Marca;
  pesoPropioKg: number | null;
}

// El ejercicio favorito ocupa todo el ancho y muestra la mejor marca en grande.
export default function TarjetaMarca({ marca, pesoPropioKg }: Props) {
  const { ejercicioId, nombre, equipamiento, esFavorito, mejorKg, meta } = marca;
  const veces = pesoPropioKg && mejorKg && equipamiento !== PROPIO_PESO ? mejorKg / pesoPropioKg : null;

  return (
    <article className={esFavorito ? "tarjeta musculo favorito" : "tarjeta musculo"}>
      <div className="fila entre">
        <span className="titulo">
          {esFavorito && (
            <span className="estrella" title="Tu ejercicio favorito">
              <Icono nombre="favorita" />{" "}
            </span>
          )}
          <strong>{nombre}</strong> <span className="secundario">· {equipamiento}</span>
        </span>
        <BotonHistorial ejercicioId={ejercicioId} nombre={nombre} equipamiento={equipamiento} />
      </div>

      <div className="fila entre">
        <div>
          {meta && (
            <>
              <div>Objetivo: {describirMeta(meta)}</div>
              <div>{describirAvance(meta, mejorKg)}</div>
            </>
          )}
          {!meta && mejorKg === null && <div>Todavía no lo registraste.</div>}
          {!esFavorito && mejorKg !== null && mejorKg > 0 && (
            <div className="secundario">Tu mejor marca: {describirKg(mejorKg)}</div>
          )}
          {veces !== null && (
            <div className="secundario">
              Levantaste {veces.toLocaleString("es-AR", { maximumFractionDigits: 2 })} veces tu peso.
            </div>
          )}
        </div>
        {esFavorito && mejorKg !== null && mejorKg > 0 && (
          <div className="mejor">
            <div className="numero">{describirKg(mejorKg)}</div>
            <div className="secundario">tu mejor marca</div>
          </div>
        )}
      </div>

      {meta && (
        <div className={cumplida(meta) ? "barra logrado" : "barra"}>
          <div style={{ width: `${progreso(meta) * 100}%` }} />
        </div>
      )}
    </article>
  );
}
