import { defineConfig } from "vite-plus";

const ignorePatterns = [
  ".agents",
  "packages/web/src/routeTree.gen.ts",
  "packages/web/src/assets/stickers.svg",
  "packages/web/src/content/stickers.gen.ts",
  "DESIGN.md",
  "RE_LIFE_PLAN.md",
];

export default defineConfig({
  lint: {
    options: { typeAware: true, typeCheck: true },
    plugins: ["eslint", "react", "react-perf", "jsx-a11y", "typescript"],
    ignorePatterns,
  },
  fmt: {
    sortImports: true,
    sortPackageJson: true,
    sortTailwindcss: true,
    ignorePatterns,
  },
});
