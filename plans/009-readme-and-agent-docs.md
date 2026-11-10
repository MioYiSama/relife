# Plan 009: Document setup, test lanes, and the implemented source of truth

> **Executor instructions**: Follow this plan step by step. Run every verification
> command and confirm its expected result before continuing. Honor the STOP
> conditions; do not implement code changes. Update only this plan's status row in
> `plans/README.md` when done, unless the reviewer maintains the index.
>
> **Drift check (run first)**: `git diff --stat 20339ff..HEAD -- README.md AGENTS.md .gitignore docs/RE_LIFE_PLAN_01.md`
> Compare changed files and the evidence below with live files before proceeding.
> Also reread the three package manifests and the referenced runtime/config files.
> Plan 001's documented script additions are an allowed drift, handled below;
> otherwise stop on an evidence mismatch rather than copying stale documentation.

## Status

- **Priority**: P2
- **Effort**: S
- **Risk**: LOW
- **Depends on**: none. If plan 001 landed, document its `pnpm check`, `pnpm test`, and `pnpm web:test:sim` scripts; otherwise document the existing commands below.
- **Category**: docs
- **Planned at**: commit `20339ff`, 2026-11-10

## Why this matters

There is no root README, so contributors must reconstruct setup and environment
handling from source. Agent guidance omits the commands and engine boundaries
needed to avoid expensive or nondeterministic changes. The original specification
still calls itself authoritative even where its numbers and deployment description
no longer match the implementation. This change documents reality without changing it.

## Current state

- Root `README.md` is absent. `package.json:4-11` defines six root scripts:
  `server:dev`, `server:build`, `web:dev`, `web:build`, `web:test`, `server:test`.
  `package.json:16-22` selects pnpm `11.28.11` through `devEngines`, with download on failure.
- `packages/web/package.json:6-11` uses `vp dev`, `vp build`, `vp test run`,
  `node scripts/stickers.ts`, and `node scripts/art.ts`.
  `packages/server/package.json:12-16` uses:

  ```json
  "scripts": {
    "dev": "deno --allow-net --allow-env src/dev.ts",
    "build": "vp pack",
    "test": "vp test run"
  }
  ```

- `pnpm-workspace.yaml:15-16,35-37` pins the npm Deno dependency to `2.9.6`
  and allows its build. `docs/RE_LIFE_PLAN_01.md:23` records Node 26 for direct
  TypeScript scripts. This is a documented development choice, not a root Node
  engine pin; do not claim the repo enforces a Node minimum.
- `AGENTS.md:1-12` has six rule bullets plus a Project structure section, not
  merely five lines. Preserve **the entire file**, including that section, verbatim.
  Its deployment link points to `qoder/README.md:1-23`, a generic CLI guide.
- `.gitignore:1-7` ignores dependencies, build output, Qoder files except its
  README, and `.DS_Store`; it has no dotenv exclusion.
- `packages/web/vite.config.ts:17-21` proxies `/functions/v1/app` to
  `http://localhost:8000`. `packages/server/src/dev.ts:1-3` is exactly:

  ```ts
  import { createMemoryDb } from "./lib/db.memory.ts";
  import { serve } from "./server.ts";
  serve({ db: createMemoryDb() });
  ```

- The dev script has **no** dotenv import or `--env-file`; its permissions do not
  include file reads. `packages/server/src/server.ts:22,27-29` reads Deno's process
  environment and calls `Deno.serve`. Document shell exports, not `.env` loading.
  `packages/server/src/lib/db.ts:20-39` accepts an injected Supabase client and
  reads no environment variables. `packages/server/schema.sql:1-31` defines four
  tables in schema `app`; local development instead uses the memory database.
- `packages/server/src/lib/llm.ts:14-19` reads exactly `LLM_BASE_URL`,
  `LLM_API_KEY`, `LLM_MODEL`; all three must be nonblank. Missing configuration
  returns `not_configured` for scene/chat routes in `src/routes/ai.ts:162-163,201-202`.
  `src/adapter.mjs:14-17` reads `SUPABASE_URL`, `SUPABASE_ANON_KEY` and expects
  a platform `x-instance-id` header. Do not document that header as a user-set env var.
- `packages/server/vite.config.ts:5-6` packs `src/server.ts` and copies
  `src/index.ts` plus `src/adapter.mjs`. `src/index.ts:5-15` imports the adapter
  and built `server.js`; the spec's `./_qoder/backend.mjs` anchor at
  `docs/RE_LIFE_PLAN_01.md:1002` is stale. Confirm that anchor by text if lines drift.
- `docs/RE_LIFE_PLAN_01.md:49,104,114-118,132,580` says the spec is the sole
  implementation reference, night stress is +5, finals expectation starts at 24,
  positive knowledge surplus is uncapped, defense base/knowledge multiplier are
  60/0.6, and the daily pool has 60 events. Current implementation:
  `packages/web/src/game/balance.ts:162,223-227,258-262` has night stress 12,
  finals expectation 28, knowledge cap 1, defense base 68 and multiplier 0.3.
  `packages/web/src/game/finals.ts:41-60` actually uses those constants:

  ```ts
  const rate = state.sem_.classes === 0 ? 1 : state.sem_.attended / state.sem_.classes;
  return (
    F.base +
    Math.min(state.attrs.xueshi - expected(state), F.knowledgeCap) +
    F.attendance * (rate - F.attendanceBase) -
    F.caughtPenalty * state.sem_.caught +
    state.sem_.finalsBonus +
    sumMod(state, "finalsAdd") +
    F.luck * state.luck
  );
  ```

- `packages/web/src/game/__tests__/content.test.ts:46-65` asserts empty validation
  errors and a daily count of 62. `src/content/index.ts:63-89` includes the club
  registry and all eight daily files. `src/content/events/club.ts:1196-1214` adds
  `daily_campus_marathon` and `daily_campus_enlist` to the daily pool; these are
  the two entries beyond the 60 in the daily files. Do not remove them to match prose.
- Engine conventions are evidenced by `packages/web/src/store/game.ts:18-23`
  (dispatch calls `reduce`), `src/game/engine.ts:186-195` (reducer entry), and
  `src/game/rng.ts:1-11,47-52` (named streams). Scope “only mutation” to run-state
  transitions; this does not forbid the engine's internal mutation helpers or
  cosmetic animation randomness. `src/game/__tests__/sim.test.ts:9-10` runs 4,000
  games for each of `random`, `grinder`, and `slacker` (12,000 total).
- Existing tests use `vite-plus/test` and adjacent `__tests__` directories, e.g.
  `packages/web/src/game/__tests__/content.test.ts:1-13`; the server follows
  `packages/server/src/__tests__/`. Keep existing AGENTS rules: vite-plus tooling,
  `humanizer-zh` for Chinese UI copy, Base UI/Tailwind plus `DESIGN.md` and
  `design-taste-frontend` for UI, and no unnecessary secondary labels.

## Commands you will need

Run from the repository root. Do not install dependencies or run builds for this docs change.

| Purpose | Command | Expected |
| --- | --- | --- |
| Formatting baseline and final gate | `pnpm exec vp fmt --check` | No newly reported file; at this HEAD only the original spec fails, unless plan 001 fixed its ignore |
| Fast web lane | `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` | Baseline 9 files / 322 tests pass; simulation not run |
| Server lane | `pnpm server:test` | Baseline 4 files / 37 tests pass |
| Ignore rules | `git check-ignore .env .env.local .env.production` | All three paths printed |
| Example exception | `git check-ignore .env.example` | No output, exit 1 |
| Balance evidence | `grep -nE 'nightStress|knowledgeCap|expected:|defenseBase|defenseKnowledge' packages/web/src/game/balance.ts` | 12, 1, 28, 68, 0.3 respectively |
| Secret-looking additions | `git diff --unified=0 -- README.md AGENTS.md .gitignore docs/RE_LIFE_PLAN_01.md` | Inspect added lines only with the grep gate in step 4 |

The fast lane is the existing web `test` script's `vp test run` with its supported
exclude argument, not a new script. Other README task commands below name existing
package scripts. Package installation and shell export instructions are setup
operations, not invented package scripts.

## Suggested executor toolkit

- Read/use `humanizer-zh` before adding the Chinese note. The exact proposed note
  below already keeps the statement concrete; do not expand it into a new spec.
- Prefer a surgical prepend/append editor; do not reserialize existing Markdown.

## Scope

**In scope**: create `README.md`; append to `AGENTS.md`; append to `.gitignore`;
prepend one note to `docs/RE_LIFE_PLAN_01.md`. The index status row is the only
administrative exception if your reviewer does not maintain it.

**Out of scope**: all code, tests, manifests, tooling configuration, assets,
`qoder/README.md`, deployment or database operations, and `.env.example`.
Do not install, build, deploy, apply SQL, or run the full `pnpm web:test`.

## Git workflow

- Branch: `advisor/009-readme-and-agent-docs`.
- Commit per logical unit; use short lowercase messages, e.g. `document local setup`.
- Do not push or open a PR unless instructed by the operator.

## Steps

### Step 1: Confirm evidence and choose the documented script names

Run the drift check and format baseline. Read the manifests, environment readers,
server build config and current balance constants; do not inspect any secret files.
If plan 001 added all three root scripts, apply the explicit substitutions after
the proposed README and AGENTS blocks below. Otherwise keep the existing commands.
Do not add scripts in this plan. Save the original AGENTS/spec bytes for step 4's
prefix/suffix comparison without writing temporary files into the repository.

**Verify**: `grep -nE '"(check|test|web:test:sim|web:test|server:test)"' package.json` → existing lane scripts, or all three plan-001 additions; `pnpm exec vp fmt --check` → record the baseline report without fixing unrelated files.

### Step 2: Create the root README with this complete proposed text

Use the following English text. Do not include live URLs, credentials, tenant IDs,
or deployment IDs. The operator TODO is intentional: generic CLI documentation
cannot establish this project's current deployment settings. Do not guess them.

````markdown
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

| Task | Command |
| --- | --- |
| Frontend development | `pnpm web:dev` |
| Backend development | `pnpm server:dev` |
| Frontend production build | `pnpm web:build` |
| Backend production build | `pnpm server:build` |
| Full web tests, including simulation | `pnpm web:test` |
| Server tests | `pnpm server:test` |
| Generate stickers | `pnpm --filter @relife/web stickers` |
| Export source art | `pnpm --filter @relife/web art` |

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
pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'
pnpm server:test
```

After balance, content, or bot changes, also run `pnpm web:test`.
Its simulation runs 4,000 games each for `random`, `grinder`, and `slacker` policies.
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
````

If plan 001 landed, make exactly these script-dependent changes to this text:
add command-table rows `Checks | pnpm check`, `Fast combined tests | pnpm test`,
and `Balance simulation | pnpm web:test:sim` (wrap commands in backticks).
Replace the two-command fast-lane code block with `pnpm test`.
Replace “also run `pnpm web:test`” with “also run `pnpm web:test:sim`”.
Keep `pnpm web:test` documented as the full lane. Confirm the new scripts actually
have those semantics in the live manifest; stop on a partially applied/different plan 001.

**Verify**: `pnpm exec vp fmt --check` → README introduces no formatting failure; compare each task name against the live package scripts and confirm the only parameterized test command is the existing `vp test run` with `--exclude`.

### Step 3: Append agent conventions, ignore dotenv files, and prepend the spec note

Append exactly the following to the existing `AGENTS.md`, with a separating blank
line. Do not change its deployment bullet or Project structure section.

````markdown
## Commands

Run from the repository root; use vite-plus tooling.

```sh
# Development (separate terminals)
pnpm server:dev
pnpm web:dev
# Fast tests after every change
pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'
pnpm server:test
# Lint and type-check; formatting check
pnpm exec vp lint
pnpm exec vp fmt --check
# Balance/content/bot changes: full web lane includes the simulation
pnpm web:test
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
````

With plan 001 present, replace the two fast test commands above with `pnpm test`,
the lint/format pair with `pnpm check`, and the simulation comment/command with
`# Balance/content/bot changes: simulation` followed by `pnpm web:test:sim`.
These are the only permitted adaptations of the append block.

Append `.env*` and `!.env.example` to `.gitignore`, each on its own line. Do not
create `.env.example`: the actual dev entry does not load one. The exception is
future-proofing only, not a claim that such a file exists.

Prepend this one short Chinese note, followed by one blank line, **before** the
existing spec title. Use `humanizer-zh`. Preserve every existing byte afterward:

```markdown
> 这是最初的设计计划；数值以 `packages/web/src/game/balance.ts` 为准。当前实现与原文的差异：期末 `expected` 基数为 28（原文 24），学识分差上限 `knowledgeCap` 为 1（原文未设上限）；深夜放牌压力 +12（原文 +5）；毕设答辩基础分 68、学识系数 0.3（原文 60、0.6）。日常池共 62 条（原文 60，另含社团文件中的两条日常事件）；部署入口为 `packages/server/src/index.ts` 与 `src/adapter.mjs`，不再依赖原文所述的 `./_qoder/backend.mjs`。
```

The daily count and deployment path are verified in their own registry/build
sources, not in balance.ts; do not pretend those facts live in the balance file.

**Verify**: run both `git check-ignore` commands in the command table → three dotenv paths ignored and example not ignored; run the balance grep → all five numbers match. Compare the appended/prepended content against the original files → only the specified append/prepend, with the old content unchanged.

### Step 4: Check formatting, command provenance, and added text for secrets

Run the final formatting check. If the original spec is reported as at baseline,
do not format it: preserving its body is required. If plan 001 fixed the ignore,
the check must exit 0. Format only the new README if needed; never format unrelated
files or the spec. Recheck afterward. Run the fast web and server lanes from the
command table; no simulation is needed for a documentation-only change.

Inspect command provenance: root tasks must exist in root `package.json`, asset
tasks in the web manifest, and direct `vp` invocations must match the existing
vite-plus toolchain. Do not document hypothetical commands from plan 001.

Run this grep-based check on added lines only (exit 1 means no matches):

```sh
git diff --no-ext-diff --unified=0 -- README.md AGENTS.md .gitignore docs/RE_LIFE_PLAN_01.md | grep -E '^\+[^+]' | grep -Ein '(sk-[A-Za-z0-9_-]{12,}|eyJ[A-Za-z0-9_-]{20,}|-----BEGIN .*PRIVATE KEY|[0-9a-fA-F]{8}-[0-9a-fA-F-]{27,}|(API_KEY|ANON_KEY|TOKEN|PASSWORD|SECRET)[[:space:]]*=[[:space:]]*[^[:space:]]+)'
```

A new untracked README is absent from `git diff`; run the same final grep against
`README.md` directly as well before staging it. Expected: no matches in either.
Names and the bare export statement are allowed; any credential-like match must
be removed, not quoted in the report. This heuristic supplements review; it does
not certify that secrets are absent. Inspect added prose for live IDs and URLs.

**Verify**: `pnpm exec vp fmt --check` → nothing newly reported; both fast lanes pass; added-line and README secret greps → no matches; confirm AGENTS starts with its original bytes and the spec ends with its original bytes. Review the changed-file list once before committing → only scope files plus the permitted index status update.

## Test plan

No new tests: there is no executable behavior change. Existing content tests are
the structural reference for the documented `validateContent()` contract and pool
count. Run only the fast web lane and server lane during implementation; use the
baseline counts above as context, not fixed counts if unrelated plans added tests.
Do not run builds, asset generation, installation, deployment, SQL, or the simulation.

## Done criteria

- [ ] Root README exists with the complete proposed English content (about 100 lines), adjusted only for verified plan-001 scripts and formatter wrapping.
- [ ] All README task commands map to live package scripts; test lanes and environment names match source.
- [ ] AGENTS original content is byte-for-byte intact, followed by the specified block.
- [ ] `.env*` is ignored and `.env.example` is not; no `.env.example` is created.
- [ ] Spec contains exactly one new top note; its original body remains byte-for-byte intact.
- [ ] Format check reports nothing new; fast web and server tests pass.
- [ ] Both secret-looking-value greps return no matches, including the untracked README.
- [ ] No code, tests, manifests, deployment configuration, or other docs changed; index status updated only if assigned.

## STOP conditions

Stop and report without improvising if:

- A numerical deviation in the proposed note cannot be confirmed in `balance.ts`,
  or the actual finals formula no longer uses that constant as described.
- The daily count or entry paths cannot be confirmed in the registry/tests/build configuration.
- The dev script now loads dotenv or requires a database service: this invalidates
  the settled no-example/local-memory setup and needs a revised plan.
- A README statement would require an operator-only value: leave a TODO line
  naming the missing decision (never a fake value), finish all reachable docs,
  and report the unresolved item; do not deploy or seek secret values.
- Plan 001 is partially applied or its script semantics differ from the specified substitutions.
- Any required change reaches outside scope, or a verification fails twice after a reasonable scoped fix.
- A new formatting failure would require reformatting the original spec body or unrelated files.

## Maintenance notes

Keep README/AGENTS commands aligned when script names change, especially plan 001's
fast/simulation split. Keep the original spec historical; update the short note
when a named deviation changes, rather than resynchronizing its entire body.
Reviewers should scrutinize Node claims, optional AI vs deployed database variables,
and the distinction between generic CLI guidance and operator-specific publishing.
The current deployment procedure remains an explicit operator TODO, not permission
to execute the old spec's cloud operations or copy its identifiers into new docs.
