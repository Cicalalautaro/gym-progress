// Trazos sobre una grilla de 24 × 24. Toman el color y el tamaño del texto que los rodea.
const TRAZOS = {
  subir: "M12 19V5M6 11l6-6 6 6",
  bajar: "M12 5v14M6 13l6 6 6-6",
  anterior: "M19 12H5M11 6l-6 6 6 6",
  siguiente: "M5 12h14M13 6l6 6-6 6",
  editar: "M4 20h4L19 9l-4-4L4 16v4M13 7l4 4",
  borrar: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5",
  agregar: "M12 5v14M5 12h14",
};

export type NombreIcono = keyof typeof TRAZOS;

export default function Icono({ nombre }: { nombre: NombreIcono }) {
  return (
    <svg className="dibujo" viewBox="0 0 24 24" aria-hidden="true">
      <path d={TRAZOS[nombre]} />
    </svg>
  );
}
