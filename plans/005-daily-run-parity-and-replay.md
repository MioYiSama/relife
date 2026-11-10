# Plan 005: Make daily runs independent of personal history and allow uncounted replays

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm its expected result before moving on. If a STOP condition occurs, stop and report; do not improvise. When done, update this plan's status row in `plans/README.md`, unless the reviewer says they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 20339ff..HEAD -- packages/web/src/game/engine.ts packages/web/src/game/events.ts packages/web/src/game/__tests__/daily.test.ts packages/web/src/routes/index.tsx docs/RE_LIFE_PLAN_01.md`
> Compare changed files against the Current state excerpts before editing. Plan 002's documented `pickEvent` rewrite is an expected prerequisite change, not drift to undo. If plan 004 landed, retain its start-confirmation path. Other unexplained mismatches are STOP conditions.

## Status

- **Priority**: P1
- **Effort**: M
- **Risk**: MED
- **Depends on**: plans/002-storylet-pacing.md
- **Category**: bug
- **Planned at**: commit `20339ff`, 2026-11-10

## Why this matters

The daily seed currently incorporates personal history, so a returning player and a new player can receive different starting rules and event draws. AI delivery timing also changes the event RNG position. Neutralize personal history inside the engine, keep picker draw counts independent of ready AI content, and let players replay a completed daily without changing its first recorded result.

## Current state

- `docs/RE_LIFE_PLAN_01.md:172-174,226-233` defines named RNG streams, UTC+8 daily seeds, and the G11 daily promise: identical majors, talent options, roommates, card order and event draw order; only the day's first result counts. This means the same seed and actions, not identical outcomes after different player choices.
- `docs/RE_LIFE_PLAN_01.md:969-971` already specifies replay submission with `daily: false`, but describes the completed title-page distribution as read-only. Update that stale UI description, not the first-result rule.
- `packages/web/src/store/game.ts:24-38` passes personal `runs`, `lastRun`, `legacy`, and `regretsResolved` to every `newRun`; it also supplies a fresh UUID and the player's AI setting. Fix the engine boundary, not this caller.
- `packages/web/src/game/engine.ts:40-50,126-146` initializes the run and filters talent options. Today the stored snapshot and the filter both use personal history:

```ts
export function newRun(
  seed: string,
  meta: MetaSnapshot,
  opts: { daily: boolean; runId?: string; aiEnabled?: boolean },
): RunState {
  const s: RunState = {
    v: 1,
    runId: opts.runId ?? seed,
    seed,
    daily: opts.daily,
    meta: structuredClone(meta),
```

```ts
const available = (Object.keys(TALENTS) as TalentId[]).filter(
  (id) => id !== "deja_vu" || meta.runs >= 1,
);
```

- Every other run-time history consumer was checked; preserve these functions and let the normalized snapshot determine their behavior:

| Consumer | Daily result with neutral meta |
| --- | --- |
| `game/legacy.ts:4-9,32-48` | `regretsResolved: 0` means the initial one-slot threshold, but `legacy: []` applies no talent, money or attribute inheritance. |
| `game/regrets.ts:70-128` | `derivedRegrets(null)` is empty; draw the usual two seeded regrets from the generic list, with no previous-run priorities. Regret completion still works. |
| `game/engine.ts:242-246` | `inheritAttr` sees no previous run. The `deja_vu` talent is also absent from the daily offer and inherited talents. |
| `game/events.ts:196-224` | No `rare_senior` scene or inherited card at `sem 0, turn 2`; use normal selection there. |
| `game/cond.ts:14-23`; `content/events/rare.ts:11,51,97` | A `runs` condition reads zero; all three `rare_deja_vu_*` scenes are unavailable. |
| `game/endings.ts:10-15,87-97`; `game/engine.ts:387-391` | Normal reducer ending evaluation uses `state.meta`, not the live store. `loop_awake` is unavailable because its four-run threshold is not met; ordinary endings remain reachable. Keep the explicit evaluator override API for existing non-daily tests/callers. |
| `game/titles.ts:45-172`; `game/endings.ts:96-115` | Titles have no direct meta lookup. `shihuai` still checks completion of the two current-run regrets; other titles use current stats, flags and history. Ending regret slots are the normal two, not personal-history-dependent. |

- `packages/web/src/game/events.ts:181-249` currently returns ready AI scenes before the free-pick weighted draw. **Plan 002 must replace that behavior first.** Do not fix `pickEvent` in this plan.
- `packages/web/src/game/events.ts:250-265` skips the chance and weighted draws when an AI ping is ready:

```ts
const ai = s.ai[s.sem];
let e: EventDef | undefined;
if (s.sem >= 1 && s.aiEnabled && ai?.ping && !ai.usedPing) {
  e = ai.ping;
  ai.usedPing = true;
} else if (random(s, "events") < BALANCE.events.pingChance) {
  const pool = EVENTS.filter((e) => e.pool === "ping" && eligible(s, e));
  if (pool.length) e = weighted(s, "events", pool, (x) => eventWeight(s, x));
}
```

- `packages/web/src/game/rng.ts:45-72` supplies mutable named streams; `weighted` consumes one draw. Keep UI code out of RNG consumption. `BALANCE.events.pingChance` is `0.6` in `game/balance.ts:214`.
- `packages/web/src/game/__tests__/events.test.ts:39-50` models AI injection with `reduce(s, { t: "aiContent", sem: 1, scene })` and asserts unchanged RNG. It does not compare RNG after picking on AI-ready versus AI-absent clones. Plan 002 may revise its immediate-AI-scene expectation.
- `packages/web/src/routes/index.tsx:57-76,150-169` sends unfinished daily starts through `enter(true)`; completed daily opens a Drawer with the first ending and distribution, but no replay action. `enter(true)` chooses `dailySeed()` independently of a shared `?seed=` parameter.
- Existing guards already protect the first daily result. `packages/web/src/ui/ending/Ending.tsx:20-43` computes eligibility **before** recording locally:

```ts
const date = run.seed.slice(6);
const firstDaily = run.daily && date === shanghaiDate() && !meta.dailyDone[date];
const recorded = meta.recordedRunIds.includes(run.runId);
meta.recordRun(run.dossier!, run);
// The stats.submit payload uses: daily: firstDaily
```

- `packages/web/src/store/meta.ts:144-164` ignores repeated run IDs and only fills an empty daily entry:

```ts
dailyDone:
  dailyDate && !meta.dailyDone[dailyDate]
    ? { ...meta.dailyDone, [dailyDate]: dossier.endingId }
    : meta.dailyDone,
```

  A replay must retain `RunState.daily === true` for neutral initialization. The **submission payload** is `daily: false` because its completed date already exists. Do not start the replay as an ordinary run: that would reintroduce personal history. Replays still use normal all-time statistics and archive recording; this plan excludes them from daily counting only, matching M5.
- `packages/web/src/lib/date.ts` computes `daily-YYYYMMDD` in UTC+8. `packages/web/src/routes/play.tsx:84-97` exposes the development-only 「自动毕业」 action. `game/bot.ts:378-407` exposes `playUntil(state, policy, stop)` and runs the simulation with `daily: false`.
- UI conventions: `AGENTS.md` requires “Avoid unnecessary secondary labels and descriptions. Let the layout do the explaining.” Read the `humanizer-zh` and `design-taste-frontend` skills before UI work. Reuse the existing `Button` and `Drawer` from `@/ui/primitives`, Base UI behavior and Tailwind classes; no new art or layout system. `DESIGN.md:4` calls for warm, paper-calm chrome; `content/STYLE.md:3-7` requires humanizer review, direct second-person copy and short verb-led choices. The only new player-facing copy is 「再走一遍」; add no explanatory caption.

## Commands you will need

Run from the repository root; use vite-plus, not a new test runner. Baselines below were supplied from recon at the planned commit, not rerun while authoring this plan.

| Purpose | Command | Expected on success |
| --- | --- | --- |
| Initial-state tests | `pnpm --filter @relife/web exec vp test run src/game/__tests__/daily.test.ts -t 'initial state'` | New initialization tests pass. |
| Daily regression file | `pnpm --filter @relife/web exec vp test run src/game/__tests__/daily.test.ts` | All new tests pass. |
| Existing picker tests | `pnpm --filter @relife/web exec vp test run src/game/__tests__/events.test.ts` | Pass, including plan 002's updates. |
| Fast web lane | `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` | All non-simulation files pass; baseline was 9 files / 322 tests before other plans. |
| Full web lane | `pnpm web:test` | All tests pass, including the unchanged 12,000-run balance simulation; baseline was 10 files / 328 tests, about 215 seconds. Run this full lane once at the final gate. |
| Lint and type-check | `pnpm exec vp lint` | Exit 0, no errors or new warnings; baseline 59 warnings. |
| Format touched files | `pnpm exec vp fmt packages/web/src/game/engine.ts packages/web/src/game/events.ts packages/web/src/game/__tests__/daily.test.ts packages/web/src/routes/index.tsx docs/RE_LIFE_PLAN_01.md` | Exit 0; do not accept unrelated formatting churn in the spec. |
| Format check | `pnpm exec vp fmt --check` | Exit 0 after plan 001; before it, only the known `docs/RE_LIFE_PLAN_01.md` failure is allowed. |
| Manual environment | `pnpm web:dev` and, in a second terminal, `pnpm server:dev` | Vite app and local API available. |

## Scope

**In scope** (only these implementation files):
- `packages/web/src/game/engine.ts` — exported neutral snapshot and daily-only initialization normalization.
- `packages/web/src/game/events.ts` — `pickPing` only; preserve plan 002's `pickEvent` implementation.
- `packages/web/src/game/__tests__/daily.test.ts` — create the regression file.
- `packages/web/src/routes/index.tsx` — one replay Button, captured daily seed, existing start-path integration.
- `docs/RE_LIFE_PLAN_01.md` — narrow G11/M5 daily behavior clarification.
- `plans/README.md` — this plan's status row only, if maintained by the executor.

**Out of scope**:
- `store/game.ts`, `store/meta.ts`, `ui/ending/Ending.tsx`: the engine is the normalization boundary and current recording guards are sufficient. Re-read those guards before wiring replay; stop if intervening changes removed them.
- `game/bot.ts`, existing private neutral fixtures, balance values, all other pickers, AI generation, server APIs and schemas.
- General title-page redesign, stats retry (plan 006), legacy picker (plan 007), save recovery, and plan 004's confirmation implementation.
- Route splitting (plan 016 keeps this Drawer in `routes/index.tsx` and is scheduled after 004/005/015).

## Git workflow

- Branch: `advisor/005-daily-run-parity-and-replay`.
- Commit per step or logical unit; short lowercase messages, for example `isolate daily run history` and `allow daily replays`.
- Do not push or open a PR without the operator's instruction. Preserve unrelated working-tree changes.

## Steps

### Step 1: Normalize daily history once in the engine

1. Run the drift check and inspect `pickEvent` first. Plan 002 must have landed: the free-pick path must consume its pool and weighted draws before AI substitution. If the old early AI branch remains, stop now rather than implementing the dependency.
2. Export `NEUTRAL_META: MetaSnapshot` from `game/engine.ts` with exactly `{ runs: 0, lastRun: null, legacy: [], regretsResolved: 0 }`. Keep it in the game layer; do not add a store dependency or new module just for the constant.
3. Set `s.meta` to `structuredClone(opts.daily ? NEUTRAL_META : meta)`. Change the talent eligibility check to `s.meta.runs`, not the incoming argument. All subsequent setup must read the effective snapshot. Retain existing `applyLegacy(s)` and `pickRegrets(s)` calls.
4. Recheck all meta consumers in the table above. Do not add per-consumer daily special cases. Daily legacy, senior scenes, history inheritance, deja-vu events/talent and `loop_awake` are intentionally absent; neutral regrets and ordinary graduation remain supported.
5. Create `daily.test.ts`, importing `describe/expect/test` from `vite-plus/test` as in existing engine tests. Put `initial state` in the initialization test names for the focused command below. Import and reuse `NEUTRAL_META` rather than adding another private empty fixture.
6. Construct a typed veteran `MetaSnapshot` with `runs: 4`, `regretsResolved: 8`, a valid `LastRun` (all required fields are in `game/types.ts`), and money/talent/attribute legacy picks. Use a valid talent such as `wenyi` and money `3000`; no casts masking invalid content IDs.
7. For one fixed `daily-YYYYMMDD` seed, compare `newRun` with neutral and veteran meta via `toEqual` on the **whole initial state**. Use identical `runId` and `aiEnabled` options. Assert neutral stored meta, no inherited talents, no `deja_vu` option, two regrets, and equal RNG. For the same fixed ordinary seed with `daily: false`, assert that the two whole states differ and veteran meta/legacy are retained.
8. Assert neither input snapshot nor `NEUTRAL_META` is mutated; stored snapshots and their `legacy` arrays must be independent clones. Also advance one AI-disabled daily with `playUntil(state, "random", "ending")` in a separate test and require an ending dossier. This is one run, not another balance simulation.

**Verify**: `pnpm --filter @relife/web exec vp test run src/game/__tests__/daily.test.ts -t 'initial state'` → initialization tests pass. A neutral-run completion failure is a STOP condition, not a reason to weaken meta normalization.

### Step 2: Preserve ping draws before AI substitution and test both pickers

1. Rewrite only `pickPing`'s selection order. Always draw `random(s, "events") < BALANCE.events.pingChance`. If it passes, build the same eligible ping pool and, when nonempty, take the same weighted draw as today. Then check the unchanged AI eligibility (`sem >= 1`, AI enabled, ready ping, not used); replace the selected authored ping with AI and set `usedPing`.
2. AI substitution must happen even when the chance draw fails or no authored ping was selected. This preserves the existing guarantee that a ready AI ping appears once per semester. Do not gate AI behind the chance, reroll the chance, consume another stream, or remove `usedPing` protection. Keep phase/event/boolean handling after selection unchanged.
3. Add two parameterized ping parity cases in `daily.test.ts`: chance-pass and chance-fail. Use `newRun(..., { daily: true, aiEnabled: true })`, `sem = 1`, `turn = 1`; clone it, inject a minimal valid `EventDef` with `kind: "ping"` and `pool: "ping"` into only one via `reduce(..., { t: "aiContent", sem: 1, ping })`, then call `pickPing` on each.
4. Select deterministic fixture seeds by scanning a bounded list (for example 128 `daily-ping-<index>` seeds) and probing `random` on disposable clones only. Require finding both pass and fail; do not silently skip a branch. The original test states must retain their unadvanced RNG until their picker calls.
5. Assert injection itself leaves RNG equal, the two complete `rng` objects remain equal after each picker, and the AI result appears with `usedPing === true` in both chance cases. With a known nonempty eligible authored pool, also assert one event-stream draw for chance-fail and two for chance-pass by advancing a separate expected RNG clone. A second `pickPing` must not select the already-used AI ping; compare it with an equivalent used-AI clone that has no injected ping.
6. Add `pickEvent` parity coverage without changing its code. Use `sem = 1`, `turn = 1`, `forcedQueue = []`, no active NPC arc progress, and identical clones. Inject a minimal scene through `aiContent` only on one copy, call `pickEvent` on both, and compare every RNG stream. Sweep a fixed bounded seed list (for example 128) and require at least one actual AI substitution; this avoids a test that passes only because all draws chose another pool under plan 002. Never assert the two picked events themselves are equal.
7. Include an AI-disabled ping case: injected content is ignored, `usedPing` stays false/absent, and normal selection/RNG matches the uninjected clone. All fixtures are local; no network mocks or AI requests.

**Verify**: `pnpm --filter @relife/web exec vp test run src/game/__tests__/daily.test.ts src/game/__tests__/events.test.ts` → both files pass, including the neutral completion test and both AI-presence parity tests. If `pickEvent` parity fails because the old early branch remains, stop and report plan 002 missing/incomplete; do not patch it here.

### Step 3: Add the completed-daily replay action without changing counting

1. Read `TitlePage`, `Ending.record`, and `useMeta.recordRun` live before editing. Confirm the two recording guards in Current state still exist. Keep the replay run marked daily, with a fresh UUID generated by the existing store start action.
2. On opening a completed daily Drawer, capture that completed day's exact seed alongside Drawer state. Do not recompute the replay seed later in the click or confirmation callback: an open Drawer or confirmation can cross UTC+8 midnight. The captured seed must correspond to the existing `meta.dailyDone` entry shown in that Drawer and must ignore any `?seed=` override.
3. Add exactly one existing `Button` labeled 「再走一遍」 inside the completed-daily Drawer, after the distribution/loading/error region, with no secondary label or explanatory caption. Keep it available while statistics load or fail; replay is local and must not depend on the stats request.
4. Start the captured seed with `daily: true` through the title page's common start path, then navigate to `/play`. Close the distribution Drawer when handing off the replay start so it cannot cover a confirmation dialog. Do not create a second direct `start`/navigate path bypassing existing safeguards.
5. If plan 004 has landed, call its `requestStart({ seed: completedSeedCapturedAtDrawerOpen, daily: true })` with the existing `{ seed: string; daily: boolean }` intent descriptor. Its pending-intent guard applies when `saved && saved.phase !== "ending"`; retain that policy. Cancellation must leave the saved run and storage untouched; confirmation must start the captured seed, not generate a new one. Without plan 004, extend `enter` minimally to accept an explicit seed for replay while preserving current regular/daily starts; do not implement confirmation here.
6. Do **not** set the replay run's `daily` flag false, clear `dailyDone`, invent a replay flag, or change the server protocol. The existing `firstDaily` guard sends `daily: false` for a previously recorded date; `recordRun` retains the original entry. Existing all-time recording remains unchanged. A missing guard is a STOP condition requiring scope review, not permission to modify unrelated submission code.

**Verify**: `pnpm exec vp lint` → exit 0, no added warnings/errors. Run the manual replay script in Test plan against `pnpm web:dev` / `pnpm server:dev` → the replay uses the completed seed and neutral meta, its submission has `daily: false`, and its original daily result remains unchanged.

### Step 4: Clarify the spec and run the final gates

1. Update only the G11 daily bullet and M5 completed-title-page description in `docs/RE_LIFE_PLAN_01.md`. Record that daily runs ignore personal legacy/previous-run/deja-vu history, retain seeded generic regrets, and expose 「再走一遍」 after completion. Retain M5's explicit first-daily versus replay submission distinction. Process changed Chinese through `humanizer-zh`; preserve the document's existing voice and add no UI caption.
2. Format only touched files with the command above; avoid whole-spec formatting churn. Update the index status only after all gates and the manual checks pass.
3. Run the fast web lane, then `pnpm web:test` once, then lint and format check. The simulation passes `daily: false` and disables AI, so its outcomes/balance expectations must remain unchanged. Do not tune balance or relax simulation thresholds to accommodate failures.

**Verify**: `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` and `pnpm web:test` and `pnpm exec vp lint` and `pnpm exec vp fmt --check` → all tests pass, no lint errors/new warnings, no unexpected formatting failures. Inspect changed paths with `git diff --name-only` → only scoped files and this plan's index row are changed, apart from pre-existing operator changes.

## Test plan

- Initialization: deep-equal whole daily states from different personal histories; differing ordinary states; neutral/input clone isolation; no legacy or `deja_vu` offers; two seeded regrets.
- Completion: one AI-disabled neutral daily reaches `ending` and produces a dossier using real reducer actions and the existing bot.
- Picker regression: AI injection does not advance RNG; AI-ready and AI-absent clones finish `pickPing` and `pickEvent` with equal full RNG objects. Cover ping chance pass/fail, once-only AI use, AI disabled, and actual scene substitution under plan 002.
- Structural exemplar: `events.test.ts` test “AI injection never advances any RNG stream”; extend the assertion across actual picker calls rather than rewriting that existing test here.
- Required automated gates: new daily file, fast web lane, full web lane once, lint/type-check, format check. No installs, balance edits or server test changes.

Manual replay script (use a disposable browser profile; do not erase a real player's data):

1. Start the dev app and API. Open DevTools Network with preserved requests and Application/localStorage. Note today's UTC+8 daily seed. With no completion today, start 「今日新生」, select any offered choices or use 「自动毕业」, finish the recap, and open the ending. Verify the first new `stats.submit` request has `daily: true`. Save today's `relife.meta.v1.dailyDone` value and the run ID.
2. Return to `/`; click today's ending sticker. Verify first ending/distribution remain visible and exactly one 「再走一遍」 Button exists, without a caption. Test it once with the stats request failing/blocked: the Button must still work. Restore the API before completion.
3. Click replay. Inspect `relife.run.v1`: same `daily-YYYYMMDD` seed, `daily: true`, new run ID, and neutral `meta` with zero runs/no last run/no legacy/zero resolved regrets. A `?seed=other` URL must not override the replay seed.
4. Finish the replay with 「自动毕业」 and the recap. Inspect the new submission: `daily: false`. Read `dailyDone` again: today's entry still equals the saved first result. Reload the ending once: its run ID must not be counted twice locally.
5. If plan 004 is installed, start an ordinary run and leave it unfinished, then return to title, open the completed daily Drawer, and replay. Verify confirmation opens without a stacked Drawer; cancel preserves the saved run exactly, and confirm starts the captured daily seed. An ending-phase save does not require confirmation under plan 004. Ordinary start, unfinished daily start, and continue must retain their previous behavior.
6. Check the midnight edge by opening the completed Drawer before UTC+8 rollover (or advance the browser clock in the disposable environment), then confirming replay after rollover. It must retain the completed day's seed and submit `daily: false`, not become a new day's first attempt. Check Button focus/keyboard activation and no overflow at phone width and desktop width.

## Done criteria

- [ ] `NEUTRAL_META` is exported and reused; `newRun` ignores passed history only for daily runs, including talent eligibility.
- [ ] `daily.test.ts` passes whole-state daily/non-daily cases, clone isolation, neutral completion, and AI-ready versus AI-absent RNG parity for both pickers.
- [ ] `pickPing` consumes the same chance/conditional weighted draws with or without ready AI, while still showing a ready AI ping once per semester.
- [ ] Completed daily Drawer contains one 「再走一遍」 Button; replay uses the captured daily seed and existing start safeguards, including plan 004 when present.
- [ ] Manual request evidence shows first submission `daily: true`, replay submission `daily: false`, fresh run IDs and unchanged `meta.dailyDone` first result.
- [ ] Fast lane and full `pnpm web:test` pass without balance or non-daily simulation changes; lint adds no errors/warnings; format check has no unexpected failures.
- [ ] G11/M5 docs agree with neutral daily history and replay behavior; no out-of-scope implementation files changed; index row updated if executor-owned.

## STOP conditions

Stop and report; do not improvise if:

- Plan 002 has not landed: `pickEvent` still contains the early-return/early-selection AI branch before its weighted free-pick draws. Its parity regression will fail; do not repair `pickEvent` in this plan.
- Any run-time `s.meta`/`state.meta` read makes a neutral daily impossible to finish. Excluding `loop_awake` and history-only content is intentional, not a failure to finish.
- Unexplained drift contradicts Current state outside the documented plan 002/004 integration points, or a change requires another source/test file.
- Live recording code no longer guards the first daily result before submission, or can overwrite an existing `dailyDone` entry; report the missing guard and request scope expansion.
- The required fix would skip the chance draw, gate the AI ping on chance success, set replay runs to ordinary mode, or alter balance/simulation expectations.
- A verification fails twice after a reasonable scoped correction. Report the command and actual failure; do not weaken tests or suppress errors.

## Maintenance notes

- Normalize history in `newRun` before any history-dependent initialization. Future daily callers must not have to remember special store behavior.
- Review picker changes for draw-count parity, not equal AI/authored text. Ready AI substitutes after normal random selection; content readiness must never move an RNG stream.
- `RunState.daily` and the network submission's `daily` field serve different purposes. Preserve engine daily rules on replay while existing recording guards reserve the daily aggregate for the first result.
- Keep plan 002's picker tests intact. Plan 004 owns overwrite confirmation; plan 006 owns submission retry; plan 016 owns route/module splitting. This plan does not change those contracts.
