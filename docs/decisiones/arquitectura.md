# Arquitectura de GymTrack

Diagrama de componentes: `docs/diagramas/arquitectura-componentes.puml`.
Casos de uso: `docs/diagramas/casos-de-uso.puml`.
Flujo de registro de sesión: `docs/diagramas/flujo-registrar-sesion.puml`.
Clases del dominio: `docs/diagramas/clases-dominio.puml`.

## Decisiones

1. **Monolito de escritorio.** Una sola aplicación Tauri: el frontend corre en una ventana WebView y el núcleo en Rust. No hay servidor ni red.
2. **Presentación tipo MVVM.**
   - Vista: componentes de React en `src/vistas/`. Solo dibujan.
   - ViewModel: hooks en `src/hooks/`. Piden datos, validan la entrada y exponen el estado.
   - Modelo: Rust en `src-tauri/src/modelo/`. Consultas SQL y reglas de negocio.
3. **La frontera es la API de comandos Tauri.** Lo único que el frontend puede invocar está en `src-tauri/src/comandos/`. La capa `src/servicios/` es la única que conoce los nombres de los comandos.
4. **El frontend no ejecuta SQL.** La base se accede solo desde Rust, con `rusqlite`. Se descartó `tauri-plugin-sql` para que la lógica de datos quede del lado del núcleo.
5. **Migraciones propias.** `bd.rs` aplica las migraciones de `src-tauri/migrations/` al iniciar, dentro de una transacción por versión, y registra cada una en `migraciones_aplicadas`.
6. **Validación en dos niveles.** Zod valida la entrada del formulario en el frontend. Las reglas de negocio (por ejemplo, que los porcentajes de grupos musculares sumen 100) viven en Rust.
7. **Errores tipados.** `ErrorApp` llega al frontend como `{ tipo, mensaje }`.
8. **Convención de nombres.** Español en todo el dominio. camelCase en TypeScript, snake_case en Rust y en la base, PascalCase para tipos y structs.

## Pendiente

- Si `servicios/` debe quedar dentro del ViewModel o en una capa propia de comunicación. Por ahora queda dentro del ViewModel.
- Diagrama de clases de `modelo/` y los tipos de `src/modelos/`.
