import type { FilaPorcentaje, GrupoMuscular } from "../modelos/ejercicio";
import BotonIcono from "./BotonIcono";
import Icono from "./Icono";

interface Props {
  grupos: GrupoMuscular[];
  filas: FilaPorcentaje[];
  alCambiar: (filas: FilaPorcentaje[]) => void;
}

export default function EditorPorcentajes({ grupos, filas, alCambiar }: Props) {
  const hijosDe = (id: number) => grupos.filter((g) => g.padreId === id);
  const raices = grupos.filter((g) => g.padreId === null);
  const total = filas.reduce((suma, f) => suma + (Number(f.porcentaje) || 0), 0);

  const cambiar = (indice: number, cambio: Partial<FilaPorcentaje>) =>
    alCambiar(filas.map((fila, i) => (i === indice ? { ...fila, ...cambio } : fila)));

  // Solo se ofrecen hojas, y no las que ya están en otra fila.
  const opcion = (grupo: GrupoMuscular, actual: string) => {
    const id = String(grupo.id);
    if (id !== actual && filas.some((f) => f.grupoMuscularId === id)) return null;
    return (
      <option key={id} value={id}>
        {grupo.nombre}
      </option>
    );
  };

  return (
    <div className="porcentajes">
      {filas.map((fila, i) => (
        <div key={i} className="fila">
          <select
            aria-label="Músculo"
            value={fila.grupoMuscularId}
            onChange={(e) => cambiar(i, { grupoMuscularId: e.target.value })}
          >
            <option value="">Elegí un músculo</option>
            {raices.map((raiz) => {
              const hijos = hijosDe(raiz.id);
              if (hijos.length === 0) return opcion(raiz, fila.grupoMuscularId);
              return (
                <optgroup key={raiz.id} label={raiz.nombre}>
                  {hijos.map((hijo) => opcion(hijo, fila.grupoMuscularId))}
                </optgroup>
              );
            })}
          </select>
          <input
            aria-label="Porcentaje"
            inputMode="numeric"
            value={fila.porcentaje}
            onChange={(e) => cambiar(i, { porcentaje: e.target.value })}
          />
          %
          <BotonIcono
            icono="borrar"
            descripcion="Quitar músculo"
            alPulsar={() => alCambiar(filas.filter((_, j) => j !== i))}
          />
        </div>
      ))}
      <div className="fila">
        <button
          type="button"
          onClick={() => alCambiar([...filas, { grupoMuscularId: "", porcentaje: "" }])}
        >
          <Icono nombre="agregar" /> Agregar músculo
        </button>
        <span className={total === 100 ? "completo" : "incompleto"}>Total: {total} de 100 %</span>
      </div>
    </div>
  );
}
