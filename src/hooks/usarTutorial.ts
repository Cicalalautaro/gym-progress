import { useState } from "react";
import { PASOS } from "../modelos/tutorial";
import type { Ir } from "./usarNavegacion";

const CLAVE = "tutorial";
const VISTO = "visto";

// Como el tema, es algo de esta ventana y no un dato de entrenamiento: no va a la base.
export function usarTutorial(ir: Ir) {
  // null = cerrado. La primera vez se abre solo.
  const [indice, setIndice] = useState<number | null>(() => (localStorage.getItem(CLAVE) === VISTO ? null : 0));

  const mostrar = (nuevo: number) => {
    setIndice(nuevo);
    const { pantalla } = PASOS[nuevo];
    if (pantalla) ir(pantalla);
  };

  const cerrar = () => {
    localStorage.setItem(CLAVE, VISTO);
    setIndice(null);
  };

  return { indice, mostrar, cerrar };
}
