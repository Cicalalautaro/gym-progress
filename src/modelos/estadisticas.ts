// Espejo del struct de Rust (serde camelCase).
export interface TrabajoMusculo {
  grupoMuscularId: number;
  nombre: string;
  ejercicios: number;
  series: number;
  // Series repartidas según el porcentaje de cada ejercicio: sirven para comparar partes de un total.
  seriesRepartidas: number;
  subgrupos: TrabajoMusculo[];
}
