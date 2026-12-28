# Gym Progress

**Español** · [English](README.en.md)

App de escritorio, liviana y sin conexión, para planificar rutinas de gimnasio, registrar lo que entrenás y ver cómo progresás. Los datos quedan en tu computadora.

![Pantalla de Ejercicios, con los músculos que trabaja el curl de bíceps pintados en el cuerpo](docs/capturas/ejercicios.png)

## Qué hace

- **Rutina:** armás tu semana, con ejercicios y objetivos por día. Podés tener varias rutinas y una favorita.
- **Sesiones:** anotás el peso y las repeticiones de cada serie, sigas o no la rutina.
- **Ejercicios:** cada uno indica cuánto trabaja cada músculo y lo pinta sobre un dibujo del cuerpo.
- **Estadísticas:** avance de tus objetivos, historial por ejercicio y músculos más entrenados.
- **Perfil:** tus datos, tu ejercicio favorito y tus objetivos, por ejemplo 4 × 10 con 80 kg.
- Siete temas de color y un tutorial corto la primera vez que la abrís.

## Tecnologías

| Tecnología | Para qué se usa |
| --- | --- |
| [Tauri 2](https://tauri.app) | Convierte la interfaz web en una app de escritorio. Usa el WebView del sistema, así que no necesita incluir un navegador entero. |
| [Rust](https://www.rust-lang.org) | El núcleo: reglas de negocio, consultas y migraciones de la base. |
| [SQLite](https://www.sqlite.org) + [rusqlite](https://github.com/rusqlite/rusqlite) | Toda la información en un solo archivo, sin servidor. Solo se accede desde Rust. |
| [React 18](https://react.dev) | La interfaz, armada con componentes. |
| [TypeScript 5](https://www.typescriptlang.org) | Tipos en todo el frontend, para detectar errores antes de ejecutar. |
| [Vite 5](https://vite.dev) | Servidor de desarrollo y compilación del frontend. |
| [Zod 3](https://zod.dev) | Valida lo que se escribe en los formularios antes de enviarlo al núcleo. |
| [Recharts 2](https://recharts.org) | Gráficos del historial y de los músculos entrenados. |
| [react-muscle-highlighter](https://www.npmjs.com/package/react-muscle-highlighter) | El dibujo del cuerpo, masculino o femenino, con los músculos pintados. |
| CSS propio | Temas con variables CSS y animaciones, sin librería de componentes. |

## Arquitectura

La presentación sigue un esquema tipo MVVM y el frontend nunca ejecuta SQL: le pide todo al núcleo a través de comandos de Tauri.

```
src/
  vistas/       componentes de React: solo dibujan
  hooks/        ViewModel: estado y validación
  modelos/      tipos y esquemas de Zod
  servicios/    única capa que llama a los comandos de Tauri
src-tauri/
  src/comandos/ lo que el frontend puede invocar
  src/modelo/   reglas de negocio y consultas SQL, con sus pruebas
  migrations/   cambios de la base, en orden
```

Las decisiones están en [docs/decisiones](docs/decisiones/arquitectura.md) y los diagramas en [docs/diagramas](docs/diagramas).

## Requisitos (Windows)

- Node.js 20 o superior
- Rust estable, instalado con [rustup](https://rustup.rs)
- Microsoft C++ Build Tools, con el componente "Desarrollo para escritorio con C++"
- WebView2, que ya viene con Windows 10 y 11

## Puesta en marcha

```bash
npm install
npm run tauri dev      # desarrollo
npm run tauri build    # instalador
```

Pruebas del núcleo:

```bash
cd src-tauri
cargo test --lib
```

## Datos

La base es `gym.db`, un archivo SQLite en la carpeta de datos de la app (en Windows, `%APPDATA%\com.cicala.gymprogress`). Las migraciones se aplican solas al iniciar.

Para hacer una copia de seguridad, copiá `gym.db` con la app cerrada.
