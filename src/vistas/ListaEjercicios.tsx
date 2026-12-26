import { useRef, useState, type FormEvent } from "react";
import { usarEjercicios } from "../hooks/usarEjercicios";
import type { FilaPorcentaje, NombreEjercicio } from "../modelos/ejercicio";
import EditorPorcentajes from "./EditorPorcentajes";
import FichaEjercicio from "./FichaEjercicio";

const NOMBRE_NUEVO = "nuevo";

export default function ListaEjercicios() {
  const vm = usarEjercicios();
  const { ejercicios, nombres, equipamientos, grupos, error } = vm;
  const [seleccion, setSeleccion] = useState("");
  const [nombreNuevo, setNombreNuevo] = useState("");
  const [equipamientoId, setEquipamientoId] = useState("");
  const [parecidos, setParecidos] = useState<NombreEjercicio[]>([]);
  const [porcentajes, setPorcentajes] = useState<FilaPorcentaje[]>([]);
  // Si se cambia de nombre rápido, solo vale la plantilla del último elegido.
  const ultimaSeleccion = useRef("");

  const elegirNombre = async (valor: string) => {
    ultimaSeleccion.current = valor;
    setSeleccion(valor);
    setPorcentajes([]);
    if (valor === "" || valor === NOMBRE_NUEVO) return;
    const plantilla = await vm.buscarPlantilla(Number(valor));
    if (ultimaSeleccion.current === valor) setPorcentajes(plantilla);
  };

  const cambiarNombreNuevo = async (texto: string) => {
    setNombreNuevo(texto);
    setParecidos(await vm.buscarParecidos(texto));
  };

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault();
    const ok = await vm.agregar({
      nombreExistenteId: seleccion === NOMBRE_NUEVO ? null : Number(seleccion),
      nombreNuevo,
      equipamientoId: Number(equipamientoId),
      porcentajes,
    });
    if (ok) {
      elegirNombre("");
      setNombreNuevo("");
      setEquipamientoId("");
      setParecidos([]);
    }
  };

  const nombrePadre = (padreId: number | null) =>
    equipamientos.find((eq) => eq.id === padreId)?.nombre;

  return (
    <section>
      <form className="tarjeta alta" onSubmit={enviar}>
        <div className="fila">
          <select
            aria-label="Nombre"
            value={seleccion}
            onChange={(e) => elegirNombre(e.target.value)}
            required
          >
            <option value="">Elegí un nombre</option>
            {nombres.map((n) => (
              <option key={n.id} value={n.id}>
                {n.nombre}
                {n.origen === "usuario" ? " (propio)" : ""}
              </option>
            ))}
            <option value={NOMBRE_NUEVO}>+ Crear nombre nuevo</option>
          </select>

          {seleccion === NOMBRE_NUEVO && (
            <input
              value={nombreNuevo}
              onChange={(e) => cambiarNombreNuevo(e.target.value)}
              placeholder="Nombre del ejercicio"
            />
          )}

          <select
            aria-label="Equipamiento"
            value={equipamientoId}
            onChange={(e) => setEquipamientoId(e.target.value)}
          >
            <option value="">Equipamiento</option>
            {equipamientos.map((eq) => (
              <option key={eq.id} value={eq.id}>
                {eq.padreId ? `${eq.nombre} (de ${nombrePadre(eq.padreId)})` : eq.nombre}
              </option>
            ))}
          </select>
        </div>

        {seleccion === NOMBRE_NUEVO && parecidos.length > 0 && (
          <div role="status">¿Quisiste decir? {parecidos.map((p) => p.nombre).join(", ")}</div>
        )}

        {seleccion !== "" && (
          <div>
            <div className="secundario">Cuánto trabaja cada músculo</div>
            <EditorPorcentajes grupos={grupos} filas={porcentajes} alCambiar={setPorcentajes} />
          </div>
        )}

        <div>
          <button type="submit" className="principal">
            Agregar ejercicio
          </button>
        </div>
      </form>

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
