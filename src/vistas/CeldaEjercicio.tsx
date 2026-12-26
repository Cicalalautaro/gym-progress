import { fechaCorta } from "../modelos/fecha";
import type { Direccion, RutinaEjercicio } from "../modelos/rutina";
import { describirSeries } from "../modelos/sesion";
import BotonHistorial from "./BotonHistorial";
import BotonIcono from "./BotonIcono";

interface Props {
  ejercicio: RutinaEjercicio;
  esPrimero: boolean;
  esUltimo: boolean;
  alMover: (direccion: Direccion) => void;
  alEditar: () => void;
  alQuitar: () => void;
}

export default function CeldaEjercicio({ ejercicio, esPrimero, esUltimo, alMover, alEditar, alQuitar }: Props) {
  const { nombre, equipamiento, seriesObjetivo, repeticionesObjetivo, pesoObjetivoKg, ultimoRegistro } = ejercicio;

  return (
    <>
      <strong>{nombre}</strong>
      <span className="secundario"> · {equipamiento}</span>
      <div>
        {seriesObjetivo ?? "–"} × {repeticionesObjetivo ?? "–"}
        {pesoObjetivoKg !== null && ` · ${pesoObjetivoKg.toLocaleString("es-AR")} kg`}
      </div>
      {ultimoRegistro && (
        <div className="secundario ultimo">
          Último ({fechaCorta(ultimoRegistro.fecha)}): {describirSeries(ultimoRegistro.series)}
        </div>
      )}
      <div className="acciones">
        <BotonIcono
          icono="subir"
          descripcion={`Subir ${nombre}`}
          deshabilitado={esPrimero}
          alPulsar={() => alMover("arriba")}
        />
        <BotonIcono
          icono="bajar"
          descripcion={`Bajar ${nombre}`}
          deshabilitado={esUltimo}
          alPulsar={() => alMover("abajo")}
        />
        <BotonHistorial ejercicioId={ejercicio.ejercicioId} nombre={nombre} equipamiento={equipamiento} />
        <BotonIcono icono="editar" descripcion={`Editar objetivos de ${nombre}`} alPulsar={alEditar} />
        <BotonIcono icono="borrar" descripcion={`Quitar ${nombre} de este día`} alPulsar={alQuitar} />
      </div>
    </>
  );
}
