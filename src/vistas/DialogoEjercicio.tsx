import { usarEjercicios } from "../hooks/usarEjercicios";
import Dialogo from "./Dialogo";
import FormularioEjercicio from "./FormularioEjercicio";

interface Props {
  alCrear: (id: number) => void;
  alCerrar: () => void;
}

// Alta de un ejercicio sin salir de la pantalla en la que hizo falta.
export default function DialogoEjercicio({ alCrear, alCerrar }: Props) {
  const vm = usarEjercicios();

  return (
    <Dialogo titulo="Cargar ejercicio" alCerrar={alCerrar}>
      <FormularioEjercicio vm={vm} alCrear={alCrear} />
      {vm.error && <p role="alert">{vm.error}</p>}
    </Dialogo>
  );
}
