import type { CSSProperties } from "react";

interface Props<Id extends string> {
  pantallas: readonly { id: Id; titulo: string }[];
  actual: Id;
  alElegir: (id: Id) => void;
}

export default function Navegacion<Id extends string>({ pantallas, actual, alElegir }: Props<Id>) {
  // El CSS usa estos valores para deslizar el marcador hasta la pestaña actual.
  const posicion = {
    "--cantidad": pantallas.length,
    "--indice": pantallas.findIndex((p) => p.id === actual),
  } as CSSProperties;

  return (
    <nav className="navegacion" style={posicion}>
      <span className="marcador" aria-hidden="true" />
      {pantallas.map(({ id, titulo }) => (
        <button
          key={id}
          type="button"
          data-tutorial={id}
          aria-current={actual === id ? "page" : undefined}
          onClick={() => alElegir(id)}
        >
          {titulo}
        </button>
      ))}
    </nav>
  );
}
