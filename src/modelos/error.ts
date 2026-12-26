// Los errores de Rust llegan como { tipo, mensaje }.
export function mensajeDeError(e: unknown): string {
  if (typeof e === "object" && e !== null && "mensaje" in e) {
    return String((e as { mensaje: unknown }).mensaje);
  }
  return String(e);
}
