import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";

export default defineConfig({
  plugins: [react(), {
    name: "root-pwa-assets",
    generateBundle() {
      for (const file of ["logo.svg", "manifest.webmanifest", "sw.js"]) {
        this.emitFile({ type: "asset", fileName: file, source: readFileSync(file, "utf8") });
      }
    },
  }],
  publicDir: false,
  base: "/financialplanning/",
});
