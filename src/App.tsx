import { useState } from "react";
import "./estilos.css";
import { NavegacionContexto, type Ir, type Pantalla } from "./hooks/usarNavegacion";
import { usarTutorial } from "./hooks/usarTutorial";
import BotonIcono from "./vistas/BotonIcono";
import ListaEjercicios from "./vistas/ListaEjercicios";
import Navegacion from "./vistas/Navegacion";
import SelectorTema from "./vistas/SelectorTema";
import Tutorial from "./vistas/Tutorial";
import VistaEstadisticas from "./vistas/VistaEstadisticas";
import VistaPerfil from "./vistas/VistaPerfil";
import VistaRutina from "./vistas/VistaRutina";
import VistaSesiones from "./vistas/VistaSesiones";

const PANTALLAS: { id: Pantalla; titulo: string }[] = [
  { id: "rutina", titulo: "Rutina" },
  { id: "sesiones", titulo: "Sesiones" },
  { id: "ejercicios", titulo: "Ejercicios" },
  { id: "estadisticas", titulo: "Estadísticas" },
  { id: "perfil", titulo: "Perfil" },
];

const indiceDe = (pantalla: Pantalla) => PANTALLAS.findIndex((p) => p.id === pantalla);

export default function App() {
  const [pantalla, setPantalla] = useState<Pantalla>("rutina");
  const [registrar, setRegistrar] = useState(false);
  // La página entra desde el lado hacia el que se navega.
  const [entrada, setEntrada] = useState("");

  const ir: Ir = (destino, accion) => {
    if (destino === pantalla) return;
    setEntrada(indiceDe(destino) > indiceDe(pantalla) ? "desde-derecha" : "desde-izquierda");
    setRegistrar(accion === "registrar");
    setPantalla(destino);
  };
  const tutorial = usarTutorial(ir);

  return (
    <NavegacionContexto.Provider value={ir}>
      <main>
        <header className="cabecera">
          <h1>Gym Progress</h1>
          <div className="fila" data-tutorial="apariencia">
            <SelectorTema />
            <BotonIcono icono="ayuda" descripcion="Ver el tutorial" alPulsar={() => tutorial.mostrar(0)} />
          </div>
        </header>
        <Navegacion pantallas={PANTALLAS} actual={pantalla} alElegir={ir} />
        <div key={pantalla} className={`pagina ${entrada}`}>
          {pantalla === "rutina" && <VistaRutina />}
          {pantalla === "sesiones" && <VistaSesiones registrarAlAbrir={registrar} />}
          {pantalla === "ejercicios" && <ListaEjercicios />}
          {pantalla === "estadisticas" && <VistaEstadisticas />}
          {pantalla === "perfil" && <VistaPerfil />}
        </div>
        {tutorial.indice !== null && (
          <Tutorial indice={tutorial.indice} alMostrar={tutorial.mostrar} alCerrar={tutorial.cerrar} />
        )}
      </main>
    </NavegacionContexto.Provider>
  );
}
