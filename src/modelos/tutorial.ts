import type { Pantalla } from "../hooks/usarNavegacion";
import type { NombreIcono } from "../vistas/Icono";

export interface Paso {
  titulo: string;
  texto: string;
  // La página que se ve detrás del cartel.
  pantalla?: Pantalla;
  // El elemento que se señala: el que tiene este valor en data-tutorial. Sin objetivo, el cartel va al centro.
  objetivo?: string;
  iconos?: { icono: NombreIcono; texto: string }[];
}

export const PASOS: Paso[] = [
  {
    titulo: "¡Hola! Esto es Gym Progress",
    texto: "Te muestro para qué sirve cada parte. Es menos de un minuto.",
  },
  {
    titulo: "Rutina",
    texto: "Tu plan: qué ejercicios hacés cada día. Podés tener varias rutinas y marcar una como favorita.",
    pantalla: "rutina",
    objetivo: "rutina",
  },
  {
    titulo: "Sesiones",
    texto: "Lo que hiciste de verdad: elegís el día y anotás el peso y las repeticiones de cada serie.",
    pantalla: "sesiones",
    objetivo: "sesiones",
  },
  {
    titulo: "Ejercicios",
    texto: "Tu lista de ejercicios. Tocá uno y se pintan en el cuerpo los músculos que trabaja.",
    pantalla: "ejercicios",
    objetivo: "ejercicios",
  },
  {
    titulo: "Cargar un ejercicio",
    texto: "Elegís el nombre y el equipamiento, y los músculos ya vienen sugeridos. En cada ejercicio cargado vas a ver:",
    pantalla: "ejercicios",
    objetivo: "cargar-ejercicio",
    iconos: [
      { icono: "historial", texto: "Cómo venís progresando" },
      { icono: "editar", texto: "Cambiar los músculos" },
      { icono: "borrar", texto: "Eliminarlo" },
    ],
  },
  {
    titulo: "Estadísticas",
    texto: "Cuánto te falta para tus objetivos y qué músculos entrenaste más en los últimos 30 días.",
    pantalla: "estadisticas",
    objetivo: "estadisticas",
  },
  {
    titulo: "Apariencia",
    texto: "Acá cambiás los colores de la app. Con el signo de pregunta volvés a ver este tutorial.",
    objetivo: "apariencia",
  },
  {
    titulo: "Empezá por tu perfil",
    texto: "Contanos de vos, elegí tu ejercicio favorito y poné tus objetivos. Después, armá tu rutina.",
    pantalla: "perfil",
    objetivo: "perfil",
  },
];
