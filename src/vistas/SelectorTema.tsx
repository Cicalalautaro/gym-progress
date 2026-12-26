import { usarTema } from "../hooks/usarTema";
import { TEMAS, type Tema } from "../modelos/tema";

export default function SelectorTema() {
  const { tema, setTema } = usarTema();

  return (
    <label className="fila secundario">
      Tema
      <select value={tema} onChange={(e) => setTema(e.target.value as Tema)}>
        {TEMAS.map(({ id, nombre }) => (
          <option key={id} value={id}>
            {nombre}
          </option>
        ))}
      </select>
    </label>
  );
}
