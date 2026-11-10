import { defineConfig } from "vite-plus";

export default defineConfig({
  pack: {
    entry: ["src/server.ts"],
    copy: ["src/index.ts"],

    platform: "neutral",
    minify: true,
    dts: false,

    deps: {
      alwaysBundle: [/.*/],
      onlyBundle: [/.*/],
      onlyImport: [],
    },
  },
});
