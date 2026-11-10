# Plan 022: Give every new daily run one shared campus-calendar rule

> **Executor instructions**: Follow this plan step by step. Run every verification
> command and confirm the expected result before moving on. If a STOP condition
> occurs, stop and report; do not improvise. Update this plan's status row in
> `plans/README.md` when done, unless your dispatcher maintains the index.
>
> **Drift check (run first)**: `git diff --stat 20339ff..HEAD -- packages/web/src/content/mutators.ts packages/web/src/game/types.ts packages/web/src/game/balance.ts packages/web/src/game/mods.ts packages/web/src/game/engine.ts packages/web/src/game/bot.ts packages/web/src/store/persist.ts packages/web/src/routes/index.tsx packages/web/src/ui/shell/Shell.tsx packages/web/src/game/__tests__/mutators.test.ts packages/web/src/game/__tests__/mutators-persist.test.ts packages/web/src/game/__tests__/sim.test.ts docs/CONTEXT.md plans/README.md`
> Compare changed files with the Current state below. Plan 005's documented daily
> parity changes and the optional integrations named below are expected drift;
> verify their contracts before adapting insertion points. Any unexplained
> behavioral mismatch is a STOP condition. Do not revert prerequisite changes.

## Status

- **Priority**: P3
- **Effort**: M
- **Risk**: MED
- **Depends on**: `plans/005-daily-run-parity-and-replay.md` (required);
  `plans/019-dorm-items-money-sink.md` (optional; shares `mods(s)`)
- **Category**: direction
- **Planned at**: commit `20339ff`, 2026-11-10

## Why this matters

Today's daily run has a shared seed but no shared rule worth discussing. A small
calendar rule gives players a reason to arrange the timetable differently and
compare decisions, not just endings. It must not turn the daily into a difficulty
setting, grant veteran-player advantages, or alter normal runs.

**Player rule:** Everyone starting today's daily sees the same campus-calendar
sticker and name before entering. That rule stays active for the whole eight-semester
run, nudging a particular timetable choice while imposing a small trade-off.
Normal runs have no calendar rule.

## Current state

- `packages/web/src/lib/date.ts:1–11` derives the day in UTC+8, independent of the
  browser timezone. Its public seed function is:
  ```ts
  export function dailySeed(date: Date = new Date()): string {
    return `daily-${shanghaiDate(date)}`;
  }
  ```
- `packages/web/src/routes/index.tsx:73–76` starts via `start(daily ? dailySeed() : (seed ?? crypto.randomUUID().slice(0, 8)), daily)`.
  The daily button is at lines 117–122; the completed drawer starts at line 150.
- `packages/web/src/game/engine.ts:40–51` creates state with these fields:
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
  It still consults `meta.runs` (lines 126–129) and calls `applyLegacy(s)` (line 142).
  Plan 005 must fix daily parity before this feature.
- `packages/web/src/game/types.ts:530–535` calls the existing union **`Mod`**, not `ModDef`:
  ```ts
  export type Mod =
    | { k: "startAttr"; attr: AttrId; add: number }
    | { k: "cardGainMul"; attr: AttrId | "money"; mul: number; tag?: CardTag }
    | { k: "tagBonus"; tag: CardTag; effects: Effect[] }
    | { k: "slotBonus"; slot: SlotId; add: number }
    | { k: "nightFree" }
  ```
- `packages/web/src/game/mods.ts:1–5` currently has only the talent source:
  ```ts
  import { TALENTS } from "../content/talents";
  import type { Mod, RunState } from "./types";
  export function mods(s: RunState): Mod[] {
    return s.talents.flatMap((id) => TALENTS[id].mods);
  }
  ```
  `game/board.ts:169–175` appends tag bonuses after base transformations and applies
  slot bonuses only to the first positive attribute. Lines 247–253 also apply
  slot bonuses to awake attended classes. `cardPreview` (lines 180–196) returns
  `Delta[]`, cloning state without consuming live RNG; reuse this interpreter.
- `packages/web/src/game/rng.ts:12–23` exports `xmur3(str): () => number`, returning unsigned 32-bit values without a RunState.
- `packages/web/src/game/types.ts:738–745` has seed/daily/meta but no calendar field.
  `store/persist.ts:34–51` validates version/basic shape then returns state; insert defaults before that return. Storage version is 1.
- `packages/web/src/game/bot.ts:107–121,156–212` ranks raw effects, fit, then non-night slots.
  Slacker prefers rest/game/fun and skips early class; grinder prefers study/track;
  random picks legal forward actions uniformly. `playUntil` (lines 376–404) throws on rejected actions or its 2,000-action cap.
- `packages/web/src/game/__tests__/sim.test.ts:39–48` uses `{ daily: false, aiEnabled: false }`.
  Lines 93–134 gate diversity, GPA, failures, breakdowns, combos and completion.
- `packages/web/src/game/balance.ts:119–135,154–174` owns starting values, bounds, and timetable tuning.
  `content/cards.ts:16–96` supplies base study/rest/sport/social/work cards; no rare unlock is necessary.
- `content/stickers.gen.ts:2` verifies `megaphone`, `money-bag`, `flexed-biceps`, `handshake`, `bed`, `books`, `compass`. Do not regenerate stickers or create art.
- `ui/shell/Shell.tsx:179–205` renders the header before status rows;
  `ui/primitives/Tooltip.tsx:9–55` handles focus/hover/touch long-press.
  `ui/ending/DailyBar.tsx:6–16` only presents date-scoped distributions; leave it alone.
- `AGENTS.md:3–7` requires humanizer-zh, Base UI + Tailwind, and says
  “Avoid unnecessary secondary labels and descriptions. Let the layout do the
  explaining.” `DESIGN.md:256–264` describes warm paper, quiet chrome, decorative
  stickers, and blue reserved for actions. Reuse existing primitives and tokens.
  `content/STYLE.md:3–10` requires humanizer-zh and concrete, player-directed copy.

## Commands you will need

Run from the repo root. No dependency installation is needed.

| Purpose | Command | Expected on success |
|---|---|---|
| Feature tests | `pnpm --filter @relife/web exec vp test run src/game/__tests__/mutators.test.ts src/game/__tests__/mutators-persist.test.ts` | all pass |
| Fast regression lane | `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` | all pass, including plan 005 parity/replay tests |
| Balance simulation | `pnpm web:test` | all tests pass; existing full suite costs about 215 s before these additions |
| Simulation-only alternative | `pnpm web:test:sim` | use only if plan 001 added it; all simulation gates pass |
| Lint/type check | `pnpm exec vp lint` | zero errors; no new warnings (HEAD baseline: 59) |
| Format touched files | `pnpm exec vp fmt <touched-paths>` | exit 0 |
| Format check | `pnpm exec vp fmt --check` | exit 0 after plan 001; otherwise only known `docs/RE_LIFE_PLAN_01.md` failure |
| Build | `pnpm web:build` | exit 0 |
| Interactive UI | `pnpm web:dev` | Vite serves the existing application |

## Suggested executor toolkit

- Read the `humanizer-zh` skill before finalizing any Chinese name or tooltip.
  Every Chinese string proposed below is **draft player-facing copy**.
- Use `design-taste-frontend`, `DESIGN.md`, and existing Button/Drawer/Sticker/
  Tooltip primitives. This is an addition to the existing game, not a redesign.

## Scope

**In scope** (only these implementation files, plus the index status row):
- Create `packages/web/src/content/mutators.ts`.
- Modify `packages/web/src/game/{types,balance,mods,engine,bot}.ts`.
- Modify `packages/web/src/store/persist.ts`.
- Modify `packages/web/src/routes/index.tsx` and `packages/web/src/ui/shell/Shell.tsx`.
- Create `packages/web/src/game/__tests__/mutators.test.ts` and
  `packages/web/src/game/__tests__/mutators-persist.test.ts`.
- Modify `packages/web/src/game/__tests__/sim.test.ts` and `docs/CONTEXT.md`.
- Update this row in `plans/README.md` only when dispatched to maintain it.

**Out of scope:** server code, date/seed format, stats payloads, DailyBar, new
modifier kinds, additional RunState fields, new art, other balance constants,
normal-run policy changes, new difficulty/reward systems, and implementation of
plans 005/019. If plan 016 moved the title into another file, obtain a scope
amendment before editing it; do not re-create title logic in the route wrapper.

## Git workflow

- Branch: `advisor/022-daily-mutator`.
- Commit per logical step; use short lowercase messages, e.g. `add daily rules`.
- Do not push or open a PR unless the operator instructs it.

## Steps

### Step 1: Establish the deterministic catalog and tuning contract

First confirm plan 005's daily initial-state equality and replay tests exist and
pass in the fast lane. They must compare materially different meta snapshots,
not merely two empty metas. STOP if that prerequisite is absent.

Create `content/mutators.ts` with these exact public shapes:
```ts
import type { Mod, StickerId } from "../game/types";
export type MutatorId =
  | "rollcall" | "subsidy" | "fitness" | "social" | "rest" | "library" | "weekend";
export interface MutatorDef {
  id: MutatorId;
  name: string;
  sticker: StickerId;
  mods: Mod[];
}
```
Export `MUTATOR_IDS` in that explicit seven-ID order, `MUTATORS` as
`Record<MutatorId, MutatorDef>`, and pure `mutatorFor(seed: string): MutatorId`.
The selection is exactly `MUTATOR_IDS[xmur3(seed)() % MUTATOR_IDS.length]!`.
Do not call `random`, accept a state, inspect meta, or hash a local timezone date.
Keep this order stable because it is part of the daily seed mapping.

Add `BALANCE.mutators = { slotShift: 1, tagAttr: 1, tagStress: 1, workMul: 1.1 }`.
Every numeric gameplay literal in the following table must reference that object:

| ID / draft name | Existing sticker | Existing mods, in order | Timetable trade-off / draft tooltip |
|---|---|---|---|
| rollcall / 点名周 | megaphone | `slotBonus(zao8,+slotShift)`, `slotBonus(night,-slotShift)` | Early class/cards gain one primary attribute; night cards lose one. “早八主属性多一点，夜间少一点。” |
| subsidy / 补贴到账 | money-bag | `cardGainMul(money,workMul,tag:work)`, `tagBonus(work,[stress:+tagStress])` | More work cards earn 10% more but add stress. “打工收入多一成，每张打工牌多一点压力。” |
| fitness / 体测月 | flexed-biceps | `tagBonus(sport,[attr:tipo,+tagAttr; stress:+tagStress])` | Spend slots on sport for more fitness, with less relaxation. “运动牌多一点体魄，也多一点压力。” |
| social / 联谊周 | handshake | `tagBonus(social,[attr:renyuan,+tagAttr; stress:+tagStress])` | Social cards gain more people skills but cost a little calm. “社交牌多一点人缘，也多一点压力。” |
| rest / 休整周 | bed | `tagBonus(rest,[attr:linggan,+tagAttr; stress:+tagStress])` | Rest also builds inspiration, but relieves one less stress. “休息牌多一点灵感，少缓解一点压力。” |
| library / 开馆周 | books | `tagBonus(study,[attr:xueshi,+tagAttr; stress:+tagStress])` | More study slots yield knowledge and extra stress. “学习牌多一点学识，也多一点压力。” |
| weekend / 周末采风 | compass | `slotBonus(weekend,+slotShift)`, `slotBonus(pm,-slotShift)` | Move attribute cards to weekends at the expense of afternoon gains. “周末主属性多一点，下午少一点。” |

These are whole-run themes, not actual semester/month transitions. Slot bonuses
also affect awake attended classes; mention this in finalized rule copy without
claiming that every card has a primary attribute. A rest card with no positive
attribute gets no slot bonus. All rules have a positive and negative component.
Keep tooltip copy in a separate `Record<MutatorId, string>` in the same catalog
so `MutatorDef` retains the required four fields; wording must match tuned values.

Add catalog/hash tests now: exactly seven IDs, all definitions well-typed,
repeatability, fixed expected ID for a fixed seed, and all seven observed in 60
consecutive UTC+8 daily seeds beginning 2026-11-10. Use fixed UTC timestamps and
`dailySeed`; never use the test runner's current clock.

**Verify**: `pnpm --filter @relife/web exec vp test run src/game/__tests__/mutators.test.ts` → catalog/hash tests pass; `pnpm exec vp lint` → no errors/new warnings.

### Step 2: Connect state, modifiers, and old-save defaults without RNG drift

Add the single field `mutator: MutatorId | null` to `RunState`, using a type-only
import from the catalog. In `newRun` set `mutator: opts.daily ? mutatorFor(seed) : null`.
Do not consume a game RNG draw or alter the post-plan-005 daily meta handling.

Extend `mods(s)` to append `MUTATORS[s.mutator].mods` when non-null. Preserve
all existing sources and their order, including item modifiers if plan 019 landed;
append the daily source after them. Keep sumMod/mulMod/hasMod as the sole helpers.

In `readRun`, after existing validation, default an **absent** field to
`run.daily ? mutatorFor(run.seed) : null`. Do not increment STORAGE_VERSION, drop
an otherwise valid save, reinitialize a run, or replace a valid persisted ID with
today's rule. This explicitly activates the seed's rule on first load of a
pre-feature daily save, even mid-run; never choose it from the current date.
A pre-feature normal save remains rule-free. Retain explicit null and existing
valid IDs on read; no generic persistence rewrite is part of this feature.

Add persistence tests using a minimal in-memory localStorage stub and restore the
original global after each test; follow plan 014's pattern if it exists without
changing its files. Round-trip a current run; remove the field from serialized
normal and daily runs; assert the defaults, remaining state, and RNG are intact.
Test a saved daily seed from another date keeps that seed's rule on reload.

Add tests for daily versus normal initialization (including a normal run with a
`daily-...` seed), repeated calls, unchanged initial RNG versus the corresponding
normal seed, and the plan-005 two-meta equality including the new field. In a
controlled non-capped empty board fixture, compare `cardPreview` for `run` with
fitness versus null: tipo delta increases by tagAttr and stress by tagStress;
assert neither preview changes input state/RNG. Use the `mods.test.ts` fixture
pattern, not test-only modifications to the global catalog.

**Verify**: run the Feature tests command, then the Fast regression lane → all pass, including old saves and plan 005 parity/replay.

### Step 3: Make existing bot personalities see the visible rule

Preserve every null-mutator decision path exactly so the existing non-daily
simulation's distribution is not changed by this plan.
For a non-null rule only, compute candidate placement values via
`cardPreview(state, card.id, action.slot)`. It returns deltas (`{key,value}` or
`{npc,value}`), not Effects; sum the relevant keys without unsafe casts.
Use these deltas in place of raw effects for the existing knowledge/progress/
stress rank components and the slacker non-positive-stress eligibility check.
Retain each policy's identity and independent policy RNG:
- **random:** unchanged uniform legal forward actions; it is not rule-aware.
- **grinder:** study/track priority first, then previewed track and knowledge gains,
  then relief; slot bonuses can break placement ties. Do not optimize for endings.
- **slacker:** still skips early classes, prioritizes rest/game/fun, and then
  previewed relief. It can accept a rest rule's smaller relief; do not force work
  merely because the subsidy makes it profitable.
Keep existing fit/non-night tie breakers after visible values. Do not probe reducer
outcomes, hidden checks, ending tables, or mutate board/RNG while ranking.
Add deterministic replay/unchanged-input tests for playUntil with a mutator.

**Verify**: Feature tests and Fast regression lane → all pass; existing normal-run bot tests retain their expectations.

### Step 4: Expose the same rule before and during play

In the title component derive `todaySeed = dailySeed()` once per render and use
`MUTATORS[mutatorFor(todaySeed)]` for the daily entry and daily drawer. Pass that
same seed to the existing daily start/confirmation flow; never derive a rule by
starting a throwaway run. Keep plan 004's overwrite confirmation intact if landed.
Show the rule's sticker plus name on the daily button in both completion states;
retain the completed ending in the drawer, not as a replacement for the rule.
If the current multi-column button grid is too narrow, let the daily entry span
its full row rather than hiding/truncating the name or adding tiny labels.

In Shell render exactly one small sticker/name chip for `run.mutator !== null`,
using the **saved ID**, never today's date. Put it in a wrapping header row so it
is visible on narrow screens and not duplicated by the profile drawer. Reuse
quiet existing tokens, 20–24px Sticker, and Tooltip for the rule sentence; use a
focusable trigger with a clear accessible name and preserve touch long-press.
No always-visible rule paragraph, extra “今日规则” label, new artwork, or new
primitive. No chip for normal runs. Pass all draft Chinese through humanizer-zh.

Update `docs/CONTEXT.md` with a short description of the shared calendar rule,
normal-run exclusion, UTC+8 seed mapping, and legacy-daily first-load behavior.
Do not alter server stats or ending distribution payloads.

**Verify**: `pnpm web:build` → exit 0; `pnpm web:dev` → manually check title/drawer/shell at 390px and 1024px: matching name/sticker, keyboard/touch tooltip, no overflow, no normal-run chip, saved yesterday run keeps its rule. Record these checks.

### Step 5: Gate completion and bounded balance with real-action simulations

Add **one lifecycle matrix test** to `mutators.test.ts`: seven IDs × three policies
× 3 deterministic seeds = 63 runs. A full bot run costs about 18 ms, so this adds
roughly one second to the fast lane; do not raise the seed count here (the
20-seed cohorts below live in the simulation file, which is the slow lane).
For each seed create a real daily state
with AI disabled, then override only its mutator ID in the test to exercise the
whole catalog independent of the date hash. Use `playUntil(...,"ending")` and
require a dossier. Do not catch bot errors, raise its cap, or bypass reducer
phases. Set an explicit test timeout of 20 seconds rather than relying on the default.

Add a separate daily-rule describe block in `sim.test.ts`; do not change the
existing 4,000-per-policy non-daily cohort or its six assertions. Use the same
20 fixed seeds for each ID/policy. Compare each rule cohort with a matched
null-mutator clone of each initial daily state; cache the 60 null baselines,
not 420 duplicate baselines. Both runs have identical intake/meta/RNG and AI off.
Put these measurement constants in `BALANCE.mutatorSim`:
`{ seeds: 20, maxMedianGpaDelta: 0.45, maxFailureRateDelta: 0.25, maxBreakdownRateDelta: 0.25 }`.
For **each mutator and each policy**, require 100% ending completion, absolute
median GPA difference ≤0.45, failed-run-rate difference ≤25 percentage points,
and breakdown-run-rate difference ≤25 points versus its matched null cohort.
Measure failure/breakdown from state counters as the existing simulation does.
Print the per-rule/policy metrics for diagnosis. These are initial acceptance
targets, not claims of already measured balance. If a target fails, tune only
BALANCE.mutators values and update truthful tooltip wording; do not weaken the
target, alter unrelated balance, or special-case simulation inputs.

Format only touched files. Run final checks once all implementation is complete.

**Verify**: Feature tests → all 63 lifecycle runs finish; `pnpm web:test` (or `pnpm web:test:sim` after plan 001, plus the fast lane) → existing and new balance gates pass; `pnpm exec vp lint`, Format check, and `pnpm web:build` → expectations in the command table hold.

## Test plan

- Model pure tests after `rng.test.ts` and observable effects after `mods.test.ts`.
- Catalog: stable hash, known vector, explicit order, all seven in 60 fixed dates.
- Initialization: daily gets its rule, normal gets null regardless of seed spelling;
  no new RNG draws; different metas still yield identical daily initial state.
- Save reading: missing-field defaults, explicit null, saved ID retention, old date,
  JSON round-trip, unchanged RNG and all unrelated state.
- Preview: real fitness rule changes sport deltas as specified, without mutation.
- Bots: all 63 lifecycle combinations (and, in the simulation lane, all 420 cohort runs) reach ending with no rejected action/cap overflow;
  deterministic actions preserve input; normal paths retain current behavior.
- Simulation: paired 20-seed measurements for every rule/policy meet all bounds,
  and the existing 12,000-run normal simulation remains green.
- Manual UI evidence: daily entry before/after completion, matching drawer and shell,
  old saved daily, normal run, keyboard/touch tooltip, narrow and wide layouts.

## Done criteria

- [ ] Exactly seven existing-kind rules exist; all tunables are in BALANCE.
- [ ] Daily selection is pure, seed-based, deterministic, and consumes no game RNG.
- [ ] Plan 005 parity/replay tests, persistence regressions, and the 63 lifecycle cases pass.
- [ ] Paired simulation metrics meet every stated bound; existing sim gates pass.
- [ ] Daily button/drawer and shell show the rule; normal runs show no chip.
- [ ] Chinese copy passed humanizer-zh; UI follows DESIGN.md and existing primitives.
- [ ] Lint/build pass and format check matches the documented baseline.
- [ ] `docs/CONTEXT.md` documents behavior; only scoped files changed; index row updated if assigned.

## STOP conditions

Stop and report, without improvising, if:
- Plan 005 has not landed or daily initial states still differ across player metas.
- A proposed rule requires a new `Mod` kind, board interpreter change,
  server change, or hidden per-player state to work.
- In-scope code has unexplained drift, or title extraction requires an unapproved file.
- Required item modifiers from plan 019 cannot be preserved in the shared hook.
- A reasonable fix attempt fails the same verification twice, or bounded tuning
  cannot meet the explicit balance targets without erasing the rules' trade-offs.
- Implementation needs to alter normal policy behavior, relax existing simulation
  assertions, increase ACTION_CAP, or discard otherwise valid old saves.

## Maintenance notes

The ID order and hash expression are replay contracts: do not reorder them as a
cosmetic cleanup. A rule is selected at creation and persisted; reloading tomorrow
must not select tomorrow's rule. Changes to rule numbers can affect resumed daily
runs, so coordinate balance releases rather than silently rotating old IDs.
Review slot-bonus class behavior and tag-bonus post-transform semantics carefully.
The first-read activation for pre-feature daily saves is intentional and documented;
no additional versioning/reward/statistics system is introduced here.
