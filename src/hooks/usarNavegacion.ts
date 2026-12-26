import { createContext, useContext } from "react";

export type Pantalla = "rutina" | "sesiones" | "ejercicios" | "estadisticas" | "perfil";

// Con "registrar", Sesiones se abre con el formulario listo para cargar.
export type Ir = (destino: Pantalla, accion?: "registrar") => void;

// Un contexto evita pasar la función por todos los componentes que tienen un atajo.
export const NavegacionContexto = createContext<Ir>(() => {});

export const usarNavegacion = () => useContext(NavegacionContexto);
