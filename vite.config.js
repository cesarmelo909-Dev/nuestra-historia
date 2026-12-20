import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // GitHub Pages: cambiar "nuestra-historia" si el repositorio tiene otro nombre.
  base: "/nuestra-historia/"
});