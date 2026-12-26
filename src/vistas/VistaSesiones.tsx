import { useState } from "react";
import { usarSesiones } from "../hooks/usarSesiones";
import { fechaCorta, indiceDiaSemana } from "../modelos/fecha";
import { DIAS_SEMANA } from "../modelos/rutina";
import CalendarioSemanal from "./CalendarioSemanal";
import FichaSesion from "./FichaSesion";
import FormularioSesion from "./FormularioSesion";
import Icono from "./Icono";

export default function VistaSesiones() {
  const vm = usarSesiones();
  const [registrando, setRegistrando] = useState(false);

  if (vm.cargando) return <p>Cargando…</p>;

  const dias = vm.rutina?.dias ?? [];
  if (dias.length === 0) {
    return vm.error ? <p role="alert">{vm.error}</p> : <p>Primero armá tu rutina, con al menos un día.</p>;
  }

  const diaSemana = DIAS_SEMANA[indiceDiaSemana(vm.fecha)];
  const delDia = vm.sesiones.filter((s) => s.fecha === vm.fecha);

  return (
    <section>
      <CalendarioSemanal
        lunes={vm.lunes}
        fecha={vm.fecha}
        sesiones={vm.sesiones}
        alElegir={(fecha) => {
          setRegistrando(false);
          vm.elegirFecha(fecha);
        }}
      />

      <div className="fila entre titulo-dia">
        <h2>
          <span className="capital">{diaSemana}</span> {fechaCorta(vm.fecha)}
        </h2>
        {!registrando && (
          <button type="button" className="principal" onClick={() => setRegistrando(true)}>
            <Icono nombre="agregar" /> Registrar sesión
          </button>
        )}
      </div>

      {vm.error && <p role="alert">{vm.error}</p>}

      {registrando && (
        <FormularioSesion
          dias={dias}
          diaSugerido={dias.find((d) => d.diaSemana === diaSemana) ?? dias[0]}
          alGuardar={vm.registrar}
          alCerrar={() => setRegistrando(false)}
        />
      )}

      {delDia.length === 0 && !registrando && <p className="secundario">Sin sesiones este día.</p>}
      <ul className="lista">
        {delDia.map((sesion) => (
          <FichaSesion key={sesion.id} sesion={sesion} alEliminar={() => vm.eliminar(sesion.id)} />
        ))}
      </ul>
    </section>
  );
}
