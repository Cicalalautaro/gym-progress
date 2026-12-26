import { useState } from "react";
import BotonIcono from "./BotonIcono";
import Dialogo from "./Dialogo";
import HistorialEjercicio from "./HistorialEjercicio";

interface Props {
  ejercicioId: number;
  nombre: string;
  equipamiento: string;
}

export default function BotonHistorial({ ejercicioId, nombre, equipamiento }: Props) {
  const [abierto, setAbierto] = useState(false);

  return (
    <>
      <BotonIcono icono="historial" descripcion={`Historial de ${nombre}`} alPulsar={() => setAbierto(true)} />
      {abierto && (
        <Dialogo
          titulo={
            <>
              {nombre} <span className="secundario">· {equipamiento}</span>
            </>
          }
          alCerrar={() => setAbierto(false)}
        >
          <HistorialEjercicio ejercicioId={ejercicioId} />
        </Dialogo>
      )}
    </>
  );
}
