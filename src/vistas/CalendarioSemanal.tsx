import { fechaCorta, hoy, sumarDias } from "../modelos/fecha";
import { DIAS_SEMANA } from "../modelos/rutina";
import type { Sesion } from "../modelos/sesion";
import Icono from "./Icono";

interface Props {
  lunes: string;
  fecha: string;
  sesiones: Sesion[];
  alElegir: (fecha: string) => void;
}

export default function CalendarioSemanal({ lunes, fecha, sesiones, alElegir }: Props) {
  const actual = hoy();

  return (
    <>
      <div className="fila entre">
        <button type="button" onClick={() => alElegir(sumarDias(fecha, -7))}>
          <Icono nombre="anterior" /> Semana anterior
        </button>
        <strong>
          {fechaCorta(lunes)} al {fechaCorta(sumarDias(lunes, 6))}
        </strong>
        <button
          type="button"
          disabled={sumarDias(lunes, 7) > actual}
          onClick={() => alElegir(sumarDias(fecha, 7))}
        >
          Semana siguiente <Icono nombre="siguiente" />
        </button>
      </div>
      <div className="semana">
        {DIAS_SEMANA.map((dia, i) => {
          const delDia = sumarDias(lunes, i);
          const cantidad = sesiones.filter((s) => s.fecha === delDia).length;
          return (
            <button
              key={dia}
              type="button"
              aria-pressed={delDia === fecha}
              disabled={delDia > actual}
              onClick={() => alElegir(delDia)}
            >
              <span className="capital">{dia}</span>
              <span className="secundario">
                {fechaCorta(delDia)}
                {delDia === actual && " · hoy"}
              </span>
              <span className="cantidad">
                {cantidad > 0 && `${cantidad} ${cantidad === 1 ? "sesión" : "sesiones"}`}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
