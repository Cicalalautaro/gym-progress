import { usarPerfil } from "../hooks/usarPerfil";
import { edadDe } from "../modelos/fecha";
import { PERFIL_VACIO, perfilATexto } from "../modelos/perfil";
import FormularioPerfil from "./FormularioPerfil";

export default function VistaPerfil() {
  const { perfil, ejercicios, cargando, error, guardar } = usarPerfil();

  if (cargando) return <p>Cargando…</p>;
  if (error) return <p role="alert">{error}</p>;

  return (
    <section>
      <h2>{perfil ? `${perfil.nombre}, ${edadDe(perfil.fechaNacimiento)} años` : "Contanos de vos"}</h2>
      <p className="secundario">Queda guardado solo en esta compu.</p>
      <FormularioPerfil
        inicial={perfil ? perfilATexto(perfil) : PERFIL_VACIO}
        ejercicios={ejercicios}
        alGuardar={guardar}
      />
    </section>
  );
}
