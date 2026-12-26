import Icono, { type NombreIcono } from "./Icono";

interface Props {
  icono: NombreIcono;
  // Se ve al pasar el mouse y lo leen los lectores de pantalla.
  descripcion: string;
  deshabilitado?: boolean;
  alPulsar: () => void;
}

export default function BotonIcono({ icono, descripcion, deshabilitado, alPulsar }: Props) {
  return (
    <button
      type="button"
      className={icono === "borrar" ? "icono borrar" : "icono"}
      aria-label={descripcion}
      title={descripcion}
      disabled={deshabilitado}
      onClick={alPulsar}
    >
      <Icono nombre={icono} />
    </button>
  );
}
