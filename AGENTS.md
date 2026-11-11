# AGENTS.md

- Use [Qoder Sites](./qoder/README.md) to deploy the project
- Use the `humanizer-zh` skill when writing the UI text.
- Use the `design-taste-frontend` and [DESIGN.md](./DESIGN.md) when designing the UI. Use BaseUI and TailwindCSS. Use `xd://generate_image` (if present) to generate any art assets, sprite sheets, etc.
- Use [vite-plus](https://viteplus.dev/llms-full.txt) whenever possible.
- **CRITICAL**: Avoid unnecessary secondary labels and descriptions. Let the layout do the explaining.

## Project structure

- `packages/web`: The frontend SPA app.
- `packages/server`: The backend app.

## Commands

Run from the repository root; use vite-plus tooling.

```sh
# Development (separate terminals)
pnpm server:dev
pnpm web:dev
# Fast tests after every change
pnpm test
# Lint and type-check; formatting check
pnpm check
# Balance/content/bot changes: simulation
pnpm web:test:sim
```

## Code conventions

- Keep tunable gameplay numbers in `packages/web/src/game/balance.ts`.
- Game randomness goes through named streams in `packages/web/src/game/rng.ts`;
  never consume game RNG from UI code.
- `reduce` in `packages/web/src/game/engine.ts` is the only run-state mutation
  entry point. UI sends actions; engine helpers stay behind that boundary.
- Content changes must keep `validateContent()` returning an empty error list.
- Run the fast tests after every change, and the simulation after balance,
  content, or bot changes.
- Put tests in adjacent `__tests__` directories and import from `vite-plus/test`.
