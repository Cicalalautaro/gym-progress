import { useState } from "react";
import { usarEjercicios } from "../hooks/usarEjercicios";
import type { FilaPorcentaje } from "../modelos/ejercicio";
import CuerpoMusculos from "./CuerpoMusculos";
import Dialogo from "./Dialogo";
import FormularioEjercicio from "./FormularioEjercicio";

interface Props {
  alCrear: (id: number) => void;
  alCerrar: () => void;
}

// Alta de un ejercicio sin salir de la pantalla en la que hizo falta.
export default function DialogoEjercicio({ alCrear, alCerrar }: Props) {
  const vm = usarEjercicios();
  const [porcentajes, setPorcentajes] = useState<FilaPorcentaje[]>([]);

  return (
    <Dialogo titulo="Cargar ejercicio" alCerrar={alCerrar}>
      <div className="con-panel">
        <div>
          <FormularioEjercicio
            vm={vm}
            porcentajes={porcentajes}
            alCambiarPorcentajes={setPorcentajes}
            alCrear={alCrear}
          />
          {vm.error && <p role="alert">{vm.error}</p>}
        </div>
        <CuerpoMusculos sexo={vm.sexo} grupos={vm.grupos} filas={porcentajes} />
      </div>
    </Dialogo>
  );
}
