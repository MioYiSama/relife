import { defineConfig } from "vite-plus";

const ignorePatterns = [".agents", "packages/web/src/routeTree.gen.ts"];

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
