// Trazos sobre una grilla de 24 × 24. Toman el color y el tamaño del texto que los rodea.
const TRAZOS = {
  subir: "M12 19V5M6 11l6-6 6 6",
  bajar: "M12 5v14M6 13l6 6 6-6",
  anterior: "M19 12H5M11 6l-6 6 6 6",
  siguiente: "M5 12h14M13 6l6 6-6 6",
  editar: "M4 20h4L19 9l-4-4L4 16v4M13 7l4 4",
  borrar: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5",
  agregar: "M12 5v14M5 12h14",
  historial: "M4 4v16h16M8 15l4-5 3 3 5-7",
  favorita: "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z",
  pesa: "M8 12h8M8 7v10M16 7v10M4.5 9.5v5M19.5 9.5v5",
  ayuda: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8M12 16.6v.1",
  cerrar: "M6 6l12 12M18 6L6 18",
};

export type NombreIcono = keyof typeof TRAZOS;

export default function Icono({ nombre }: { nombre: NombreIcono }) {
  return (
    <svg className="dibujo" viewBox="0 0 24 24" aria-hidden="true">
      <path d={TRAZOS[nombre]} />
    </svg>
  );
}
