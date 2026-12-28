import { useState, type FormEvent } from "react";
import type { EjercicioResumen } from "../modelos/ejercicio";
import { hoy } from "../modelos/fecha";
import type { MetaTexto, PerfilTexto } from "../modelos/perfil";
import BotonIcono from "./BotonIcono";
import Icono from "./Icono";

interface Props {
  inicial: PerfilTexto;
  ejercicios: EjercicioResumen[];
  // Devuelve el mensaje de error, o null si salió bien.
  alGuardar: (perfil: PerfilTexto) => Promise<string | null>;
}

export default function FormularioPerfil({ inicial, ejercicios, alGuardar }: Props) {
  const [datos, setDatos] = useState(inicial);
  const [error, setError] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);

  const cambiar = (cambio: Partial<PerfilTexto>) => {
    setDatos({ ...datos, ...cambio });
    setGuardado(false);
  };

  const cambiarMeta = (indice: number, cambio: Partial<MetaTexto>) =>
    cambiar({ metas: datos.metas.map((m, i) => (i === indice ? { ...m, ...cambio } : m)) });

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault();
    const mensaje = await alGuardar(datos);
    setError(mensaje);
    setGuardado(mensaje === null);
  };

  const opciones = (lista: EjercicioResumen[]) =>
    lista.map((ej) => (
      <option key={ej.id} value={ej.id}>
        {ej.nombre} · {ej.equipamiento}
      </option>
    ));

  // Un ejercicio tiene un solo objetivo.
  const libresPara = (actual: string) =>
    ejercicios.filter(
      (ej) => String(ej.id) === actual || !datos.metas.some((m) => m.ejercicioId === String(ej.id)),
    );

  return (
    <form className="tarjeta perfil" onSubmit={enviar}>
      <div className="datos">
        <label>
          Nombre
          <input value={datos.nombre} onChange={(e) => cambiar({ nombre: e.target.value })} />
        </label>
        <label>
          Fecha de nacimiento
          <input
            type="date"
            max={hoy()}
            value={datos.fechaNacimiento}
            onChange={(e) => cambiar({ fechaNacimiento: e.target.value })}
          />
        </label>
        <label>
          Sexo
          <select value={datos.sexo} onChange={(e) => cambiar({ sexo: e.target.value })}>
            <option value="">Elegí</option>
            <option value="mujer">Mujer</option>
            <option value="hombre">Hombre</option>
          </select>
        </label>
        <label>
          Peso (kg)
          <input
            inputMode="decimal"
            placeholder="opcional"
            value={datos.peso}
            onChange={(e) => cambiar({ peso: e.target.value })}
          />
        </label>
        <label>
          Altura (cm)
          <input
            inputMode="numeric"
            placeholder="opcional"
            value={datos.altura}
            onChange={(e) => cambiar({ altura: e.target.value })}
          />
        </label>
        <label>
          Ejercicio favorito
          <select
            value={datos.ejercicioFavoritoId}
            onChange={(e) => cambiar({ ejercicioFavoritoId: e.target.value })}
          >
            <option value="">Ninguno</option>
            {opciones(ejercicios)}
          </select>
        </label>
      </div>

      <div>
        <h3>Objetivos</h3>
        <p className="secundario">Por ejemplo, 4 × 10 con 80 kg. Si es con tu cuerpo, poné 0 kg. En Estadísticas ves cuánto te falta.</p>
        <div className="metas">
          {datos.metas.map((meta, i) => (
            <div key={i} className="fila">
              <select
                aria-label="Ejercicio del objetivo"
                value={meta.ejercicioId}
                onChange={(e) => cambiarMeta(i, { ejercicioId: e.target.value })}
              >
                <option value="">Elegí un ejercicio</option>
                {opciones(libresPara(meta.ejercicioId))}
              </select>
              <input
                aria-label="Series del objetivo"
                inputMode="numeric"
                placeholder="series"
                value={meta.series}
                onChange={(e) => cambiarMeta(i, { series: e.target.value })}
              />
              ×
              <input
                aria-label="Repeticiones del objetivo"
                inputMode="numeric"
                placeholder="reps"
                value={meta.repeticiones}
                onChange={(e) => cambiarMeta(i, { repeticiones: e.target.value })}
              />
              con
              <input
                aria-label="Peso del objetivo"
                inputMode="decimal"
                value={meta.peso}
                onChange={(e) => cambiarMeta(i, { peso: e.target.value })}
              />
              kg
              <BotonIcono
                icono="borrar"
                descripcion="Quitar objetivo"
                alPulsar={() => cambiar({ metas: datos.metas.filter((_, j) => j !== i) })}
              />
            </div>
          ))}
          {datos.metas.length < ejercicios.length && (
            <button
              type="button"
              onClick={() => cambiar({ metas: [...datos.metas, { ejercicioId: "", series: "", repeticiones: "", peso: "" }] })}
            >
              <Icono nombre="agregar" /> Agregar objetivo
            </button>
          )}
        </div>
      </div>

      {error && <div role="alert">{error}</div>}
      <div className="fila">
        <button type="submit" className="principal">
          Guardar
        </button>
        {guardado && (
          <span role="status" className="completo">
            Guardado
          </span>
        )}
      </div>
    </form>
  );
}
