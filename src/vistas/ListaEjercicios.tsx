import { usarEjercicios } from "../hooks/usarEjercicios";
import FichaEjercicio from "./FichaEjercicio";
import FormularioEjercicio from "./FormularioEjercicio";

export default function ListaEjercicios() {
  const vm = usarEjercicios();
  const { ejercicios, grupos, error } = vm;

  return (
    <section>
      <FormularioEjercicio vm={vm} />

      {error && <p role="alert">{error}</p>}

      <ul className="lista">
        {ejercicios.map((ej) => (
          <FichaEjercicio
            key={ej.id}
            ejercicio={ej}
            grupos={grupos}
            alGuardar={(filas) => vm.editarPorcentajes(ej.id, filas)}
            alEliminar={() => vm.eliminar(ej.id)}
          />
        ))}
      </ul>
    </section>
  );
}
