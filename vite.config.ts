import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Puerto fijo: Tauri espera el frontend en 1420 durante el desarrollo.
export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    // Cargo escribe y bloquea archivos en src-tauri/target; si Vite los vigila, falla con EBUSY en Windows.
    watch: { ignored: ["**/src-tauri/**"] },
  },
  envPrefix: ["VITE_", "TAURI_"],
  build: { target: "es2021", minify: "esbuild", sourcemap: false },
});
