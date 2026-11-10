# Plan 019: Make savings buy permanent dorm upgrades

> **Executor instructions**: Follow this plan step by step. Run every verification
> command and confirm its expected result before continuing. If a STOP condition
> occurs, stop and report; do not improvise. Update this plan's status row in
> `plans/README.md` when finished, unless the reviewer maintains the index.
>
> **Drift check (run first)**: `git diff --stat 20339ff..HEAD -- packages/web/src/game/types.ts packages/web/src/game/balance.ts packages/web/src/game/mods.ts packages/web/src/game/breaks.ts packages/web/src/game/engine.ts packages/web/src/game/bot.ts packages/web/src/game/__tests__/items.test.ts packages/web/src/game/__tests__/content.test.ts packages/web/src/game/__tests__/finals.test.ts packages/web/src/game/__tests__/mods.test.ts packages/web/src/game/__tests__/sim.test.ts packages/web/src/content/items.ts packages/web/src/content/index.ts packages/web/src/content/stickers.gen.ts packages/web/scripts/stickers.ts packages/web/src/store/persist.ts packages/web/src/store/__tests__/persist.test.ts packages/web/src/ui/stage/Break.tsx packages/web/src/ui/shell/Shell.tsx docs/CONTEXT.md`
> Compare changed files against the Current state excerpts before proceeding.
> Expected dependency changes are not automatically blockers: reconcile plan 001's
> test commands and plans 008/014's persistence changes; stop on incompatible behavior.

## Status

- **Priority**: P2
- **Effort**: M
- **Risk**: MED
- **Depends on**: plans/001-fast-test-lane-and-root-gate.md
- **Category**: direction
- **Planned at**: commit `20339ff`, 2026-11-10

## Why this matters

Measured with the repo's own bots (1,500 runs per policy, at the planned commit): median graduation savings of
13k–33k, with the save regret completed in 82–100% of runs. Money rarely asks the
player to give something up. Permanent dorm upgrades turn surplus cash into a
choice between a useful rule change and keeping a financial cushion.

**Player rule:** At each break between semesters, three dorm items appear on a
shelf. Buy any you can afford, and their rule changes stay until graduation;
bought items remain as stickers on your desk. You can leave without buying anything.

## Current state

- `packages/web/src/game/types.ts:530-558` calls the existing 28-kind union **`Mod`**,
  not `ModDef`; use `Mod[]` without an alias or union rename. `TalentDef.mods` uses it
  at lines 439–446. `RunState.talents` is at lines 758–759; there is no owned-item field.
- `packages/web/src/game/mods.ts:1-5` is the single aggregation hook:
  ```ts
  import { TALENTS } from "../content/talents";
  import type { Mod, RunState } from "./types";
  export function mods(s: RunState): Mod[] {
    return s.talents.flatMap((id) => TALENTS[id].mods);
  }
  ```
- `packages/web/src/game/breaks.ts:17-30` prepares seven breaks, not a shop after
  semester eight. Its travel modifier loop already consumes `mods(state)`.
  `types.ts:678-682` currently defines:
  ```ts
  export interface BreakState {
    options: BreakId[];
    winter: boolean;
    result?: { id: BreakId; sub?: "mountain" | "sea" | "city"; deltas: Delta[]; text: string };
  }
  ```
- `packages/web/src/game/engine.ts:346-351` dispatches `pickBreak` through a boolean
  helper and returns the original state for illegal actions. `engine.ts:386-401`
  sets `saved_10000` at finals acknowledgement, **before** the shop can open:
  ```ts
  case "finalsResult":
    if (s.money >= 10000) s.flags.saved_10000 = true;
    if (s.sem === 7) {
      s.phase = "wrapped";
      s.dossier = evaluateEnding(s);
    } else {
      prepareBreak(s);
      s.phase = "break";
    }
    break;
  ```
  `game/regrets.ts:60-61` tests this historical flag, not graduation cash.
- `packages/web/src/game/board.ts:169-176` applies `tagBonus` globally to a tag and
  `slotBonus` to the primary positive attribute of any card in that slot; the latter
  also improves attended classes at lines 249–252. No modifier combines a study-tag
  condition with an evening-slot condition. No modifier removes early-slot stress.
- `packages/web/src/game/bot.ts:31-36` seeds policy entropy independently:
  ```ts
  const hash = xmur3(`${state.seed}:bot:${policy}:${state.phase}:${state.sem}:${state.turn}`);
  const rng: RngState = [hash(), hash(), hash(), hash()];
  return () => sfc32(rng);
  ```
  `playUntil` creates this generator once per invocation at lines 383–385.
  The `break` action branch at lines 337–362 currently buys nothing.
- `packages/web/src/store/persist.ts:33-52` validates storage version and a minimal
  run shape, then returns the cast `RunState`; insert compatibility defaults before
  that return. `store/game.ts:18-19` reads it on store creation. A nested
  `event.rerollBase` is another `RunState` (`types.ts:648-649`).
- `packages/web/src/content/index.ts:367-408` validates registry keys/ids and talent
  modifiers. `content/stickers.gen.ts:2` exports only a type, not a runtime list.
  All ten sticker ids proposed below were checked in that union; no new art is needed.
  `scripts/stickers.ts:128-133` writes the generated type file.
- `packages/web/src/ui/stage/Break.tsx:46-55` has the seasonal heading immediately
  followed by the existing choices/result `motion.div`. `ui/shell/Shell.tsx:90-102`
  renders talent tooltips in `Profile`; that same component serves the desktop
  sidebar and mobile drawer at lines 231–252. Add owned stickers in that talent row.
- `packages/web/src/game/__tests__/sim.test.ts:9-20,27-137` runs 4,000 seeds per
  policy (`sim-0` onward), retains the final state, prints metrics, and has six
  existing balance assertions. Do not replace this with a smaller sample.
  `__tests__/finals.test.ts:27-92` constructs a complete run literal;
  `__tests__/mods.test.ts:528-529` constructs a break literal. Both need new fields.
- `AGENTS.md:3-7` requires humanized Chinese, Base UI + Tailwind, existing design
  primitives, and “Avoid unnecessary secondary labels and descriptions. Let the
  layout do the explaining.” `DESIGN.md:254-266` specifies quiet paper surfaces,
  hairlines, blue actions and decorative stickers; lines 351–358 require 44px touch
  targets and uncropped stickers. Follow `content/STYLE.md` for player copy.

## Commands you will need

Run from the repo root. No dependency install is required.

| Purpose | Command | Expected on success |
|---|---|---|
| Fast web lane | `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` | all fast tests pass; baseline 322 |
| Item tests | `pnpm --filter @relife/web exec vp test run src/game/__tests__/items.test.ts` | all item/bot cases pass |
| Persistence tests | `pnpm --filter @relife/web exec vp test run src/store/__tests__/persist.test.ts` | all migration cases pass |
| Full simulation | `pnpm web:test` | all tests pass, about 215 s before feature |
| Simulation-only after 001 | `pnpm web:test:sim` | 12,000 runs; all balance assertions pass |
| Regenerate sticker metadata | `pnpm --filter @relife/web stickers` | existing sprite/favicon preserved; runtime ids emitted |
| Lint/type check | `pnpm exec vp lint` | exit 0; no new warnings over baseline 59 |
| Format touched files | `pnpm exec vp fmt <touched-paths>` | exit 0 |
| Format check | `pnpm exec vp fmt --check` | exit 0 after 001; only old spec failure otherwise |
| Build | `pnpm web:build` | exit 0 |
| Manual UI | `pnpm web:dev` | Vite serves app; no server needed for offline item actions |

## Suggested executor toolkit

- Use `humanizer-zh` on **every player-facing Chinese string** below; all proposed
  Chinese names, labels and rule text are drafts. Preserve their numeric meaning.
- Use `design-taste-frontend`, `DESIGN.md`, and existing `Button`, `Sticker`,
  `Tooltip` primitives. This is a game-screen addition, not a landing-page redesign.

## Scope

**In scope** (only these implementation files, plus index status metadata):
- `packages/web/src/game/{types,balance,mods,breaks,engine,bot}.ts`.
- `packages/web/src/content/items.ts` (create), `content/index.ts`,
  `content/stickers.gen.ts`, and `packages/web/scripts/stickers.ts`.
- `packages/web/src/store/persist.ts`; `store/__tests__/persist.test.ts` (create
  if absent, otherwise extend the persistence test suite from plan 014).
- `packages/web/src/game/__tests__/{items,content,finals,mods,sim}.test.ts`
  (`items.test.ts` is new; preserve the other suites).
- `packages/web/src/ui/stage/Break.tsx`, `ui/shell/Shell.tsx`.
- `docs/CONTEXT.md` for a short permanent rule note; `plans/README.md` status row.

**Out of scope:** dossier/poster/export shapes, server/daily APIs, meta progression,
new modifier kinds, new RNG streams, new artwork, card/event/talent edits, general
save-schema hardening, and all balance numbers outside the new item price tiers.
Do not change `board.ts`, `regrets.ts`, or `saved_10000` semantics to meet targets.

## Git workflow

- Branch: `advisor/019-dorm-items-money-sink`.
- Commit each step or coherent logical unit; short lowercase messages, for example
  `add dorm items` and `tune item prices`.
- Do not push or open a PR unless the operator requests it.

## Steps

### Step 1: Measure the executor's unchanged gameplay baseline

Extend only `sim.test.ts`'s `Simulation` metrics initially: collect final `state.money`,
compute the sorted even-sample median just like GPA, and count
`regretDone(state, "save")`. Print `medianGraduationMoney` and `saveRegretRate` for
all policies. The save denominator is **all 4,000 runs**, whether or not that regret
was assigned; never infer completion from current money or assigned dossiers.
Run the simulation before adding buying behavior. Record its commit, RUNS, seed
prefix, and actual grinder median in a clearly named test-local baseline constant
for the later 30% assertion; record all policy rows in the final handoff. Do not
use the 1,500-run estimates quoted in "Why this matters" as this baseline, and do not
invent a measured value.

**Verify**: `pnpm web:test:sim` (or `pnpm web:test` if unavailable) → existing six
simulation assertions pass and all three money/save metric rows are printed.

### Step 2: Add the catalog, fixed shelf, reducer action, and compatible saves

Use these exact shapes with the existing `Mod` union:
```ts
export type ItemId = "focus_headphones" | "desk_lamp" | "used_textbooks" |
  "exam_notes" | "project_keyboard" | "planner" | "ergonomic_chair" |
  "thermos" | "bed_curtain" | "gamepad";
export interface ItemDef {
  id: ItemId; name: string; sticker: StickerId; price: number; mods: Mod[];
}
// Add RunState.items: ItemId[]; BreakState.shopItems: ItemId[];
// Add Action variant: { t: "buyItem"; id: ItemId }.
```
In `BALANCE.items`, add `prices: { cheap: 2500, standard: 5000, premium: 9000 }`,
`offerCount: 3`, `botReserve: 3000`, `randomBuyChance: 0.5`, and an `effects` object
containing the catalog's numeric modifier strengths. Catalog entries reference
these constants, never duplicate their numeric literals. Only prices may be tuned.

Create `ITEMS: Record<ItemId, ItemDef>` in `content/items.ts` using this catalog:

| id | Draft name | Existing sticker | Tier | Exact existing mod |
|---|---|---|---|---|
| focus_headphones | 降噪耳机 | headphone | standard | `{ k: "tagBonus", tag: "study", effects: [{ attr: "xueshi", add: 1 }] }` |
| desk_lamp | 台灯 | light-bulb | cheap | `{ k: "slotBonus", slot: "eve", add: 1 }` |
| used_textbooks | 二手教材 | books | premium | `{ k: "cardGainMul", attr: "xueshi", tag: "study", mul: 1.05 }` |
| exam_notes | 复习笔记 | notebook | standard | `{ k: "finalsAdd", add: 1 }` |
| project_keyboard | 项目键盘 | keyboard | premium | `{ k: "tagBonus", tag: "track", effects: [{ track: 1 }] }` |
| planner | 周计划本 | calendar | standard | `{ k: "redrawAdd", add: 1 }` |
| ergonomic_chair | 靠背椅 | chair | premium | `{ k: "stressMul", mul: 0.9 }` |
| thermos | 保温杯 | teacup-without-handle | cheap | `{ k: "tagBonus", tag: "rest", effects: [{ stress: -1 }] }` |
| bed_curtain | 床帘 | bed | standard | `{ k: "nightFree" }` |
| gamepad | 游戏手柄 | joystick | cheap | `{ k: "tagBonus", tag: "game", effects: [{ stress: -1 }] }` |

Also export `ITEM_RULE_TEXT: Record<ItemId, string>` for shared shelf/sidebar
Tooltips. Draft meanings, in the same order: study cards gain one knowledge;
evening cards' primary positive attribute and attended evening classes gain one;
study-card knowledge ×1.05; finals +1; track cards progress +1; redraws +1;
positive stress gains ×0.9 with existing rounding; rest cards relieve one extra
stress; night cards avoid the slot's added stress; game cards relieve one extra
stress. Derive displayed numbers from the same constants. Do not claim the lamp
only helps study, the chair reduces existing stress, or the curtain prevents all
stress. Rules such as "study cards in the evening slot only" or "no stress from the 8 a.m. slot" cannot be expressed with existing modifier kinds;
the catalog deliberately uses existing semantics instead.

Initialize `items: []` in `newRun` and the finals test literal. Change only `mods(s)`
to append owned item mods after talent mods. Keep talent identity/list displays
(`summary.ts`, legacy selection, talent ranking) talent-only; no caller currently
maps aggregated modifiers back to talent names. Do not activate intake-only kinds
such as `startAttr` by adding purchase-time engine special cases.

In `breaks.ts` export `createShopItems(state: Pick<RunState, "seed" | "sem" | "items">): ItemId[]`.
Sort catalog ids, exclude owned items, perform a local Fisher–Yates shuffle using
`xmur3(state.seed + ":shop:" + state.sem)` → four hash words → `sfc32`, and take
`BALANCE.items.offerCount`. Never call stateful `shuffle/random/int` for this.
`prepareBreak` stores this result in `breakState.shopItems`; add `shopItems: []` to
the existing mods-test break fixture. With fewer than three unowned items, offer
all remaining; with none, offer none. **No replacement stock after a purchase.**

Export `shopOffer(state: RunState): ItemId[]` returning a copy of that fixed
snapshot (or `[]` without a break). It includes purchased entries so the UI can
show them as owned. The three entries are distinct and unowned **at break entry**.
The same seed, semester and starting ownership produce identical offers regardless
of runId, daily flag or game streams. Divergent prior purchases can change a daily
player's eligible catalog; do not promise identical shelves for different inventories.

Add `buyItem(state, id): boolean` beside `takeBreak`. Reject unless phase is `break`,
breakState exists without result, id is a real catalog entry and in the snapshot,
id is not owned, and money covers price. Deduct with `applyEffects` so `spent` stays
correct; append the item once; keep phase, shelf, options and RNG unchanged. Route
`buyItem` in `reduce` with the same original-reference rejection contract as
`pickBreak`. Repeated legal purchases are allowed until this fixed shelf is exhausted.

In `readRun`, after existing validation, normalize missing `items` to `[]`.
For a non-null breakState missing `shopItems`, use `createShopItems(run)` after
normalizing ownership. Apply those same defaults to any nested `event.rerollBase`
snapshot so an old-save reroll cannot restore a run missing items. Keep version/key
1; preserve existing valid fields and snapshots. This is compatibility, not a
rewrite of save validation; integrate with 008/014 if already landed.

Update sticker generation to emit `STICKER_IDS` as a readonly runtime array and
`StickerId = (typeof STICKER_IDS)[number]`; regenerate with the existing script.
No icons are added, and sprite/favicon content must stay unchanged. Export `ITEMS`
from `content/index.ts`. Add it to registry key/id/prose checks, and extend
`validateContent(events = EVENTS, itemDefs = Object.values(ITEMS))` with typed
`readonly ItemDef[]` input for negative tests: unique ids, sticker membership in
`STICKER_IDS`, finite positive price, and nonempty mods. Validate `tagBonus` effect
references like talent effects; do not apply event-choice money caps to shop prices.
Add item, validation and persistence tests described below before continuing.

**Verify**: `pnpm --filter @relife/web stickers` → no unknown stickers; then
`pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` and
`pnpm exec vp lint` → pass, no missing required fields or new warnings.

### Step 3: Make all three policies buy without rerolling decisions

Before the existing vacation selection in `bot.ts`'s `break` branch, inspect the
fixed shelf. `random` accepts each item with probability 0.5 and buys accepted,
affordable entries in shelf order. Recreate a **local** `policyRandom(state, policy)`
for shop decisions and consume exactly one roll for every snapshot entry, including
owned/unaffordable entries, on every action selection. This replays the same coin
per item after each purchase rather than giving rejected items another chance;
it does not advance the main policy generator or any game stream.

`grinder` buys in shelf order while keeping at least `BALANCE.items.botReserve`:
accept the first six catalog entries through their study/track, finals, evening-slot,
or redraw modifiers. `slacker` buys the last four through `stressMul < 1`, negative
stress `tagBonus`, or `nightFree`, with that same reserve. Express these predicates
against mods, not a hard-coded id allowlist. No eligible affordable purchase means
fall through to the existing vacation selection unchanged. Recheck vacation
**affordability** after shopping: filter `breakState.options` with the same condition
and cost rules as `takeBreak`, since buying may make a previously offered trip
unaffordable; `home` remains available. Do not let bots submit rejected actions.
Add bot behavior tests via public `playUntil(..., policy, "breakResult")`.

**Verify**: `pnpm --filter @relife/web exec vp test run src/game/__tests__/items.test.ts`
→ policy reserve, fixed random coins, affordability and completion cases pass.

### Step 4: Add shelf tiles and owned desk stickers

In `Break.tsx`, insert the shelf **after the heading and before the motion choices
block**, visible only before `result`. Render `shopOffer(run)` as one row of up to
three sticker tiles, using existing `Button`, `Sticker` and `Tooltip`; allow small
screens to wrap without overflow. Each tile has an item name and price chip, not a
paragraph below its art. Tooltip contains the concise rule text. Its accessible
name includes name, price and effect; disabled/owned states remain understandable
without color. Disable when unaffordable or already owned; draft owned chip is
`已买`. Dispatch only `{ t: "buyItem", id }`, with no UI-side money or RNG mutations.
Keep the shelf stable during travel sub-selection; preserve existing numeric
vacation hotkeys and `data-primary`, and hide the shelf in breakResult. Disable
vacation buttons/subchoices newly made unaffordable by shopping, and guard their
hotkey callbacks too; do not leave a visible action that the reducer silently rejects.

In `Shell.tsx`'s `Profile`, append `run.items.map(...)` **inside the existing
border-top talent flex row, after the talent map and before its closing div**.
Use prefixed keys, 34px stickers, 44px focusable tooltip triggers, and item name +
rule text. The existing desktop sidebar/mobile drawer reuse supplies both layouts.
Do not add a redundant inventory heading, total-value label, or tutorial paragraph.

**Verify**: `pnpm exec vp lint` and `pnpm web:build` → exit 0. With
`pnpm web:dev`, exercise a real break at 390px and desktop widths: a purchase changes
money once, marks that fixed tile owned, adds its profile sticker, preserves focus,
and works by keyboard; unaffordable tiles cannot buy; travel and return still work.
Record these manual observations, not an unexercised claim of UI test coverage.

### Step 5: Tune only prices and enforce measured simulation targets

Add items-bought total/mean to `Simulation` and print `meanItemsBought` beside
`medianGraduationMoney` and `saveRegretRate`. Use `state.items.length`; do not extend
Dossier. Keep all original sample sizes, seeds and six assertions unchanged.
Add assertions `grinder.medianGraduationMoney <= baselineGrinderMedian * 0.7`,
and `random.meanItemsBought >= 2`. These are the only two new simulation targets;
`saveRegretRate` is diagnostic only, with no new assertion.
Run with all bots buying. Tune only `BALANCE.items.prices.{cheap,standard,premium}`,
starting at 2500/5000/9000; preserve positive ordered tiers and fixed tier membership.
The listed prices are starting values, not permission to change modifier strengths,
reserve, chance, regret threshold, bot goals, sample sizes, or existing assertions.
Record each tried tier triple and resulting target metrics in the handoff. If
prices cannot satisfy both new targets **and** existing assertions, STOP and report
that conflict instead of revising gameplay. Historical savings already earned
before the first shop cannot be erased by spending later.

**Verify**: `pnpm web:test:sim` (or `pnpm web:test`) → every existing and new assertion
passes; report actual baseline/final grinder medians, percentage drop, random save
rate and mean item purchases for all three policies.

### Step 6: Document the rule and finish the handoff

Append a short rule note to `docs/CONTEXT.md`: seven semester breaks, fixed
seed-derived three-item shelves, permanent effects, no refill/duplicates, and
current price-tier location. Pass any Chinese through `humanizer-zh`. Format only
touched files. Update the index row and report measured results and manual checks.

**Verify**: `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'`,
`pnpm exec vp lint`, `pnpm exec vp fmt --check`, and `pnpm web:build` → pass with
only the documented pre-001 formatting exception, if applicable. Use Step 5's full
simulation evidence unless code affecting it changed afterward.

## Test plan

- Create `game/__tests__/items.test.ts`; follow `mods.test.ts`'s `newRun` fixtures
  and `rng.test.ts`'s deep-freeze/equality patterns. Fresh shelves have three unique
  unowned ids; equal input produces equal offers, including daily/runId variations;
  2/1/0 remaining items work. Catalog order and RNG tuple contents do not influence
  shelf derivation; offer reads do not mutate frozen inputs or any stream.
- After a legal buy, assert exact money/spent change, one owned id, identical shelf,
  unchanged phase/streams, no duplicate purchase, and multiple buys in one break.
  Reject wrong phase (including breakResult), missing break, unknown id, out-of-offer,
  owned and insufficient funds with `reduce(...) === original`; exact funds succeeds.
- For `focus_headphones`, compare `cardPreview(state, "lib", "eve")` before/after
  ownership: xueshi delta increases by exactly 1; rest preview stays unchanged.
  Test aggregation with a talent, no double application, and persistence across semesters.
- Bot fixtures use known shelves and money: grinder academic-only/slacker relief-only,
  reserve boundary, all-coins-rejected, multiple accepted coins, no rerolls after buying,
  and shopping that makes a travel option unaffordable. Compare expected random
  coins from the documented policy seed and prove original input streams stay untouched.
- Extend `content.test.ts`: all ten real entries pass; duplicate id, unknown sticker,
  nonpositive/nonfinite price and empty mods fail through the validator's item input.
- Extend/create `store/__tests__/persist.test.ts` using isolated mocked localStorage
  (`vi.stubGlobal`/cleanup, no browser dependency): delete `items` from serialized
  `newRun`, load as `[]`; old mid-break snapshot gets its deterministic shelf;
  an owned/partly bought shelf survives roundtrip exactly; nested rerollBase defaults
  are applied; old storage remains version 1 and is not discarded.
- Existing finals/mods literal fixtures receive defaults only; do not relax assertions.
  All six existing simulation constraints plus the two new money/purchase gates pass.

## Done criteria

- [ ] Ten catalog entries use only existing Mod kinds and verified sticker ids.
- [ ] Fresh/old/nested saved runs load with owned-item and break-snapshot defaults.
- [ ] Fixed offers and legal purchases consume no game RNG; daily derivation ignores runId.
- [ ] Fast item, content, persistence and existing tests pass; lint/build/format gates pass.
- [ ] Existing six simulation assertions remain intact and pass for 4,000 runs per policy.
- [ ] Grinder median graduation money drops at least 30% from the measured baseline.
- [ ] Random policy buys an average of at least 2 items per run.
- [ ] Printed simulation table includes graduation-money median and items-bought mean.
- [ ] Manual shelf/sidebar keyboard, mobile, unaffordable and repeated-purchase checks recorded.
- [ ] Only scoped files changed, no new artwork/dossier fields, and index status updated.

## STOP conditions

Stop and report instead of improvising if:
- Live code contradicts these excerpts after reconciling the named dependency changes.
- An intended item needs a Mod kind that does not exist: replace that item with one
  using existing kinds; do not add an engine rule. Report the replacement before proceeding.
- Price-only tuning cannot meet both new targets without breaking an existing simulation
  assertion.
- Achieving the targets appears to require changing modifier strengths, bot reserve/chance,
  another balance number, graduation metrics, RNG streams, or regret semantics.
- Sticker metadata generation would add/change art, or persistence normalization would
  discard valid old runs rather than applying the specified defaults.
- A verification fails twice after a reasonable fix, or an out-of-scope file is required.

## Maintenance notes

- Owned items are run-local, not legacy/meta unlocks. Dossier/poster intentionally remain unchanged.
- Shelf snapshots are necessary: recomputing from the shrinking unowned catalog on every
  purchase would refill the shelf and violate the three-item offer. Never sort with randomness.
- Modifier order stays talents then items; do not assume every modifier has a talent source.
  Avoid first-match modifiers such as `idleRelief` in future items without revisiting stacking.
- Review money deductions through `applyEffects`, random-policy coin stability and post-shop
  vacation affordability especially closely. Tier prices are the only tuning lever here.
- Future daily work must distinguish identical inputs from different inventories; seed parity
  alone cannot make ownership-filtered catalogs identical after different purchases.
- The save regret stays easy: `saved_10000` is historical and checked before the shop.
  Its threshold is a separate balance question, not a target or tuning lever in this plan.
- The measured baseline is evidence for this plan, not a number to refresh whenever a target fails.
