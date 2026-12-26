import { useState, type FormEvent } from "react";
import type { EjercicioResumen } from "../modelos/ejercicio";
import type { ObjetivosTexto } from "../modelos/rutina";

interface Props {
  // Si viene, primero se elige el ejercicio (alta). Si no, solo se editan los objetivos.
  opciones?: EjercicioResumen[];
  inicial?: ObjetivosTexto;
  alGuardar: (objetivos: ObjetivosTexto, ejercicioId: number) => Promise<boolean>;
  alCancelar: () => void;
}

const VACIO: ObjetivosTexto = { series: "", repeticiones: "", peso: "" };

export default function FormularioObjetivos({ opciones, inicial = VACIO, alGuardar, alCancelar }: Props) {
  const [ejercicioId, setEjercicioId] = useState("");
  const [objetivos, setObjetivos] = useState(inicial);

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault();
    if (await alGuardar(objetivos, Number(ejercicioId))) alCancelar();
  };

  const campo = (clave: keyof ObjetivosTexto, etiqueta: string) => (
    <label>
      {etiqueta}
      <input
        inputMode={clave === "peso" ? "decimal" : "numeric"}
        placeholder={clave === "peso" ? "opcional" : undefined}
        value={objetivos[clave]}
        onChange={(e) => setObjetivos({ ...objetivos, [clave]: e.target.value })}
      />
    </label>
  );

  return (
    <form className="objetivos" onSubmit={enviar}>
      {opciones && (
        <select
          aria-label="Ejercicio"
          value={ejercicioId}
          onChange={(e) => setEjercicioId(e.target.value)}
          required
        >
          <option value="">Elegí un ejercicio</option>
          {opciones.map((ej) => (
            <option key={ej.id} value={ej.id}>
              {ej.nombre} · {ej.equipamiento}
            </option>
          ))}
        </select>
      )}
      <div className="campos">
        {campo("series", "Series")}
        {campo("repeticiones", "Reps")}
        {campo("peso", "Peso (kg)")}
      </div>
      <div className="fila">
        <button type="submit" className="principal">
          Guardar
        </button>
        <button type="button" onClick={alCancelar}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
