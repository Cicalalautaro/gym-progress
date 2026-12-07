import { useState, type FormEvent } from "react";
import { usarEjercicios } from "../hooks/usarEjercicios";

export default function ListaEjercicios() {
  const { ejercicios, equipamientos, error, agregar } = usarEjercicios();
  const [nombre, setNombre] = useState("");
  const [equipamientoId, setEquipamientoId] = useState("");

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault();
    const ok = await agregar({ nombre, equipamientoId: Number(equipamientoId) });
    if (ok) {
      setNombre("");
      setEquipamientoId("");
    }
  };

  return (
    <section>
      <form onSubmit={enviar}>
        <input
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Nombre del ejercicio"
        />
        <select value={equipamientoId} onChange={(e) => setEquipamientoId(e.target.value)}>
          <option value="">Equipamiento</option>
          {equipamientos.map((eq) => (
            <option key={eq.id} value={eq.id}>
              {eq.nombre}
            </option>
          ))}
        </select>
        <button type="submit">Agregar</button>
      </form>

      {error && <p role="alert">{error}</p>}

      <ul>
        {ejercicios.map((ej) => (
          <li key={ej.id}>
            {ej.nombre} <small>({ej.equipamiento})</small>
          </li>
        ))}
      </ul>
    </section>
  );
}
