import Body from "react-muscle-highlighter";
import { PARTES, zonasTrabajadas, type Lado, type Zona } from "../modelos/cuerpo";
import type { FilaPorcentaje, GrupoMuscular } from "../modelos/ejercicio";
import type { Sexo } from "../modelos/perfil";

interface Props {
  sexo: Sexo;
  grupos: GrupoMuscular[];
  // Se dibuja mientras se escribe: lo que todavía no es un número cuenta como 0.
  filas: FilaPorcentaje[];
}

const LADOS: { lado: Lado; nombre: string }[] = [
  { lado: "front", nombre: "Frente" },
  { lado: "back", nombre: "Espalda" },
];

const colorear = (zonas: Zona[]) =>
  PARTES.map((slug) => {
    const zona = zonas.find((z) => z.slug === slug);
    if (zona) return { slug, color: `color-mix(in srgb, var(--musculo) ${zona.tono}%, var(--cuerpo))` };
    return { slug, color: slug === "hair" ? "var(--cuerpo-borde)" : "var(--cuerpo)" };
  });

export default function CuerpoMusculos({ sexo, grupos, filas }: Props) {
  const trabajo = filas.map((f) => ({
    grupoMuscularId: Number(f.grupoMuscularId),
    porcentaje: Number(f.porcentaje) || 0,
  }));

  // Los mismos datos están en texto en el editor: para los lectores de pantalla el dibujo se omite.
  return (
    <div className="cuerpo" aria-hidden="true">
      <div className="fila lados">
        {LADOS.map(({ lado, nombre }) => (
          <div key={lado}>
            <Body
              side={lado}
              gender={sexo === "mujer" ? "female" : "male"}
              border="var(--cuerpo-borde)"
              data={colorear(zonasTrabajadas(lado, grupos, trabajo))}
            />
            <div className="secundario">{nombre}</div>
          </div>
        ))}
      </div>
      <div className="fila secundario escala">
        Menos <span /> Más
      </div>
    </div>
  );
}
