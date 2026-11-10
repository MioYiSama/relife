# Plan 021: Reward timetable order and preview newly completed combos

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm its expected result before moving on. On a STOP condition, report instead of improvising. Update this plan's status row in `plans/README.md` when finished, unless the dispatching reviewer maintains the index.
>
> **Drift check (run first)**: `git diff --stat 20339ff..HEAD -- packages/web/src/game/types.ts packages/web/src/game/balance.ts packages/web/src/game/combos.ts packages/web/src/game/board.ts packages/web/src/game/engine.ts packages/web/src/content/combos.ts packages/web/src/ui/stage/Board.tsx packages/web/src/game/__tests__/combos.test.ts packages/web/src/game/__tests__/sim.test.ts docs/RE_LIFE_PLAN_01.md plans/README.md`
> Compare changed files with the excerpts below before editing. Expected prerequisite changes are plan 001's test tooling and plan 011's selection handlers; reconcile those explicitly as described below. Index-only status changes are expected. Any other semantic mismatch is a STOP condition.

## Status

- **Priority**: P3
- **Effort**: M
- **Risk**: MED
- **Depends on**: `plans/001-fast-test-lane-and-root-gate.md`, `plans/011-tap-to-select-then-place.md`
- **Category**: direction
- **Planned at**: commit `20339ff`, 2026-11-10

## Why this matters

The timetable currently rewards card selection much more often than adjacency. Three sequence-sensitive combos make placement matter without changing the six-slot board, and a small sticker reveals a completed combination before the player commits the week. Rewards remain modest because these combos can stack with existing ones.

**Player rule, in three sentences:** Eating immediately before studying or attending class earns `fanhou`; two consecutive study activities or attended classes immediately before a fun/game card earn `xianku`. A sport card in the afternoon or evening with the night left empty earns `zaoshui`. Selecting a card shows a combo sticker on each legal destination that would newly complete a combo.

## Current state

- `packages/web/src/game/balance.ts:3` defines chronological order as `zao8, am, pm, eve, night, weekend`. `balance.ts:136-154` holds combo thresholds; positive card fit gains use `BALANCE.board.fit` at line 158.
- `packages/web/src/game/combos.ts:5-47` returns an ordered list from a `Record<ComboId, boolean>`. It has 24 conditions. Four explicitly inspect night occupancy (`yexing`, `baofojiao`, `dianjing`, `yangsheng`); attendance/full-board checks also inspect cells. Do not rewrite the existing predicates.

```ts
// packages/web/src/game/combos.ts:6-15
const C = BALANCE.combos;
const ids = SLOTS.flatMap((k) => (s.board[k].card ? [s.board[k].card!] : []));
const cards = ids.map((id) => CARDS[id]);
const n = (tag: CardTag) => cards.filter((c) => c.tags.includes(tag)).length;
const night = !!s.board.night.card;
const classes = SLOTS.filter((k) => s.board[k].class);
const attended = classes.every((k) => !s.board[k].class!.skipped);
const full = SLOTS.every(
  (k) => s.board[k].block || s.board[k].card || (s.board[k].class && !s.board[k].class!.skipped),
);
```

- `packages/web/src/game/types.ts:134-159` defines `ComboId`; `types.ts:470-475` defines `ComboDef` with only `id`, `name`, `sticker`, `effects`. There is no current one-line combo-copy field.
- Exactly two explicit `Record<ComboId, …>` registries exist: conditions in `game/combos.ts:16` and authored definitions in `content/combos.ts:3`. Both require all three new keys.
- `packages/web/src/content/combos.ts:10-16` gives `juan` +3 knowledge and `zilv` +2 physique/−4 stress; `combos.ts:83-88` gives `ganfan2` −6 stress/+1 physique; `combos.ts:133-138` gives `yangsheng` −10 stress/+2 physique. These are reward comparators, not rules to change.
- `packages/web/src/game/board.ts:87-101` implements legal destinations, including phase, hand, cost, blocks, attended classes, occupied cells, and card-only restrictions. Skipped classes may receive cards. `game/engine.ts:254-260` places by assigning `board[slot].card`, nulling the hand entry, and recording `placedFrom`.

```ts
// packages/web/src/game/board.ts:179-184
/** UI preview uses the primary chance branch and never advances the actual run. */
export function cardPreview(s: RunState, id: CardId, slot?: SlotId): Delta[] {
  const clone = structuredClone(s);
  const coffee =
    slot === undefined
      ? 0
```

- `cardPreview` is implemented in `game/board.ts`, not `engine.ts`; `engine.ts:38` re-exports it. Put the new preview beside it and re-export through the same facade.
- `packages/web/src/game/board.ts:305-321` evaluates combos after slot resolution, increments `combo_<id>`, and emits name/sticker/effect resolve steps. Keep this path unchanged.
- `packages/web/src/ui/stage/Board.tsx:58-85` already passes `selected: number | null` into `Timetable`, derives `placeTargets`, and iterates `SLOTS`. Its slot wrapper is positioned relatively by `ui/stage/board.css:12-22`. At HEAD, `Board.tsx:253-266` sets selection on pointer/focus and clears it on leave/blur; plan 011 replaces this with sticky selection.
- Titles need no ID table additions: `packages/web/src/game/titles.ts:41-44` derives IDs from positive `combo_` counters, and the `lianzhao` title uses their count at `titles.ts:92-94`. `game/endings.ts:91-124` carries those IDs into the dossier. Do not change the title threshold.
- Archive needs no hard-coded entries: `packages/web/src/routes/archive.tsx:21` uses `Object.values(COMBOS)`; `store/meta.ts:155-156` merges dossier IDs. Stickers come from `COMBOS[id].sticker`; generated `content/stickers.gen.ts:2` already includes `cooked-rice`, `video-game`, and `sleeping-face`.
- Wrapped has no `ComboId` map: `packages/web/src/ui/ending/Wrapped.tsx:13-26` maps `CardTag`, while `game/summary.ts:62-96` derives the existing six-screen summary. Leave these files unchanged; new combo IDs do not need wrapped entries.
- `packages/web/src/store/persist.ts:34-52` accepts version-1 runs with seed/runId/rng/board/hand and returns the saved object. There is no automatic new-field normalization. This design adds **no `RunState` fields**, so old saves need no defaults or version bump; existing absent counters are already read as zero.
- `packages/web/src/game/bot.ts:151-216` generates legal placements. Random chooses forward actions uniformly; grinder prefers study/track and progress/knowledge; slacker skips early class and prefers rest/game/fun or non-stress-increasing cards. Ranked policies then prefer fit and non-night slots. No policy scores combos.

```ts
// packages/web/src/game/__tests__/sim.test.ts:120-126
 test("the pooled runs average four to nine different combos", () => {
   const average =
     POLICIES.reduce((sum, policy) => sum + simulations[policy].distinctComboTotal, 0) /
     (RUNS * POLICIES.length);
   expect(average).toBeGreaterThanOrEqual(4);
   expect(average).toBeLessThanOrEqual(9);
 });
```

- `sim.test.ts:9-10,36-44` runs 4,000 seeds per policy, 12,000 runs total. The supplied measurement is approximately 8.4 pooled distinct combos (random 8.9, grinder 9.3, slacker 6.9); it is not a measurement performed while authoring this plan.
- Tests use `vite-plus/test`. Follow the state setup and reducer placement pattern in `packages/web/src/game/__tests__/board.test.ts:10-53`; its general fixture fills unused cells with blocks, so **clear the board explicitly** for adjacency/empty-night cases. `content.test.ts:46-48` already asserts `validateContent()` is empty.
- UI/copy constraints: `AGENTS.md:3-7` requires humanizer-zh, design-taste-frontend, Base UI, Tailwind, and “Avoid unnecessary secondary labels and descriptions. Let the layout do the explaining.” `DESIGN.md:263-266` specifies one structural blue accent, decorative stickers, and restrained elevation. `content/STYLE.md:3-9` requires humanized second-person copy with concrete details, not piled-up memes.
- `packages/web/src/ui/primitives/Sticker.tsx:12-23` accepts `label` for accessible text. `ui/primitives/Tooltip.tsx:9-42` supplies Base UI hover/focus/touch-long-press behavior; reuse it, not a new tooltip implementation.

## Commands you will need

Run from the repository root; do not install dependencies or change tooling.

| Purpose | Command | Expected on success |
|---|---|---|
| New focused tests | `pnpm --filter @relife/web exec vp test run src/game/__tests__/combos.test.ts` | All new tests pass |
| Existing board/content/summary gates | `pnpm --filter @relife/web exec vp test run src/game/__tests__/board.test.ts src/game/__tests__/content.test.ts src/game/__tests__/titles.test.ts src/game/__tests__/endings.test.ts` | All tests pass |
| Fast web tests | `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` | All non-simulation tests pass |
| Full balance run | `pnpm web:test` | All tests pass; about 215 s at planning time |
| Simulation lane after 001 | `pnpm web:test:sim` | Same 12,000-run simulation passes |
| Lint/type-check | `pnpm exec vp lint` | Exit 0, no errors or new warnings; baseline 59 warnings |
| Format touched files | `pnpm exec vp fmt <explicit touched paths>` | Exit 0 |
| Format check | `pnpm exec vp fmt --check` | Exit 0 after 001; before it, only the known `docs/RE_LIFE_PLAN_01.md` failure |
| Web build | `pnpm web:build` | Exit 0 |
| Manual UI | `pnpm web:dev` | Vite starts; board checks below succeed |

## Suggested executor toolkit

- Invoke `humanizer-zh` for **all** player-facing Chinese added or changed, including names, one-line text, tooltip/accessibility copy, and Chinese specification edits. The Chinese strings below are drafts, not approved final copy.
- Invoke `design-taste-frontend`; use `DESIGN.md`, Tailwind, and existing `Sticker`/`Tooltip` primitives. This is a small timetable enhancement, not a new screen or design-system replacement.

## Scope

**In scope** (only these files may change):
- `packages/web/src/game/types.ts`
- `packages/web/src/game/balance.ts`
- `packages/web/src/game/combos.ts`
- `packages/web/src/game/board.ts`
- `packages/web/src/game/engine.ts`
- `packages/web/src/content/combos.ts`
- `packages/web/src/ui/stage/Board.tsx`
- `packages/web/src/game/__tests__/combos.test.ts` (create)
- `packages/web/src/game/__tests__/sim.test.ts`
- `docs/RE_LIFE_PLAN_01.md` (only new rules, 27-combo counts, simulation bound)
- `plans/README.md` (this plan's status row only)

**Out of scope:** bot policies, existing combo conditions/effects, title thresholds, archive/wrapped implementation, store persistence/meta implementation, other gameplay systems, new dependencies, generated sticker code, sprite/art assets, new UI descriptions or tutorials. Read `store/persist.ts`, but do not edit it: no new saved state is needed.

## Git workflow

- Branch: `advisor/021-ordered-combos`.
- Commit per logical step, with short lowercase messages such as `add ordered combos` and `preview combo placements`.
- Do not push or open a PR unless the operator instructs it.

## Steps

### Step 1: Register the three combos and implement strict cell-order matching

1. Extend `ComboId` with `fanhou | xianku | zaoshui`, appended after existing IDs. Extend `ComboDef` with optional `text?: string`, a short rule line for tooltip copy. Do not require rewriting old definitions.
2. Add this exact new numeric data under `BALANCE.combos` (existing keys stay unchanged):

```ts
ordered: {
  fanhou: { knowledge: 1, stress: -2 },
  xianku: { studySlots: 2, knowledge: 2, stress: -3 },
  zaoshui: { physique: 1, stress: -4 },
},
```

3. Import `BALANCE` in `content/combos.ts` and construct the new effects from those values, never duplicate reward literals there. Exact new content shape:

| ID | Draft name | Existing sticker | Effects | Draft `text` |
|---|---|---|---|---|
| `fanhou` | 饭后自习 | `cooked-rice` | `[{ attr: "xueshi", add: C.fanhou.knowledge }, { stress: C.fanhou.stress }]` | 吃完饭，下一格接着自习或上课。 |
| `xianku` | 先苦后甜 | `video-game` | `[{ attr: "xueshi", add: C.xianku.knowledge }, { stress: C.xianku.stress }]` | 连着两格自习或上课，下一格再玩。 |
| `zaoshui` | 早点睡 | `sleeping-face` | `[{ attr: "tipo", add: C.zaoshui.physique }, { stress: C.zaoshui.stress }]` | 下午或晚上运动，深夜留空。 |

Here `C = BALANCE.combos.ordered`. A pair is easier than `juan`/`zilv`, so `fanhou` pays only +1 knowledge/−2 stress. A constrained three-slot sequence pays less knowledge than `juan` and only −3 stress. `zaoshui` is easier than `yangsheng`, so +1 physique/−4 stress is deliberately much smaller and can stack with it.

4. In `game/combos.ts`, inspect the full six-cell array in `SLOTS` order, not a filtered card list. A study cell is a `study` card or an attended (`!skipped`) class. An unremovable block is never study; a skipped class alone is never study, but a study card legally placed over a skipped class is study. A sleeping-but-attended early class still counts, consistent with existing attendance rules.
5. Add three conditions, keeping the existing 24 intact and their return order stable:
   - `fanhou`: an `eat` **card** at index `i` and a study cell at `i+1`.
   - `xianku`: `C.xianku.studySlots` consecutive study cells, followed immediately by a `fun` or `game` **card**. The reward card cannot also occupy a study position in that same window.
   - `zaoshui`: a `sport` card in `pm` or `eve`, with an empty `night`: no card, no block, no attended class. A skipped, unfilled night class is empty, matching placement/idle semantics.
6. Never skip an empty/block/skipped cell while matching; never wrap weekend to zao8. Multiple matching windows award an ID only once per week through the existing boolean map. Do not create a sequence DSL or new `RunState` fields.
7. Create `combos.test.ts` with explicit triggering and near-miss boards listed in Test plan. Test authored rewards against `BALANCE`, and assert all three definitions are registered. Use real cards (`eat`, `lib`, `game`, `shop`, `run`), not mutated content fixtures.

**Verify**: `pnpm --filter @relife/web exec vp test run src/game/__tests__/combos.test.ts src/game/__tests__/content.test.ts` → all pass, including `validateContent() === []`; `pnpm exec vp lint` → zero errors and no added warnings.

### Step 2: Add the pure placement-delta preview

1. In `game/board.ts`, beside `cardPreview`, add `comboPreview(state: RunState, hand: number, slot: SlotId): ComboId[]`; import `ComboId` as a type. Re-export it from `game/engine.ts`, and document it in the public API comment in `game/types.ts`.
2. Return `[]` unless `placeTargets(state, hand).includes(slot)`. This keeps preview legality identical to actual placement, including costs and card-only restrictions.
3. Read active IDs with `combos(state)`. Create only shallow outer containers and a cloned target cell:

```ts
const next = {
  ...state,
  board: {
    ...state.board,
    [slot]: { ...state.board[slot], card: state.hand[hand]! },
  },
};
return combos(next).filter((id) => !active.includes(id));
```

`active` is the original ID array. Do not clone the full run, mutate a shared cell, call the reducer, null the hand, change `placedFrom`, settle effects, or consume RNG. Only board membership matters to this exact preview contract. Return **all** newly active combos, including existing ones, in `combos()` order; the UI chooses the first.
4. Extend focused tests for deltas, invalid placements, old-save loading, immutability, and post-preview determinism. Use an isolated `vi.stubGlobal` localStorage adapter for `readRun()` and restore it in `finally`; do not replace the store implementation or add a persistence test framework.

**Verify**: `pnpm --filter @relife/web exec vp test run src/game/__tests__/combos.test.ts src/game/__tests__/board.test.ts` → all pass; `pnpm exec vp lint` → zero errors and no added warnings.

### Step 3: Show one corner sticker per newly completing destination

1. In `ui/stage/Board.tsx`, import `COMBOS` and the engine facade's `comboPreview`. In `Timetable`, for each legal target with a non-null selected hand index, obtain the first delta ID. No selection, invalid target, or no delta means no sticker.
2. Reuse plan 011's sticky `selected` state and existing `Timetable` prop. Do not introduce a second selection source. If 011 has not landed, the exact same prop is the current hover/focus selection; preview works while that selection exists, but this does not satisfy the sticky touch acceptance until 011 lands. Do not independently rewrite click/drag/hotkey behavior here.
3. Add a non-interactive corner overlay using Tailwind (`pointer-events-none absolute right-2 top-2 z-10`) and `Sticker` at 24px. Give it the combo name as its accessible label. It must not steal clicks/drags, create a button inside a button, hide the slot name, change cell dimensions, or alter fit highlighting. Add no animation or permanent caption.
4. For destinations with a preview, wrap the existing empty-target button with the existing `Tooltip` primitive, using name plus optional `text` as content (name alone for existing combos). Preserve the placement button itself and its handler. Include the preview name in the target button's accessible name; do not add another tab stop. The overlay remains outside the tooltip trigger so it stays pointer-transparent.
5. `comboPreview(...)[0]` is deliberately the first **newly active** combo, not necessarily one of the new three. Existing registry order is the deterministic tie-breaker. Resolution still shows every active combo.

**Verify**: `pnpm exec vp lint` and `pnpm web:build` → both exit 0. Run `pnpm web:dev`; at desktop and 390px, select `lib` with `eat` immediately before a legal empty slot: that slot shows the rice sticker, and placing there still works. Reverse/gap boards show no `fanhou` hint; deselect/redraw removes hints; fit highlights remain. With 011, touch selection survives moving to the target and keyboard placement works. On an existing-combo completion, its first delta sticker also renders. No overlay blocks click or drag, and no extra persistent text appears.

### Step 4: Update the specification and run the balance gate

1. In `sim.test.ts`, change only the combo test name to “four to ten” and the upper assertion to `10`; keep the lower bound `4`, seeds, run counts, policies, and every other target unchanged. Explain briefly that 27 combos replace the original 24-combo catalog.
2. Keep `game/bot.ts` unchanged. Random continues legal-action sampling; grinder continues study/track/fit placement; slacker continues rest/game/fun/relief selection and early skipping. All three gain incidental sequence rewards through real `commitWeek`; none receives preview knowledge, lookahead, extra RNG, or a combo heuristic. This preserves meaningful comparison with the supplied baseline.
3. Update only related portions of `docs/RE_LIFE_PLAN_01.md`: 24-combo catalog totals in the product summary and archive description become 27; C6 becomes 27 and gains the three conditions/rewards plus strict chronology/classes/gaps; M3.4's combo-average target becomes 4–10. Keep 24 **weeks** and unrelated 24-item counts unchanged. State placement preview and tune-new-numbers-in-BALANCE behavior.
4. Run the simulation once after focused tests pass: `pnpm web:test:sim` if plan 001's lane exists, otherwise `pnpm web:test` (about 215 s). Record per-policy averages, their equally weighted pooled average, and existing target results in the completion report.
5. If pooled average exceeds 10, change **only** `BALANCE.combos.ordered.xianku.studySlots` from 2 to 3: three study/attended-class cells followed by a fun/game card, four slots total. Update xianku copy, docs, and fixtures to that stricter rule and rerun the simulation. Never raise the bound again or loosen another condition. If still above 10, STOP and report. If another balance target fails, STOP and report; do not retune unrelated systems.
6. Format explicit touched paths, run final fast tests/lint/format/build, then update the index status. Do not run duplicate full simulations when the first result already passes and no game changes follow it.

**Verify**: `pnpm web:test:sim` (or `pnpm web:test`) → pooled average is in `[4, 10]` and every existing simulation assertion passes. `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'`, `pnpm exec vp lint`, `pnpm exec vp fmt --check`, and `pnpm web:build` → pass with only the documented pre-001 format exception if applicable.

## Test plan

Create `packages/web/src/game/__tests__/combos.test.ts` using `board.test.ts`'s plain state/reducer patterns and `vite-plus/test` assertions. Keep each board explicit and assert ID membership instead of assuming no other combo also matches.

- `fanhou`: eat→lib triggers; eat→attended class triggers; reversed order fails; eat→empty→study fails; eat→skipped unfilled class fails; eat→skipped class containing lib succeeds; weekend→zao8 does not wrap.
- `xianku`: lib→attended class→game and two attended classes→shop trigger; study→game→study fails; a gap, block, or skipped unfilled class inside the study streak fails. Test game and fun endings separately. A study card on a skipped class counts. After fallback tuning, use three study cells and assert the former two-cell streak fails.
- `zaoshui`: sport in pm or eve with empty night triggers; sport only in am fails; a night card, block, or attended class fails. A skipped unfilled night class is empty. Weekend occupancy is irrelevant. A skipped night class filled with a card is not empty.
- Multiple windows of one ID produce a single ID. Committing a matching board emits its combo resolve step, applies configured deltas, and increments its counter once; isolate combo step deltas from card/class/idle rewards.
- Preview equals `combos(hypothetically placed board) - combos(original)`, excludes an already active combo, returns more than one new ID in registry order when appropriate, and supports completion of an existing combo (e.g. a third study card completing `juan`). Replacing no cells is not placement.
- Preview rejects an out-of-range/null hand, wrong phase, occupied/block/attended-class slot, unaffordable card, and a card-only restriction (`nighttalk` is night-only; test it in `am`, without mutating content). It accepts legal skipped-class placement.
- Deep-compare the whole run with a pre-preview snapshot, explicitly compare all `rng` streams, and retain references to the original board/cell to catch shallow-cell mutation. A real placement/commit after repeated previews equals the same actions without previews.
- Load a serialized version-1 pre-feature-shaped fixture through `readRun()` with no `combo_fanhou`, `combo_xianku`, or `combo_zaoshui` keys. It remains loadable; preview/matching must not add counters or persistent fields. No migration or version bump occurs.
- Assert `Object.keys(COMBOS)` includes all 27 definitions and each new effect uses `BALANCE.combos.ordered`. Existing `content.test.ts` must still return no `validateContent()` errors; run existing titles/endings tests to protect generic consumers.

## Done criteria

- [ ] All three strict conditions and configured modest rewards are registered; each positive and nearest-negative board passes.
- [ ] `comboPreview(state, hand, slot): ComboId[]` is exported through the engine, returns only newly active IDs, validates placement, and preserves state/RNG.
- [ ] Sticky selection from 011 drives legal-target corner stickers; first-delta ordering and accessible names work without captions or blocked interactions.
- [ ] Existing stickers render; no generated art/sprite changes, new saved fields, or persistence version changes exist.
- [ ] Titles/archive consume the new IDs through existing generic paths; wrapped and bots remain unchanged.
- [ ] Focused and fast tests, content validation, lint/type-check, format gate, and web build pass.
- [ ] The unchanged 12,000-run policy simulation passes all targets, with pooled distinct combos in `[4, 10]`; measured policy/pooled results are reported.
- [ ] Related specification counts/rules/target and the plan index row are updated; only Scope files changed.

## STOP conditions

Stop and report instead of improvising if:

- Live code contradicts the Current state beyond documented prerequisite changes, or the feature requires an out-of-scope edit/new saved field. Any newly proposed `RunState` field must have an old-save default in `readRun()` before it can be approved; do not rely on the current cast.
- A `Record<ComboId, …>` consumer requires unavailable assets: do not generate art or leave a missing sticker. Select an existing catalog sticker ID instead (the three chosen above already exist); if no usable existing ID resolves the consumer, STOP and report.
- The pooled average exceeds 10 even after xianku requires three consecutive study cells before its reward card. Do not loosen the simulation bound further.
- Any other simulation target fails; changing bots, old rewards, title thresholds, or unrelated balance to hide that failure is forbidden.
- A verification fails twice after a reasonable in-scope fix, or plan 011's selection contract cannot be reused without reimplementing its interaction work.

## Maintenance notes

- Chronology is `SLOTS`, not DOM row/column geometry; never compact the board before matching or treat weekend as another day's first slot.
- New combo reward magnitudes and xianku's study-streak length live only in `BALANCE.combos.ordered`. If the simulation forces the three-study rule, keep copy/docs/fixtures synchronized with that value.
- Review the distinction between an attended class, skipped empty class, and study card on a skipped class. The latter counts because the card occupies the slot.
- No save migration is needed precisely because all new state is derived. Future persisted fields require defaults when old runs are read.
- Preview is a board-condition delta, not a forecast of post-effect resources/RNG. Preserve that contract and keep bots unchanged unless a separately approved bot-policy plan changes it.
