# Re:LIFE

Re:LIFE is a university-life narrative RPG built around a six-slot timetable.
A run spans eight semesters, combining activity cards, events, relationships, and endings.

## Requirements

- Use Node.js 26, the development version documented in the original plan.
  The web asset scripts execute TypeScript directly with `node`; there is no root Node engine pin.
- Use pnpm 11.28.11, selected by root `package.json` through `devEngines`.
- Deno 2.9.6 is an npm development dependency of the server package;
  `pnpm install` supplies it, so no separate global Deno installation is needed.
- Dependencies use the strict catalog in `pnpm-workspace.yaml`.

## Quick start

From the repository root, install dependencies:

```sh
pnpm install
```

Start the backend and frontend in separate terminals:

```sh
pnpm server:dev
pnpm web:dev
```

Open the local URL printed by Vite.
Vite proxies `/functions/v1/app` to `http://localhost:8000`.
The development backend uses an in-memory database; restarting it discards that data.
It does not require a database service or applying SQL locally.

## Environment

The server reads process environment variables; the dev script does not load `.env` files.
For optional AI, supply your own values in the backend terminal using shell `export`,
then restart `pnpm server:dev`. Only variable names are shown here:

```sh
export LLM_BASE_URL LLM_API_KEY LLM_MODEL
```

All three must be nonblank for AI requests to be configured.
For deployment, the adapter also reads `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
These are not used by the local memory database. Never commit environment values.

## Commands

Run these from the repository root:

| Task                               | Command                              |
| ---------------------------------- | ------------------------------------ |
| Frontend development               | `pnpm web:dev`                       |
| Backend development                | `pnpm server:dev`                    |
| Frontend production build          | `pnpm web:build`                     |
| Backend production build           | `pnpm server:build`                  |
| Checks                             | `pnpm check`                         |
| Fast combined tests                | `pnpm test`                          |
| Fast web tests, without simulation | `pnpm web:test`                      |
| Server tests                       | `pnpm server:test`                   |
| Balance simulation                 | `pnpm web:test:sim`                  |
| All tests, including simulation    | `pnpm test:all`                      |
| Generate stickers                  | `pnpm --filter @relife/web stickers` |
| Export source art                  | `pnpm --filter @relife/web art`      |

## Project map

- `packages/web/src/game/`: game rules, reducer, balance, seeded RNG, and bots.
- `packages/web/src/content/`: authored cards, events, characters, and content validation.
- `packages/web/src/routes/`, `src/ui/`, `src/store/`: screens, UI, and persisted game state.
- `packages/server/src/`: oRPC handlers, AI integration, database abstraction, and runtime entries.
- `packages/server/schema.sql`: deployed database tables in the `app` schema.
- `docs/RE_LIFE_PLAN_01.md`: original design plan, not the current numeric authority.

## Test lanes and balance

After every change, run the fast web lane and server tests:

```sh
pnpm test
```

After balance, content, or bot changes, also run `pnpm web:test:sim`.
Its simulation runs 4,000 games each for `random`, `grinder`, and `slacker` policies.
The simulation is opt-in; `pnpm web:test` skips it unless `RELIFE_SIM=1` is set.
Tune gameplay constants in `packages/web/src/game/balance.ts`, not the original spec.
Keep `validateContent()` returning an empty error list; its test checks authored content.
Tests live in `__tests__` directories next to the relevant code.

## Deployment

The deployed server entry is `packages/server/src/index.ts` with `src/adapter.mjs`.
The server build bundles `src/server.ts` and copies both entry files into `packages/server/dist/`.
The production database definition is `packages/server/schema.sql`.
See [Qoder Sites CLI setup and usage](qoder/README.md) for the deployment tool.
TODO (operator): confirm the current site's database provisioning, secret configuration,
and publish procedure; the CLI guide is generic and does not establish these settings.
Plan 013 remains blocked on operator-confirmed gateway trust and database role/RLS metadata;
see [its findings](plans/013-findings.md). The schema alone does not establish deployed access policies.
