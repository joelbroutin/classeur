import { defineConfig } from "vite";

// Servi sur https://joelbroutin.fr/seance/ (GitHub Pages), routage par ancre (#/...)
export default defineConfig({
  base: "./",
  build: { outDir: "dist", assetsInlineLimit: 0 },
  test: { environment: "node" },
} as never);
