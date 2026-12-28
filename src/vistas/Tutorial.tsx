import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PASOS } from "../modelos/tutorial";
import Icono from "./Icono";

interface Props {
  indice: number;
  alMostrar: (indice: number) => void;
  alCerrar: () => void;
}

const ANCHO = 340;
const MARGEN = 16;

export default function Tutorial({ indice, alMostrar, alCerrar }: Props) {
  const { titulo, texto, objetivo, iconos } = PASOS[indice];
  const esUltimo = indice === PASOS.length - 1;
  const ref = useRef<HTMLDialogElement>(null);
  const avanzar = useRef<HTMLButtonElement>(null);
  const cartel = useRef<HTMLDivElement>(null);
  const [caja, setCaja] = useState<DOMRect | null>(null);
  const [alto, setAlto] = useState(0);

  // Un diálogo modal deja el resto de la app sin responder y mantiene el teclado en el cartel.
  useEffect(() => {
    const dialogo = ref.current;
    dialogo?.showModal();
    // Si no, el diálogo enfoca el primer botón, que es Saltar.
    avanzar.current?.focus();
    return () => dialogo?.close();
  }, []);

  useLayoutEffect(() => {
    const medir = () => {
      const elemento = objetivo && document.querySelector(`[data-tutorial="${objetivo}"]`);
      setCaja(elemento ? elemento.getBoundingClientRect() : null);
      setAlto(cartel.current?.offsetHeight ?? 0);
    };
    window.scrollTo(0, 0);
    medir();
    // Las páginas entran deslizándose: la posición definitiva se conoce cuando terminan.
    document.addEventListener("animationend", medir);
    window.addEventListener("resize", medir);
    window.addEventListener("scroll", medir);
    return () => {
      document.removeEventListener("animationend", medir);
      window.removeEventListener("resize", medir);
      window.removeEventListener("scroll", medir);
    };
  }, [indice, objetivo]);

  // Debajo de lo que señala, sin salirse de la ventana.
  const posicion = caja && {
    top: Math.min(caja.bottom + MARGEN, window.innerHeight - alto - MARGEN),
    left: Math.max(MARGEN, Math.min(caja.left, window.innerWidth - ANCHO - MARGEN)),
  };

  return (
    <dialog
      ref={ref}
      className="tutorial"
      aria-label="Tutorial"
      onCancel={(e) => {
        e.preventDefault();
        alCerrar();
      }}
    >
      {caja && (
        <div
          className="foco"
          style={{ top: caja.top - 4, left: caja.left - 4, width: caja.width + 8, height: caja.height + 8 }}
        />
      )}
      <div ref={cartel} className={posicion ? "cartel" : "cartel centrado"} style={{ width: ANCHO, ...posicion }}>
        <div aria-live="polite">
          <div className="secundario paso">
            {indice + 1} de {PASOS.length}
          </div>
          <h3>{titulo}</h3>
          <p>{texto}</p>
          {iconos && (
            <ul>
              {iconos.map(({ icono, texto: significado }) => (
                <li key={icono} className="fila">
                  <Icono nombre={icono} /> {significado}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="fila">
          {!esUltimo && (
            <button type="button" className="discreto suelto" onClick={alCerrar}>
              Saltar
            </button>
          )}
          {indice > 0 && (
            <button type="button" className="a-la-derecha" onClick={() => alMostrar(indice - 1)}>
              Atrás
            </button>
          )}
          <button
            ref={avanzar}
            type="button"
            className={indice > 0 ? "principal" : "principal a-la-derecha"}
            onClick={() => (esUltimo ? alCerrar() : alMostrar(indice + 1))}
          >
            {indice === 0 ? "Empezar" : esUltimo ? "Listo" : "Siguiente"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
