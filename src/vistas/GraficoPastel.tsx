import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { Porcion } from "../modelos/reparto";

const porcentaje = (parte: number) =>
  parte.toLocaleString("es-AR", { style: "percent", maximumFractionDigits: 0 });

const sinAnimar = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// La lista de al lado es la leyenda y también los datos en texto.
export default function GraficoPastel({ porciones }: { porciones: Porcion[] }) {
  return (
    <div className="pastel">
      <div className="torta" aria-hidden="true">
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={porciones}
              dataKey="parte"
              nameKey="nombre"
              outerRadius="100%"
              startAngle={90}
              endAngle={-270}
              stroke="var(--superficie)"
              strokeWidth={2}
              isAnimationActive={!sinAnimar()}
              animationDuration={500}
            >
              {porciones.map((p) => (
                <Cell key={p.nombre} fill={p.color} />
              ))}
            </Pie>
            <Tooltip
              isAnimationActive={false}
              content={({ active, payload }) => {
                const porcion = active ? (payload?.[0]?.payload as Porcion | undefined) : undefined;
                if (!porcion) return null;
                return (
                  <div className="globo">
                    <strong>{porcentaje(porcion.parte)}</strong> <span className="secundario">{porcion.nombre}</span>
                  </div>
                );
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="leyenda">
        {porciones.map((p) => (
          <li key={p.nombre} className="fila">
            <span className="muestra" style={{ background: p.color }} />
            <span className="capital">{p.nombre}</span>
            <span className="secundario">{porcentaje(p.parte)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
