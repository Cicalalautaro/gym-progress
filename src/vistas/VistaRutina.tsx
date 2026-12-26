import { useState } from "react";
import { usarRutina } from "../hooks/usarRutina";
import { DIAS_SEMANA, type DiaSemana, type RutinaEjercicio } from "../modelos/rutina";
import BotonIcono from "./BotonIcono";
import CeldaEjercicio from "./CeldaEjercicio";
import FormularioNombre from "./FormularioNombre";
import FormularioObjetivos from "./FormularioObjetivos";
import Icono from "./Icono";
import ResumenMusculos, { resumenEnLinea } from "./ResumenMusculos";

// Hay a lo sumo una cosa abierta a la vez en la tabla.
type Abierto =
  | { tipo: "nombre" }
  | { tipo: "alta"; diaId: number }
  | { tipo: "edicion"; id: number }
  | { tipo: "quitarDia"; diaId: number }
  | null;

const aTexto = (ej: RutinaEjercicio) => ({
  series: String(ej.seriesObjetivo ?? ""),
  repeticiones: String(ej.repeticionesObjetivo ?? ""),
  peso: String(ej.pesoObjetivoKg ?? "").replace(".", ","),
});

export default function VistaRutina({ alVerEstadisticas }: { alVerEstadisticas: () => void }) {
  const vm = usarRutina();
  const [abierto, setAbierto] = useState<Abierto>(null);
  const cerrar = () => setAbierto(null);

  if (vm.cargando) return <p>Cargando…</p>;

  const aviso = vm.error && <p role="alert">{vm.error}</p>;
  const { rutina } = vm;

  if (!rutina) {
    return (
      <section>
        <p>Todavía no tenés una rutina. Ponele un nombre para empezar.</p>
        <FormularioNombre textoBoton="Crear rutina" alGuardar={vm.crear} />
        {aviso}
      </section>
    );
  }

  const diasLibres = DIAS_SEMANA.filter((dia) => !rutina.dias.some((d) => d.diaSemana === dia));
  const cantidadDias = rutina.dias.length;
  const cantidadFilas = Math.max(0, ...rutina.dias.map((d) => d.ejercicios.length));

  return (
    <section>
      <div className="encabezado">
        {abierto?.tipo === "nombre" ? (
          <FormularioNombre
            inicial={rutina.nombre}
            textoBoton="Guardar"
            alGuardar={vm.renombrar}
            alCancelar={cerrar}
          />
        ) : (
          <div className="fila">
            <h2>{rutina.nombre}</h2>
            <BotonIcono
              icono="editar"
              descripcion="Cambiar nombre de la rutina"
              alPulsar={() => setAbierto({ tipo: "nombre" })}
            />
          </div>
        )}
        {diasLibres.length > 0 && (
          <select
            aria-label="Agregar día"
            value=""
            onChange={(e) => vm.agregarDia(e.target.value as DiaSemana)}
          >
            <option value="">+ Agregar día</option>
            {diasLibres.map((dia) => (
              <option key={dia}>{dia}</option>
            ))}
          </select>
        )}
      </div>

      {aviso}

      {cantidadDias === 0 ? (
        <p>Agregá los días en los que entrenás.</p>
      ) : (
        <div className={resumenEnLinea(cantidadDias) ? "con-resumen en-linea" : "con-resumen"}>
          <div className="desplazable">
            <table style={{ minWidth: cantidadDias * 240, maxWidth: cantidadDias * 560 }}>
              <thead>
                <tr>
                  {rutina.dias.map((dia) => (
                    <th key={dia.id} scope="col">
                      <div className="fila entre">
                        <span className="dia">{dia.diaSemana}</span>
                        {abierto?.tipo === "quitarDia" && abierto.diaId === dia.id ? (
                          <span className="fila">
                            <button
                              type="button"
                              className="peligro"
                              onClick={async () => {
                                await vm.quitarDia(dia.id);
                                cerrar();
                              }}
                            >
                              Sí, quitar
                            </button>
                            <button type="button" onClick={cerrar}>
                              No
                            </button>
                          </span>
                        ) : (
                          <BotonIcono
                            icono="borrar"
                            descripcion={`Quitar ${dia.diaSemana}`}
                            alPulsar={() => setAbierto({ tipo: "quitarDia", diaId: dia.id })}
                          />
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: cantidadFilas }, (_, fila) => (
                  <tr key={fila}>
                    {rutina.dias.map((dia) => {
                      const ej = dia.ejercicios[fila];
                      if (!ej) return <td key={dia.id} />;
                      return (
                        <td key={dia.id}>
                          {abierto?.tipo === "edicion" && abierto.id === ej.id ? (
                            <>
                              <strong>{ej.nombre}</strong>
                              <span className="secundario"> · {ej.equipamiento}</span>
                              <FormularioObjetivos
                                inicial={aTexto(ej)}
                                alGuardar={(objetivos) => vm.editarObjetivos(ej.id, objetivos)}
                                alCancelar={cerrar}
                              />
                            </>
                          ) : (
                            <CeldaEjercicio
                              ejercicio={ej}
                              esPrimero={fila === 0}
                              esUltimo={fila === dia.ejercicios.length - 1}
                              alMover={(direccion) => vm.moverEjercicio(ej.id, direccion)}
                              alEditar={() => setAbierto({ tipo: "edicion", id: ej.id })}
                              alQuitar={() => vm.quitarEjercicio(ej.id)}
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  {rutina.dias.map((dia) => {
                    const opciones = vm.ejercicios.filter(
                      (ej) => !dia.ejercicios.some((usado) => usado.ejercicioId === ej.id),
                    );
                    return (
                      <td key={dia.id}>
                        {abierto?.tipo === "alta" && abierto.diaId === dia.id ? (
                          <FormularioObjetivos
                            opciones={opciones}
                            alGuardar={(objetivos, ejercicioId) =>
                              vm.agregarEjercicio(dia.id, ejercicioId, objetivos)
                            }
                            alCancelar={cerrar}
                          />
                        ) : opciones.length > 0 ? (
                          <button type="button" className="discreto" onClick={() => setAbierto({ tipo: "alta", diaId: dia.id })}>
                            <Icono nombre="agregar" /> Agregar ejercicio
                          </button>
                        ) : (
                          <span className="secundario">Para sumar más, cargalos en Ejercicios.</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              </tfoot>
            </table>
          </div>
          <ResumenMusculos musculos={vm.resumen} cantidadDias={cantidadDias} alVerTodo={alVerEstadisticas} />
        </div>
      )}
    </section>
  );
}
