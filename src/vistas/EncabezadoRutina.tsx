import { useState } from "react";
import { DIAS_SEMANA, type DiaSemana, type Rutina, type RutinaResumen } from "../modelos/rutina";
import BotonIcono from "./BotonIcono";
import FormularioNombre from "./FormularioNombre";

interface Props {
  rutina: Rutina;
  rutinas: RutinaResumen[];
  // Devuelven true si se guardó.
  alRenombrar: (nombre: string) => Promise<boolean>;
  alMarcarFavorita: () => void;
  alEliminar: () => Promise<boolean>;
  alAgregarDia: (dia: DiaSemana) => void;
  alRegistrar: () => void;
}

export default function EncabezadoRutina({
  rutina,
  rutinas,
  alRenombrar,
  alMarcarFavorita,
  alEliminar,
  alAgregarDia,
  alRegistrar,
}: Props) {
  const [modo, setModo] = useState<"ver" | "renombrar" | "eliminar">("ver");
  const volver = () => setModo("ver");

  const diasLibres = DIAS_SEMANA.filter((dia) => !rutina.dias.some((d) => d.diaSemana === dia));
  const favorita = rutinas.find((r) => r.favorita);

  return (
    <>
      <div className="encabezado">
        {modo === "renombrar" && (
          <FormularioNombre
            inicial={rutina.nombre}
            textoBoton="Guardar"
            alGuardar={alRenombrar}
            alCancelar={volver}
          />
        )}
        {modo === "eliminar" && (
          <div className="fila">
            <span>¿Eliminar {rutina.nombre}? Tus sesiones se conservan.</span>
            <button
              type="button"
              className="peligro"
              onClick={async () => {
                await alEliminar();
                volver();
              }}
            >
              Sí, eliminar
            </button>
            <button type="button" onClick={volver}>
              No
            </button>
          </div>
        )}
        {modo === "ver" && (
          <div className="fila">
            <h2>{rutina.nombre}</h2>
            {rutinas.length > 1 && (
              <BotonIcono
                icono="favorita"
                descripcion={rutina.favorita ? "Es tu rutina favorita" : "Marcar como favorita"}
                marcado={rutina.favorita}
                alPulsar={alMarcarFavorita}
              />
            )}
            <BotonIcono
              icono="editar"
              descripcion="Cambiar nombre de la rutina"
              alPulsar={() => setModo("renombrar")}
            />
            <BotonIcono icono="borrar" descripcion="Eliminar rutina" alPulsar={() => setModo("eliminar")} />
          </div>
        )}
        <div className="fila">
          {diasLibres.length > 0 && (
            <select
              aria-label="Agregar día"
              value=""
              onChange={(e) => alAgregarDia(e.target.value as DiaSemana)}
            >
              <option value="">+ Agregar día</option>
              {diasLibres.map((dia) => (
                <option key={dia}>{dia}</option>
              ))}
            </select>
          )}
          {rutina.favorita && rutina.dias.length > 0 && (
            <button type="button" className="principal" onClick={alRegistrar}>
              Registrar sesión
            </button>
          )}
        </div>
      </div>
      {!rutina.favorita && favorita && (
        <p className="secundario">
          Al registrar una sesión se usa tu rutina favorita, {favorita.nombre}. Con la estrella pasás a usar esta.
        </p>
      )}
    </>
  );
}
