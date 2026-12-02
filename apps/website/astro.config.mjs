import { defineConfig } from "astro/config";

// Reuse the approved root-level brand assets without duplicating them.
export default defineConfig({
  output: "static",
  publicDir: "../../assets",
  build: {
    assets: "_astro"
  }
});
