import { useState } from "react";
import { usarNavegacion } from "../hooks/usarNavegacion";
import { usarRutina } from "../hooks/usarRutina";
import type { RutinaEjercicio } from "../modelos/rutina";
import BotonIcono from "./BotonIcono";
import CeldaEjercicio from "./CeldaEjercicio";
import DialogoEjercicio from "./DialogoEjercicio";
import EncabezadoRutina from "./EncabezadoRutina";
import EtiquetasRutina from "./EtiquetasRutina";
import FormularioNombre from "./FormularioNombre";
import FormularioObjetivos from "./FormularioObjetivos";
import Icono from "./Icono";
import ResumenMusculos, { resumenEnLinea } from "./ResumenMusculos";

// Hay a lo sumo una cosa abierta a la vez en la tabla.
type Abierto =
  | { tipo: "alta"; diaId: number }
  | { tipo: "nuevo"; diaId: number }
  | { tipo: "edicion"; id: number }
  | { tipo: "quitarDia"; diaId: number }
  | null;

const aTexto = (ej: RutinaEjercicio) => ({
  series: String(ej.seriesObjetivo ?? ""),
  repeticiones: String(ej.repeticionesObjetivo ?? ""),
  peso: String(ej.pesoObjetivoKg ?? "").replace(".", ","),
});

export default function VistaRutina() {
  const vm = usarRutina();
  const ir = usarNavegacion();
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

  const cantidadDias = rutina.dias.length;
  const cantidadFilas = Math.max(0, ...rutina.dias.map((d) => d.ejercicios.length));

  return (
    <section className="columna">
      <EtiquetasRutina
        rutinas={vm.rutinas}
        actualId={rutina.id}
        alElegir={(id) => {
          cerrar();
          vm.elegir(id);
        }}
        alCrear={vm.crear}
      />

      <EncabezadoRutina
        key={rutina.id}
        rutina={rutina}
        rutinas={vm.rutinas}
        alRenombrar={(nombre) => vm.renombrar(rutina.id, nombre)}
        alMarcarFavorita={() => vm.marcarFavorita(rutina.id)}
        alEliminar={() => vm.eliminar(rutina.id)}
        alAgregarDia={(dia) => vm.agregarDia(rutina.id, dia)}
        alRegistrar={() => ir("sesiones", "registrar")}
      />

      {aviso}

      {cantidadDias === 0 ? (
        <p>Agregá los días en los que entrenás.</p>
      ) : (
        <div className={resumenEnLinea(cantidadDias) ? "corre con-resumen en-linea" : "corre con-resumen"}>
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
                          <button type="button" className="discreto" onClick={() => setAbierto({ tipo: "nuevo", diaId: dia.id })}>
                            <Icono nombre="agregar" /> Cargar ejercicios
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              </tfoot>
            </table>
          </div>
          <ResumenMusculos musculos={vm.resumen} cantidadDias={cantidadDias} />
        </div>
      )}

      {abierto?.tipo === "nuevo" && (
        <DialogoEjercicio
          alCerrar={cerrar}
          // Ya cargado, se pasa a elegir sus series y repeticiones.
          alCrear={async () => {
            await vm.recargar();
            setAbierto({ tipo: "alta", diaId: abierto.diaId });
          }}
        />
      )}
    </section>
  );
}
