# Gym Progress

[Español](README.md) · **English**

A lightweight, offline desktop app to plan gym routines, log your workouts and see your progress. Your data stays on your computer. The app's interface is in Spanish.

![The Exercises screen, with the muscles worked by a biceps curl highlighted on the body](docs/capturas/ejercicios.png)

## What it does

- **Routine (Rutina):** plan your week, with exercises and targets for each day. You can keep several routines and mark one as your favorite.
- **Sessions (Sesiones):** log the weight and reps of every set, whether or not you followed the routine.
- **Exercises (Ejercicios):** each one shows how much it works each muscle, highlighted on a drawing of the body.
- **Statistics (Estadísticas):** progress toward your goals, history for each exercise and your most trained muscles.
- **Profile (Perfil):** your details, your favorite exercise and your goals, such as 4 × 10 at 80 kg.
- Seven color themes and a short tutorial the first time you open it.

## Tech stack

| Technology | What it is used for |
| --- | --- |
| [Tauri 2](https://tauri.app) | Turns the web interface into a desktop app. It uses the system's WebView, so it doesn't need to bundle a whole browser. |
| [Rust](https://www.rust-lang.org) | The core: business rules, queries and database migrations. |
| [SQLite](https://www.sqlite.org) + [rusqlite](https://github.com/rusqlite/rusqlite) | All the data in a single file, with no server. Only Rust accesses it. |
| [React 18](https://react.dev) | The interface, built from components. |
| [TypeScript 5](https://www.typescriptlang.org) | Types across the frontend, to catch errors before running it. |
| [Vite 5](https://vite.dev) | Development server and frontend build. |
| [Zod 3](https://zod.dev) | Validates form input before it is sent to the core. |
| [Recharts 2](https://recharts.org) | Charts for exercise history and trained muscles. |
| [react-muscle-highlighter](https://www.npmjs.com/package/react-muscle-highlighter) | The body drawing, male or female, with highlighted muscles. |
| Custom CSS | Themes with CSS variables and animations, without a component library. |

## Architecture

The presentation layer follows an MVVM-like pattern, and the frontend never runs SQL: it asks the core for everything through Tauri commands. The code and its domain names are in Spanish.

```
src/
  vistas/       React components: they only draw
  hooks/        ViewModel: state and validation
  modelos/      types and Zod schemas
  servicios/    the only layer that calls Tauri commands
src-tauri/
  src/comandos/ what the frontend can invoke
  src/modelo/   business rules and SQL queries, with their tests
  migrations/   database changes, in order
```

Design decisions are in [docs/decisiones](docs/decisiones/arquitectura.md) and diagrams in [docs/diagramas](docs/diagramas), both in Spanish.

## Requirements (Windows)

- Node.js 20 or later
- Stable Rust, installed with [rustup](https://rustup.rs)
- Microsoft C++ Build Tools, with the "Desktop development with C++" workload
- WebView2, already included in Windows 10 and 11

## Getting started

```bash
npm install
npm run tauri dev      # development
npm run tauri build    # installer
```

Core tests:

```bash
cd src-tauri
cargo test --lib
```

## Data

The database is `gym.db`, a SQLite file in the app's data folder (on Windows, `%APPDATA%\com.cicala.gymprogress`). Migrations run automatically at startup.

To make a backup, copy `gym.db` while the app is closed.
