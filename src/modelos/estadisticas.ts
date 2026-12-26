// Espejo del struct de Rust (serde camelCase).
export interface TrabajoMusculo {
  grupoMuscularId: number;
  nombre: string;
  ejercicios: number;
  series: number;
  subgrupos: TrabajoMusculo[];
}
