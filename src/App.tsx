import ListaEjercicios from "./vistas/ListaEjercicios";

export default function App() {
  return (
    <main style={{ fontFamily: "system-ui", padding: 24 }}>
      <h1>Gym Progress</h1>
      <ListaEjercicios />
    </main>
  );
}
