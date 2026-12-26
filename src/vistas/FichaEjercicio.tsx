import { useState } from "react";
import { aFilas } from "../hooks/usarEjercicios";
import type { EjercicioResumen, FilaPorcentaje, GrupoMuscular } from "../modelos/ejercicio";
import BotonHistorial from "./BotonHistorial";
import BotonIcono from "./BotonIcono";
import EditorPorcentajes from "./EditorPorcentajes";

interface Props {
  ejercicio: EjercicioResumen;
  grupos: GrupoMuscular[];
  // Devuelven el mensaje de error, o null si salió bien.
  alGuardar: (filas: FilaPorcentaje[]) => Promise<string | null>;
  alEliminar: () => Promise<string | null>;
}

export default function FichaEjercicio({ ejercicio, grupos, alGuardar, alEliminar }: Props) {
  // null = no se está editando.
  const [filas, setFilas] = useState<FilaPorcentaje[] | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nombreGrupo = (id: number) => grupos.find((g) => g.id === id)?.nombre;

  const cerrar = () => {
    setFilas(null);
    setConfirmando(false);
    setError(null);
  };

  const guardar = async () => {
    if (!filas) return;
    const mensaje = await alGuardar(filas);
    if (mensaje) setError(mensaje);
    else cerrar();
  };

  // Si sale bien, la ficha desaparece de la lista.
  const eliminar = async () => {
    const mensaje = await alEliminar();
    if (mensaje) {
      setConfirmando(false);
      setError(mensaje);
    }
  };

  return (
    <li className="tarjeta">
      <div className="fila entre">
        <span>
          <strong>{ejercicio.nombre}</strong>
          <span className="secundario"> · {ejercicio.equipamiento}</span>
        </span>
        {confirmando ? (
          <span className="fila">
            <button type="button" className="peligro" onClick={eliminar}>
              Sí, eliminar
            </button>
            <button type="button" onClick={cerrar}>
              No
            </button>
          </span>
        ) : (
          !filas && (
            <span className="fila">
              <BotonHistorial
                ejercicioId={ejercicio.id}
                nombre={ejercicio.nombre}
                equipamiento={ejercicio.equipamiento}
              />
              <BotonIcono
                icono="editar"
                descripcion={`Editar músculos de ${ejercicio.nombre}`}
                alPulsar={() => {
                  setError(null);
                  setFilas(aFilas(ejercicio.porcentajes));
                }}
              />
              <BotonIcono
                icono="borrar"
                descripcion={`Eliminar ${ejercicio.nombre}`}
                alPulsar={() => {
                  setError(null);
                  setConfirmando(true);
                }}
              />
            </span>
          )
        )}
      </div>
      {filas ? (
        <EditorPorcentajes grupos={grupos} filas={filas} alCambiar={setFilas} />
      ) : (
        <div className="secundario">
          {ejercicio.porcentajes
            .map((p) => `${nombreGrupo(p.grupoMuscularId)} ${p.porcentaje} %`)
            .join(" · ")}
        </div>
      )}
      {error && <div role="alert">{error}</div>}
      {filas && (
        <div className="fila acciones">
          <button type="button" className="principal" onClick={guardar}>
            Guardar
          </button>
          <button type="button" onClick={cerrar}>
            Cancelar
          </button>
          {ejercicio.predeterminados.length > 0 && (
            <button
              type="button"
              className="discreto a-la-derecha"
              disabled={JSON.stringify(filas) === JSON.stringify(aFilas(ejercicio.predeterminados))}
              onClick={() => setFilas(aFilas(ejercicio.predeterminados))}
            >
              Volver a los valores originales
            </button>
          )}
        </div>
      )}
    </li>
  );
}
