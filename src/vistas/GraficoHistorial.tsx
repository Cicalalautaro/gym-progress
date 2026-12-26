import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { aFecha, fechaCompleta } from "../modelos/fecha";
import { conUnidad, type Metrica } from "../modelos/metrica";
import { describirSeries, type RegistroEjercicio } from "../modelos/sesion";

interface Props {
  registros: RegistroEjercicio[];
  metrica: Metrica;
}

const sinAnimar = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const marcaFecha = (momento: number) =>
  new Date(momento).toLocaleDateString("es-AR", { day: "numeric", month: "numeric" });

export default function GraficoHistorial({ registros, metrica }: Props) {
  // El eje es de tiempo real: dos semanas sin entrenar se ven como un tramo más largo.
  const puntos = registros.map((registro) => ({
    momento: aFecha(registro.fecha).getTime(),
    valor: metrica.valor(registro),
    registro,
  }));

  return (
    <div className="grafico" role="img" aria-label={`${metrica.nombre} por sesión. El detalle está en la tabla.`}>
      <ResponsiveContainer>
        <LineChart data={puntos} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--borde)" />
          <XAxis
            dataKey="momento"
            type="number"
            scale="time"
            domain={["dataMin", "dataMax"]}
            ticks={[...new Set(puntos.map((p) => p.momento))]}
            tickFormatter={marcaFecha}
            tick={{ fill: "var(--secundario)" }}
            tickLine={false}
            axisLine={{ stroke: "var(--borde)" }}
            interval="preserveStartEnd"
            minTickGap={24}
            padding={{ left: 12, right: 12 }}
          />
          <YAxis
            width={56}
            domain={["auto", "auto"]}
            tickFormatter={(valor: number) => valor.toLocaleString("es-AR")}
            tick={{ fill: "var(--secundario)" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ stroke: "var(--secundario)" }}
            isAnimationActive={false}
            content={({ active, payload }) => {
              const punto = active ? (payload?.[0]?.payload as (typeof puntos)[number] | undefined) : undefined;
              if (!punto) return null;
              return (
                <div className="globo">
                  <strong>{conUnidad(punto.valor, metrica)}</strong>
                  <div className="secundario">{fechaCompleta(punto.registro.fecha)}</div>
                  <div className="secundario">{describirSeries(punto.registro.series)}</div>
                </div>
              );
            }}
          />
          <Line
            dataKey="valor"
            type="linear"
            stroke="var(--acento)"
            strokeWidth={2}
            dot={{ r: 4, fill: "var(--acento)", stroke: "var(--fondo)", strokeWidth: 2 }}
            activeDot={{ r: 6, fill: "var(--acento)", stroke: "var(--fondo)", strokeWidth: 2 }}
            isAnimationActive={!sinAnimar()}
            animationDuration={500}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
