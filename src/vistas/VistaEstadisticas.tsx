import { DIAS_ENTRENADOS, usarEstadisticas } from "../hooks/usarEstadisticas";
import { usarNavegacion } from "../hooks/usarNavegacion";
import { repartir } from "../modelos/reparto";
import GraficoPastel from "./GraficoPastel";
import SeriesPorMusculo from "./SeriesPorMusculo";
import TarjetaMarca from "./TarjetaMarca";

export default function VistaEstadisticas() {
  const { datos, error } = usarEstadisticas();
  const ir = usarNavegacion();

  if (error) return <p role="alert">{error}</p>;
  if (!datos) return <p>Cargando…</p>;

  const { entrenado, marcas, perfil } = datos;
  const porciones = repartir(entrenado);
  const periodo = `En los últimos ${DIAS_ENTRENADOS} días`;

  return (
    <div className="secciones">
      <section>
        <h2>Tus objetivos</h2>
        {marcas.length > 0 ? (
          <div className="grilla">
            {marcas.map((marca) => (
              <TarjetaMarca key={marca.ejercicioId} marca={marca} pesoPropioKg={perfil?.pesoKg ?? null} />
            ))}
          </div>
        ) : (
          <div className="atajo">
            <span className="secundario">Elegí cuánto querés levantar y acá ves cuánto te falta.</span>
            <button type="button" onClick={() => ir("perfil")}>
              {perfil ? "Agregar un objetivo" : "Completar mi perfil"}
            </button>
          </div>
        )}
      </section>

      <section>
        <h2>Músculos que más entrenaste</h2>
        {porciones.length > 0 ? (
          <>
            <p className="secundario">
              {periodo}. Cada serie se reparte según cuánto trabaja cada músculo en el ejercicio.
            </p>
            <article className="tarjeta musculo">
              <GraficoPastel porciones={porciones} />
            </article>
          </>
        ) : (
          <div className="atajo">
            <span className="secundario">{periodo} no registraste sesiones.</span>
            <button type="button" onClick={() => ir("sesiones", "registrar")}>
              Registrar sesión
            </button>
          </div>
        )}
      </section>

      <SeriesPorMusculo musculos={entrenado} periodo={periodo} />
    </div>
  );
}
