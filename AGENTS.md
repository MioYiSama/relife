# AGENTS.md

- Use [Qoder Sites](./qoder/README.md) to deploy the project
- Use the `humanizer-zh` skill when writing the UI text.
- Use the `design-taste-frontend` and [DESIGN.md](./DESIGN.md) when designing the UI. Use BaseUI and TailwindCSS. Use `xd://generate_image` (if present) to generate any art assets, sprite sheets, etc.
- Use [vite-plus](https://viteplus.dev/llms-full.txt) whenever possible.
- **CRITICAL**: Avoid unnecessary secondary labels and descriptions. Let the layout do the explaining.

## Project structure

- `packages/web`: The frontend SPA app.
- `packages/server`: The backend app.
