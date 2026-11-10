# Plan 014: Cover persistence, metadata and phase-boundary resume

> **Executor instructions**: Follow this plan step by step. Run each verification
> command and confirm its expected result before continuing. Honor the STOP
> conditions instead of changing production code to make a test pass. When done,
> update only this plan's status row in `plans/README.md`, unless the dispatcher
> says they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 20339ff..HEAD -- packages/web/src/store packages/web/src/ai/convert.ts packages/web/src/ai/__tests__/convert.test.ts packages/web/src/lib/date.ts packages/web/src/lib/__tests__/date.test.ts packages/web/src/game/bot.ts packages/web/src/game/engine.ts packages/web/src/game/__tests__/rng.test.ts packages/web/src/game/__tests__/resume.test.ts packages/web/src/content/index.ts packages/web/src/game/__tests__/content.test.ts plans/README.md`
> Compare changed reference files against Current state before proceeding.
> Plan 008's completed save-validation changes are an expected exception: read
> their live exports and cover them as described below. Unrelated index updates
> do not block this work. Other incompatible source changes are a STOP condition.

## Status

- **Priority**: P2
- **Effort**: M
- **Risk**: LOW
- **Depends on**: `plans/008-recover-from-stale-saves.md` (ordering dependency;
  cover its validators if landed, otherwise skip only that additional coverage)
- **Category**: tests
- **Planned at**: commit `20339ff`, 2026-11-10

## Why this matters

The engine has 328 tests, but saving, cross-run metadata, AI adaptation and daily
seed boundaries have no dedicated tests. Existing resume coverage starts from
one plan-phase snapshot and advances only 100 actions. These tests protect what
a player notices: a reload preserves the remaining story, a damaged save does
not crash loading, and finishing the same run twice does not duplicate rewards.

## Current state

- `packages/web/src/store/persist.ts:7–23` catches storage/JSON errors in
  `readStored` and `writeStored`; `writeRun` delegates to the latter.
  `persist.ts:34–52` checks the storage version, string seed/runId, truthy
  rng/board and an array hand; it returns null for failures.

- `packages/web/src/store/meta.ts:56–123` exports `migrateMeta(unknown)`.
  Contrary to the finding's wording, there is **no historical version-dispatch
  chain** at this commit: one additive normalizer always emits `v: 1`.
  It normalizes finite nonnegative counts, deduplicates string collections,
  filters legacy picks, bounds legacy slots and explicitly builds known fields.
  `lastRun`, desk entries and accepted legacy entries are not deeply rebuilt;
  do not claim unknown nested fields are stripped.
  `meta.ts:125–126` performs storage work on import:

  ```ts
  const initial = migrateMeta(readStored(META_KEY));
  writeStored(META_KEY, initial);
  ```

  `meta.ts:154–177` implements `recordRun` with this guard:

  ```ts
  const meta = get();
  if (meta.recordedRunIds.includes(state.runId)) return;
  const regretsResolved =
    meta.regretsResolved + dossier.regrets.filter((regret) => regret.done).length;
  const dailyDate =
    dossier.daily && /^daily-\d{8}$/.test(dossier.seed) ? dossier.seed.slice(6) : null;
  ```

- `packages/web/src/store/game.ts:16–45` creates a zustand singleton on import.
  It loads with `readRun`, persists each dispatched reducer result, creates runs
  with `crypto.randomUUID()`, and removes the run on `abandon`. It and `meta.ts`
  do not access `window`; storage is the bare global `localStorage`.
- `packages/web/src/ai/convert.ts:22–62` exports pure `sceneToEvent` and
  `pingToEvent`. They turn outcome strings into string arrays, preserve effects,
  label generated events as AI/once, and mark rooftop scenes as night events.
- `packages/web/src/content/index.ts:183–452` exports the reusable
  `validateContent(events: readonly EventDef[] = EVENTS): string[]`. It includes
  global registry/flag/refusal checks as well as event checks. Follow
  `packages/web/src/game/__tests__/content.test.ts:37–41`:

  ```ts
  function localErrors(event: EventDef): string[] {
    return validateContent([...EVENTS, event]).filter(
      (error) => error.startsWith(`${event.id}:`) || error.startsWith(`${event.id}.`),
    );
  }
  ```

- `packages/web/src/lib/date.ts:1–11` computes UTC+8 by adding eight hours before
  formatting a UTC ISO date; `dailySeed` prefixes that date with `daily-`.
- `packages/web/src/game/__tests__/rng.test.ts:229–244` contains the existing
  one-snapshot JSON resume test. Keep it; add broader coverage in a new file.
  Match its `"vite-plus/test"` imports and its `MetaSnapshot` fixture convention.
- `packages/web/src/game/bot.ts:32–37,376–406` exports `Policy`, `playUntil` and
  `playout`, **not** a public step function; `nextAction` is private.
  Policy entropy is initialized once per `playUntil` invocation. The loop uses
  the imported reducer once per action:

  ```ts
  const next = reduce(current, action);
  if (next === current)
    throw new Error(`Bot action was rejected: ${JSON.stringify(action)} (${context})`);
  current = next;
  ```

  Repeatedly calling `playUntil` for individual phases would restart policy
  entropy and change actions independently of serialization. Use the test-only
  reducer wrapper in Step 4 instead; do not export bot internals.
- `packages/web/src/game/engine.ts:39–50` accepts explicit `runId`, `daily` and
  `aiEnabled` options in `newRun`. Use identical initial inputs for comparisons.
- Repo rules: use vite-plus tooling. No UI or player-facing copy is needed.
  If fixture prose is Chinese, use `humanizer-zh` and follow
  `packages/web/src/content/STYLE.md`; do not edit authored content.

## Commands you will need

Run from the repository root. Do not install dependencies or use `pnpm web:test`.

| Purpose | Command | Expected on success |
|---|---|---|
| One new test | `pnpm --filter @relife/web exec vp test run src/store/__tests__/persist.test.ts` | All cases pass |
| Metadata tests | `pnpm --filter @relife/web exec vp test run src/store/__tests__/meta.test.ts` | All cases pass |
| Adapter and date tests | `pnpm --filter @relife/web exec vp test run src/ai/__tests__/convert.test.ts src/lib/__tests__/date.test.ts` | Both files pass |
| Resume tests | `pnpm --filter @relife/web exec vp test run src/game/__tests__/resume.test.ts` | 18 seed/policy cases pass; test-file duration under 3 seconds |
| Fast regression lane | `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` | All non-simulation tests pass |
| Type-aware lint | `pnpm exec vp lint` | Exit 0; no errors or new warnings; baseline 59 warnings |
| Format touched tests | `pnpm exec vp fmt <the five new test paths>` | Exit 0 |
| Format check | `pnpm exec vp fmt --check` | Exit 0, or only pre-existing `docs/RE_LIFE_PLAN_01.md` failure before plan 001 |

`test.fails` cases allowed below must be named and reported in the handoff; do
not present them as repaired behavior. Do not add new tooling/configuration.

## Scope

**In scope — create only these test files:**

- `packages/web/src/store/__tests__/persist.test.ts` (also covers `useGame`).
- `packages/web/src/store/__tests__/meta.test.ts`.
- `packages/web/src/ai/__tests__/convert.test.ts`.
- `packages/web/src/lib/__tests__/date.test.ts`.
- `packages/web/src/game/__tests__/resume.test.ts`.
- Update only plan 014's status row in `plans/README.md` when required.

**Read-only reference scope:** existing `packages/web/src/store/**`,
`ai/convert.ts`, `lib/date.ts`, `game/bot.ts`, `game/engine.ts`,
`game/__tests__/rng.test.ts`, `content/index.ts`, and
`game/__tests__/content.test.ts` under `packages/web/src`. These match the drift
check above; reading types/fixtures they import is also permitted.

**Out of scope:** all production-source changes, store refactors, engine or bot
API changes, validator implementation, dependencies, DOM environments, test
configuration, server/UI tests, simulations, balance changes and authored content.
Do not create a shared test utility; keep each small storage stub local to its
own file. Do not add a sixth test file for `store/game.ts`.

## Git workflow

- Branch: `advisor/014-persistence-and-resume-tests`.
- Commit each step or logical unit with a short lowercase message, for example
  `cover persistence and metadata` or `cover phase boundary resume`.
- Do not push or open a PR unless the operator explicitly instructs it.

## Steps

### Step 1: Cover saving and the game store with a Node storage stub

Create `persist.test.ts`. Import tests/hooks/`vi` from `"vite-plus/test"`.
Install a new Map-backed `globalThis.localStorage` in **every `beforeEach`**;
remove/restore it in **every `afterEach`** using `vi.stubGlobal` and
`vi.unstubAllGlobals`. Implement only used methods: `getItem` returning string
or null, `setItem` storing strings, and `removeItem`. Use `vi.fn` for methods
that need failure injection. No `window`, jsdom, happy-dom or package changes.

For store cases call `vi.resetModules()` before dynamically importing
`../game` inside the initialized hook/test. This resets both zustand singletons
and ensures metadata's import-time storage work sees the stub. Do not statically
import a singleton before the stub exists. Restore mocks in teardown as well.

Use `newRun` with empty metadata and explicit run id/AI disabled as a realistic
fixture. Cover `writeRun` then `readRun` deep equality, corrupt JSON returning
null, obviously wrong shapes returning null (e.g. array, missing run fields),
and `setItem` throwing: `writeRun` must not throw and must return false.
Seed storage using the exported `RUN_KEY`/`STORAGE_VERSION` constants; never
assert their literal spellings or incidental default values.

In the same file, cover `useGame.getState()`: persisted run restored on import;
`start` produces a persisted run with the requested seed/daily flag; a legal
`pickMajor` dispatch advances to `talents` and persists the new state;
`abandon` leaves both the store run and `readRun()` null. Match random UUIDs
through the resulting state rather than hard-coding a UUID. If plan 008 landed,
also test its live exported validators/rejection paths using valid engine states
and mutations of required fields; follow its actual version contract. If it has
not landed, skip those extra cases, not this step.

**Verify**: `pnpm --filter @relife/web exec vp test run src/store/__tests__/persist.test.ts`
→ passing round-trip, malformed-save, write-failure and store lifecycle cases.

### Step 2: Pin migration and run-recording behavior

Create `meta.test.ts` with its own identical minimal storage-hook pattern and
fresh dynamic `../meta` import after `vi.resetModules()`. Build table fixtures
from live `migrateMeta` code: absent/invalid input, an older partial object with
runs/endings/settings but without additive collections, a partial object with
legacy/regret fields, and a current populated object. This commit has only v1;
do not invent v0/v2 handlers or assert an unsupported migration chain. If live
code legitimately has explicit historical versions, include each actual branch.

Use an explicit clientId in populated fixtures. Assert retained user data and
current shape rather than incidental empty defaults: collections/settings
survive; added collections have the right types; counts normalize; duplicate
collection values collapse; valid legacy picks survive within the earned slot
limit. Include resolved-regret thresholds 3 and 8. Check an injected unknown
**top-level** field is absent from the returned object. Do not assert deep
unknown-field stripping that the current implementation does not provide.

Get a real ending state using `playUntil(newRun(...), "grinder", "ending")`;
assert its dossier exists. Record it once, snapshot the data through
`migrateMeta(useMeta.getState())`, then record the same state/dossier again.
Assert the full normalized data and persisted data are unchanged on the second
call, including run count, ending count, titles/combos, resolved regrets,
last-run summary and recorded run ids. A second distinct runId must count once
more. Use a daily seed/date fixture to verify a repeated daily recording does
not duplicate rewards or replace the first daily completion. Do not snapshot
zustand function fields or compare generated client IDs across fresh stores.

**Verify**: `pnpm --filter @relife/web exec vp test run src/store/__tests__/meta.test.ts`
→ all migration fixtures and idempotency/daily cases pass.

### Step 3: Validate adapted events and the UTC+8 date boundary

Create `convert.test.ts` using typed `SemesterScene`/`SemesterPing` fixtures.
Use 2–3 short English choices/replies with valid registry references and small
effects. Cover an ordinary scene without speaker/check/fail, a rooftop scene
with speaker and a check plus fail outcome, and a ping with multiple replies.
Assert engine-facing fields: kind/pool/AI/once, requested semester identity,
scene/speaker, rooftop night flag, body lines, choice labels, preserved checks
and effects, and string-to-array outcome conversion. Check optional fields stay
absent when input omits them. Do not mutate source input to construct expected
output; avoid giant snapshots.

Reuse the `localErrors` pattern shown above: validate `[...EVENTS, converted]`
and assert no errors prefixed by that converted event's id. Never validate the
converted event alone (global checks would fail), and do not replace the real
checker with a new hand-written validator. Ensure the check fixture includes
`fail`, since validation explicitly requires it.

Create `date.test.ts` with explicit UTC inputs, not fake system time:
`2026-11-10T15:59:59Z` → `20261110`, and `2026-11-10T16:00:00Z` → `20261111`.
For both inputs check `dailySeed` equals respectively `daily-20261110` and
`daily-20261111`; repeat the same input to demonstrate stability. Do not rely
on the host timezone, sleep, network or the current calendar date.

**Verify**: `pnpm --filter @relife/web exec vp test run src/ai/__tests__/convert.test.ts src/lib/__tests__/date.test.ts`
→ both files pass, including real content-validator assertions.

### Step 4: Round-trip every phase change during complete bot runs

Create `resume.test.ts`; do not change bot exports. Use `vi.hoisted` for a
file-local checkpoint controller and `vi.mock("../engine", async importOriginal
=> ...)` to return all actual engine exports with **only `reduce` wrapped**.
The wrapper calls actual `reduce(state, action)` exactly once. When resume mode
is enabled and `next.phase !== state.phase`, return
`JSON.parse(JSON.stringify(next)) as RunState`; otherwise return `next` unchanged.
Never clone a rejected/no-op action into apparent acceptance. This is test-only
instrumentation around the real reducer, not a mock game implementation.

Keep this mock confined to this file, reset its mode/counters after each case,
and do not run cases concurrently. Import `playUntil` normally: its engine
import must resolve to this wrapper. Use the same explicit empty metadata,
runId, `daily: false`, and `aiEnabled: false` for both runs in a case.

Use six fixed seeds `resume-0` through `resume-5` and all three actual `Policy`
values (`random`, `grinder`, `slacker`): 18 named cases. For each pair:

1. Disable checkpoints; call `playUntil(newRun(...), policy, "ending")` once.
2. Enable checkpoints; call the same complete `playUntil` once from a fresh
   identical initial state. Every reducer action that changes phase now replaces
   the current state with its JSON reread before the bot's next action.
3. Assert both reached ending with non-null dossiers, checkpoints actually ran,
   and the final dossiers deep-equal. Record visited phase transitions and
   include seed, policy and last checkpoint phase in assertion diagnostics.
4. On mismatch, retain or rerun traces only for that failed pair to identify
   the first divergent checkpoint phase. Report seed/policy/phase and STOP.

Do not repeatedly restart `playUntil`, copy bot policy logic, clone only once,
compare only ending ids, or accept 18 cases that never activate the wrapper.
Do not require every policy/seed to visit optional phases such as nighttalk;
do round-trip every phase-changing action it actually takes, including ending.
Keep normal-path diagnostics lightweight. The **entire resume file must finish
under 3 seconds**; use the runner's duration, not a flaky wall-clock assertion
inside the tests. Never reduce the 6 × 3 matrix to meet this limit.

**Verify**: `pnpm --filter @relife/web exec vp test run src/game/__tests__/resume.test.ts`
→ 18 passing cases, nonzero checkpoint counts, test-file duration under 3 seconds.

### Step 5: Run the fast regression and static checks

Format only the five new tests with the format command above, then run the fast
regression lane, lint and format check. Do not run the full simulation or build.
If an ordinary new test exposes a real production bug, retain its correct
expectation as `test.fails` with one short comment describing the player-visible
bug and report it; do not fix production source. Resume-property failures use
the stricter STOP rule instead and cannot be waived with `test.fails`.

**Verify**: `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'`
→ all fast tests pass; `pnpm exec vp lint` → no errors/new warnings;
`pnpm exec vp fmt --check` → only the documented baseline exception, if any.

## Test plan

- `persist.test.ts`: real-state round-trip, malformed input, optional storage
  failure, game-store start/load/dispatch/abandon; plan 008 validators only if landed.
- `meta.test.ts`: all actual migration forms, preservation/normalization,
  top-level unknown-field removal, same-run idempotency and distinct-run counting.
- `convert.test.ts`: both adapters, optional/check/fail/rooftop branches, engine
  data preservation and the existing content checker.
- `date.test.ts`: both sides of Shanghai midnight and matching daily seeds.
- `resume.test.ts`: 6 seeds × 3 policies, complete uninterrupted versus repeated
  phase-boundary JSON reload, comparing the whole final dossier.
- Structural exemplars: existing `rng.test.ts` and `content.test.ts`; Node only,
  imports from `"vite-plus/test"`, no network, DOM, dependency or shared fixture file.

## Done criteria

- [ ] Exactly the five named test files exist; no production files changed.
- [ ] Each requested case exists and the fast regression command passes.
- [ ] Resume matrix has 18 complete-run comparisons and runs in under 3 seconds.
- [ ] Every real non-resume bug pinned by `test.fails` is explicitly reported.
- [ ] Plan 008 validator coverage is present if it landed; otherwise handoff says skipped.
- [ ] Lint has no errors/new warnings and format check meets the baseline rule.
- [ ] Only this plan's index status was updated, if required by the dispatcher.

## STOP conditions

Stop and report instead of improvising if:

- Source drift is incompatible with Current state, except the explicit plan 008 integration.
- Making a store import under Node requires source changes beyond the storage stub.
  Keep reachable pure-function coverage; do not refactor the store or add `window`.
- The resume property fails: report the exact seed, policy and first divergent
  phase. Do not fix the engine, change the policy or mark this property `test.fails`.
- Resume instrumentation cannot intercept real bot reducer calls, or the full
  18-case file cannot stay under 3 seconds without shrinking coverage.
- A verification fails twice after a reasonable test-only correction, or any
  necessary change falls outside the listed scope.

## Maintenance notes

These are behavioral tests, not storage-format snapshots. When plan 008 changes
save validation, keep fixtures grounded in real `newRun` states. When metadata
actually gains a new version, add its real predecessor fixture rather than
inventing old formats. Review the resume wrapper carefully: the real reducer
must execute once, with bot policy entropy unchanged by the harness. Persisted
engine additions must remain JSON-safe, or this property should expose them.
Production fixes for reported bugs remain separate work, not hidden in this plan.
