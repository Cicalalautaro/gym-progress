import { useLayoutEffect, useState } from "react";
import { TEMA_INICIAL, TEMAS, type Tema } from "../modelos/tema";

const CLAVE = "tema";

// Es una preferencia de pantalla, no un dato de entrenamiento: se guarda en la ventana y no en la base.
function temaGuardado(): Tema {
  const guardado = localStorage.getItem(CLAVE);
  return TEMAS.find((tema) => tema.id === guardado)?.id ?? TEMA_INICIAL;
}

export function usarTema() {
  const [tema, setTema] = useState(temaGuardado);

  // useLayoutEffect aplica el color antes de dibujar, para que no se vea un destello al abrir.
  useLayoutEffect(() => {
    document.documentElement.dataset.tema = tema;
    localStorage.setItem(CLAVE, tema);
  }, [tema]);

  return { tema, setTema };
}
