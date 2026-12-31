import { useState } from "react";
import { aFilas, usarEjercicios } from "../hooks/usarEjercicios";
import type { FilaPorcentaje } from "../modelos/ejercicio";
import CuerpoMusculos from "./CuerpoMusculos";
import FichaEjercicio from "./FichaEjercicio";
import FormularioEjercicio from "./FormularioEjercicio";

const ALTA = "alta";

export default function ListaEjercicios() {
  const vm = usarEjercicios();
  const { ejercicios, grupos, sexo, error } = vm;
  // De quién son los músculos que se pintan: un ejercicio de la lista o el que se está cargando.
  const [elegido, setElegido] = useState<number | typeof ALTA | null>(null);
  const [filasAlta, setFilasAlta] = useState<FilaPorcentaje[]>([]);
  // Lo que se está editando en cada ficha, sin guardar.
  const [borradores, setBorradores] = useState<Record<number, FilaPorcentaje[] | null>>({});

  const ejercicio = ejercicios.find((ej) => ej.id === elegido);
  const filas = ejercicio
    ? (borradores[ejercicio.id] ?? aFilas(ejercicio.porcentajes))
    : elegido === ALTA
      ? filasAlta
      : [];

  return (
    <section className="con-panel ejercicios">
      <div className="corre">
        <FormularioEjercicio
          vm={vm}
          porcentajes={filasAlta}
          alCambiarPorcentajes={(nuevas) => {
            setFilasAlta(nuevas);
            setElegido(ALTA);
          }}
          alCrear={setElegido}
        />

        {error && <p role="alert">{error}</p>}

        <ul className="lista">
          {ejercicios.map((ej) => (
            <FichaEjercicio
              key={ej.id}
              ejercicio={ej}
              grupos={grupos}
              elegido={ej.id === elegido}
              alElegir={() => setElegido(ej.id)}
              filas={borradores[ej.id] ?? null}
              alCambiarFilas={(nuevas) => {
                setBorradores((previos) => ({ ...previos, [ej.id]: nuevas }));
                setElegido(ej.id);
              }}
              alGuardar={(nuevas) => vm.editarPorcentajes(ej.id, nuevas)}
              alEliminar={() => vm.eliminar(ej.id)}
            />
          ))}
        </ul>
      </div>

      <aside className="tarjeta panel-cuerpo">
        <div className="titulo-cuerpo">
          {ejercicio ? (
            <>
              <strong>{ejercicio.nombre}</strong>
              <span className="secundario"> · {ejercicio.equipamiento}</span>
            </>
          ) : filas.length > 0 ? (
            <strong>Ejercicio nuevo</strong>
          ) : (
            <span className="secundario">Elegí un ejercicio para ver qué músculos trabaja.</span>
          )}
        </div>
        <CuerpoMusculos sexo={sexo} grupos={grupos} filas={filas} />
      </aside>
    </section>
  );
}
