import { useState } from "react";
import "./estilos.css";
import ListaEjercicios from "./vistas/ListaEjercicios";
import Navegacion from "./vistas/Navegacion";
import SelectorTema from "./vistas/SelectorTema";
import VistaEstadisticas from "./vistas/VistaEstadisticas";
import VistaRutina from "./vistas/VistaRutina";
import VistaSesiones from "./vistas/VistaSesiones";

const PANTALLAS = [
  { id: "rutina", titulo: "Rutina" },
  { id: "sesiones", titulo: "Sesiones" },
  { id: "ejercicios", titulo: "Ejercicios" },
  { id: "estadisticas", titulo: "Estadísticas" },
] as const;

type Pantalla = (typeof PANTALLAS)[number]["id"];

const indiceDe = (pantalla: Pantalla) => PANTALLAS.findIndex((p) => p.id === pantalla);

export default function App() {
  const [pantalla, setPantalla] = useState<Pantalla>("rutina");
  // La página entra desde el lado hacia el que se navega.
  const [entrada, setEntrada] = useState("");

  const ir = (destino: Pantalla) => {
    if (destino === pantalla) return;
    setEntrada(indiceDe(destino) > indiceDe(pantalla) ? "desde-derecha" : "desde-izquierda");
    setPantalla(destino);
  };

  return (
    <main>
      <header className="cabecera">
        <h1>Gym Progress</h1>
        <SelectorTema />
      </header>
      <Navegacion pantallas={PANTALLAS} actual={pantalla} alElegir={ir} />
      <div key={pantalla} className={`pagina ${entrada}`}>
        {pantalla === "rutina" && <VistaRutina alVerEstadisticas={() => ir("estadisticas")} />}
        {pantalla === "sesiones" && <VistaSesiones />}
        {pantalla === "ejercicios" && <ListaEjercicios />}
        {pantalla === "estadisticas" && <VistaEstadisticas />}
      </div>
    </main>
  );
}
