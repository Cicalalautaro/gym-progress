import { useState, type FormEvent } from "react";

interface Props {
  inicial?: string;
  textoBoton: string;
  alGuardar: (nombre: string) => Promise<boolean>;
  alCancelar?: () => void;
}

export default function FormularioNombre({ inicial = "", textoBoton, alGuardar, alCancelar }: Props) {
  const [nombre, setNombre] = useState(inicial);

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault();
    if (await alGuardar(nombre)) alCancelar?.();
  };

  return (
    <form className="fila" onSubmit={enviar}>
      <input
        aria-label="Nombre de la rutina"
        placeholder="Nombre de la rutina"
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        autoFocus
      />
      <button type="submit" className="principal">
        {textoBoton}
      </button>
      {alCancelar && (
        <button type="button" onClick={alCancelar}>
          Cancelar
        </button>
      )}
    </form>
  );
}
