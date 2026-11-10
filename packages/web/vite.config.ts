import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, lazyPlugins } from "vite-plus";

export default defineConfig({
  plugins: lazyPlugins(() => [
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
      tmpDir: "node_modules/.tanstack",
    }),
    react({ compiler: true }),
    tailwindcss(),
  ]),
  resolve: { tsconfigPaths: true },
  server: {
    proxy: {
      "/functions/v1/app": "http://localhost:8000",
    },
  },
});
