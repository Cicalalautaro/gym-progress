import { useEffect, useRef, type ReactNode } from "react";
import BotonIcono from "./BotonIcono";

interface Props {
  titulo: ReactNode;
  alCerrar: () => void;
  children: ReactNode;
}

// Se cierra con la cruz, con Escape o haciendo clic afuera.
export default function Dialogo({ titulo, alCerrar, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current;
    dialogo?.showModal();
    return () => dialogo?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        alCerrar();
      }}
      onMouseDown={(e) => {
        const caja = e.currentTarget.getBoundingClientRect();
        const afuera =
          e.clientX < caja.left || e.clientX > caja.right || e.clientY < caja.top || e.clientY > caja.bottom;
        if (e.target === e.currentTarget && afuera) alCerrar();
      }}
    >
      <div className="fila entre">
        <h2>{titulo}</h2>
        <BotonIcono icono="cerrar" descripcion="Cerrar" alPulsar={alCerrar} />
      </div>
      {children}
    </dialog>
  );
}
