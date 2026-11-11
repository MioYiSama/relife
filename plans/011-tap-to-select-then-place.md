# Plan 011: Select a hand card before choosing its timetable slot

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If a STOP condition occurs, stop and report; do not improvise.
> When done, update only this plan's status row in `plans/README.md`, unless
> the reviewer dispatching you says they maintain that index. Record actual
> verification results in this plan's Maintenance notes; do not claim the
> game tests exercise the UI.
>
> **Drift check (run first)**:
> `git diff --stat 20339ff..HEAD -- packages/web/src/ui/stage/Board.tsx packages/web/src/ui/stage/board.css plans/011-tap-to-select-then-place.md plans/README.md`
> If an implementation file changed, compare the Current state excerpts with
> live code before proceeding. A mismatch is a STOP condition. Plan/index
> bookkeeping changes alone are not implementation drift.

## Status

- **Priority**: P2
- **Effort**: M
- **Risk**: MED
- **Depends on**: none
- **Category**: bug (accessibility / touch UX)
- **Planned at**: commit `20339ff`, 2026-11-10

## Why this matters

Choosing where a card goes is the timetable's central action, but today precise
placement requires dragging: the slot buttons disappear when focus or the
pointer leaves the hand card. Sticky selection makes that action available to
mouse, touch, keyboard, and switch users. The trade-off is real: one-click
auto-place becomes two clicks; double activation and number keys keep it quick.

## Current state

- `packages/web/src/ui/stage/Board.tsx:58-173` defines `Timetable`, shared with
  playback; only the planning board supplies selection and interaction.
- `packages/web/src/ui/stage/Board.tsx:175-344` owns hand interaction, drag
  disambiguation, redraw, and the first-placement tutorial.
- `packages/web/src/ui/stage/board.css:180-196,246-255,428-491` supplies full-cell
  slot targets, focus outlines, selected-card styling, and overlapping mobile
  hand cards. The selected style currently changes only the border, not lift.
- `packages/web/src/game/board.ts:87-100` is the placement authority:
  `placeTargets` filters blocked/occupied/class slots, affordability, and card
  restrictions, then puts fit slots first. Preserve its order for auto-place.
- `packages/web/src/game/engine.ts:253-268` places by nulling the original hand
  index and unplaces into that same index. Do not splice or reindex the hand.
- `packages/web/src/game/deck.ts:19-31` redraws the hand and placed cards and
  decrements `redrawsLeft`. `Board` already clears selection before dispatch.
- `packages/web/src/routes/play.tsx:63-70` mounts `Board` only in phase `plan`;
  switching to resolve unmounts it. Keep an explicit run/semester/turn boundary
  inside `Board` rather than relying only on route unmounting.

`packages/web/src/ui/stage/Board.tsx:184-210`:

```tsx
  const dragEndedAt = useRef(0);
  const dragging = useRef(false);
  const redrawCapacity = useRef(run?.redrawsLeft ?? 0);
  function place(hand: number, slot?: SlotId) {
    if (!run) return;
    const legal = placeTargets(run, hand);
    const target = slot ?? legal[0];
    if (!target || !legal.includes(target)) return;
    sfx("place");
    setFirstPlaced(true);
    setSelected(null);
    dispatch({ t: "place", hand, slot: target });
  }
```

The number bindings immediately below call `place(0)` through `place(5)`.
The click handler at `Board.tsx:285-287` also calls `place(index)`, provided
more than 200 ms have elapsed since `dragEndedAt.current`.

`packages/web/src/ui/stage/Board.tsx:254-268`:

```tsx
                    onPointerDown={() => setSelected(index)}
                    onPointerEnter={() => setSelected(index)}
                    onPointerLeave={() => {
                      if (!dragging.current) setSelected(null);
                    }}
                    onFocus={() => setSelected(index)}
                    onBlur={() => {
                      if (!dragging.current) setSelected(null);
                    }}
                    onDragStart={() => {
                      dragging.current = true;
                      setSelected(index);
                    }}
```

`packages/web/src/ui/stage/Board.tsx:149-157`:

```tsx
            ) : interactive && selected !== null && targets.includes(slot) ? (
              <button
                type="button"
                className="week-empty-target"
                aria-label={`放到${SLOT_NAMES[slot]}`}
                onClick={() => onPlace?.(selected, slot)}
              />
            ) : null}
```

`packages/web/src/ui/primitives/Text.tsx:144-174` provides the existing
`useHotkeys` convention. It ignores repeat, composition, modified shortcuts,
editable elements, and dialogs. It explicitly leaves Enter on buttons and
links alone, so native Enter activation of a card or slot is already safe
from the route's primary-action Enter shortcut. Reuse this hook unchanged.

`packages/web/src/ui/stage/board.css:253-255`:

```css
.week-hand-card.is-selected {
  border-color: var(--color-ink-3, #615d59);
}
```

Design constraints: `AGENTS.md:4-7` requires the `design-taste-frontend` skill,
`DESIGN.md`, existing Base UI/Tailwind conventions, and says, “Avoid unnecessary
secondary labels and descriptions. Let the layout do the explaining.”
`DESIGN.md:484-489` reserves primary blue for active/focus signals and calls
for hairlines and barely-there shadows. Reuse the native motion buttons,
existing primitives, tokens, focus rings, stickers, and layout; no new UI text
or assets. If player-facing Chinese ever becomes necessary, stop rather than
expanding this plan; such work requires `humanizer-zh` and the content style guide.

## Commands you will need

Run from the repository root. Use the existing pnpm 11/vite-plus toolchain;
do not install packages or introduce test tools.

| Purpose | Command | Expected on success |
|---|---|---|
| Lint and type-check | `pnpm exec vp lint` | Exit 0, no errors; baseline 59 warnings, no added warnings |
| Fast web lane | `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` | 9 files, 322 tests pass at the planned commit |
| Format touched files | `pnpm exec vp fmt packages/web/src/ui/stage/Board.tsx` | Exit 0; append `packages/web/src/ui/stage/board.css` only if changed |
| Format check | `pnpm exec vp fmt --check` | No reported file except the known baseline `docs/RE_LIFE_PLAN_01.md`; exit 0 if plan 001 fixed it |
| Frontend manual session | `pnpm web:dev` | Vite prints its local URL; open that URL, normally `http://localhost:5173` |
| Backend for normal app use | `pnpm server:dev` | Deno listens on port 8000; use a second terminal if needed |

Do not run the full `pnpm web:test` balance simulation for this UI-only change.

## Scope

**In scope** (the only files to modify):

- `packages/web/src/ui/stage/Board.tsx` — selection, preview, dismissal, lifecycle.
- `packages/web/src/ui/stage/board.css` — only if touch playtesting shows the
  existing selected border is insufficient; otherwise intentionally unchanged.
- `plans/011-tap-to-select-then-place.md` — append actual verification evidence.
- `plans/README.md` — this plan's status row only, subject to reviewer ownership.

**Out of scope**:

- Engine, card data, balance, save schema, stores, routes, and shared hotkey hook.
- Placement legality, first-legal-slot ordering, drag mechanics/timing, and
  playback behavior. Do not replace motion drag with a different mechanism.
- New UI text, instructions, assets, dependencies, UI test harness, or unrelated
  CSS cleanup. Do not add artificial engine tests to pretend to cover the UI.

## Git workflow

- Branch: `advisor/011-tap-to-select-then-place`.
- Commit per logical unit, with short lowercase messages such as
  `make card selection sticky` and `verify tap placement`.
- Do not push or open a PR unless the operator instructs it.
- Preserve unrelated working-tree edits; do not reset or clean them.

## Steps

### Step 1: Separate sticky selection from hover and scope it to a planning turn

In `Board.tsx`, keep the exported `Board` as a small store-reading wrapper.
Return null when there is no run; otherwise render a private `PlanningBoard`
component with the non-null `RunState` prop and key
`` `${run.runId}-${run.sem}-${run.turn}` ``. Move the existing board body and
its interaction state into that component. This makes selection and hover reset
on a new run/turn without an effect that resets on every cloned `run.hand`.
Do not key by `redrawsLeft`: that would reset `redrawCapacity` and shrink its
remaining-redraw dots. Keep the existing explicit redraw handler as the redraw
reset boundary, clearing both selected and hovered before dispatch.

Add independent `hovered: number | null` state. Pointer enter/leave change only
hovered; remove selection changes from pointer-down, focus, and blur. Native
focus must remain visible, but merely tabbing onto a card must not select it.
Keep `onDragStart` setting selected and preserve the existing drag-end logic,
including its canceled-drop selection clearing. Drag cancellation is unchanged,
not a new sticky-selection gesture.

Add one `activate(hand)` helper: a null/missing hand index is a no-op; if that
index is already selected, call `place(hand)`; otherwise set selected to that
index. Route all number bindings through `activate`. Route hand `onClick`
through it only after the existing `dragEndedAt` 200 ms check. Do not select on
pointer-down or focus first: that would make a first click auto-place again.
Use native button Enter/Space clicks; do not add a second keydown activation.
Keep `aria-label` unchanged and add `aria-pressed={selected === index}`.

Keep legality and sound inside `place`. Clear both interaction states only
when placement succeeds; invalid placement remains a no-op. Preserve
`firstPlaced` and its update only on successful placement, so selecting,
hovering, Escape, and canceled drags cannot dismiss the tutorial arrow.

**Verify**: `pnpm exec vp lint` → exit 0, no new warnings/errors, including no
React Compiler or hook-order findings from the keyed component split.

### Step 2: Keep selected targets interactive while previews remain independent

Extend `TimetableProps` with optional `hovered?: number | null`, default null.
Pass it from `PlanningBoard`; playback callers need no changes.
Compute legal placement targets from `selected` alone. Separately derive the
preview index as `hovered ?? selected`, its card, and its legal targets; use
these only for `is-target`, `is-fit`, and their existing `--week-fit` color.
The empty-slot rendering condition and `onPlace(selected, slot)` must always
use selected's legal targets, never preview targets. A hovered second card
must not move, replace, or remove the first card's actionable slot buttons.
No selection means hover may highlight slots but creates zero target buttons.
Do not change noninteractive Timetable playback or occupied/class controls.

Add Escape to the existing planning-only hotkeys and clear both states there.
For outside-click dismissal, give the planning section a DOM ref and install
one document `click` listener with effect cleanup. Ignore clicks during drag.
Treat a click as internal only when its target is inside that section and
inside `.week-hand` or a `[data-slot]` element. All other clicks clear both
states, including clicks outside the whole board. Do not use a blur handler or
pointer-down dismissal: they would remove slot targets before activation.
Do not prevent propagation or default actions; native buttons, redraw, and
commit must still work. All hooks must remain unconditional.

**Verify**: `pnpm exec vp lint` → exit 0 with no added warnings/errors;
`pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` → all
9 files/322 tests pass at the planned baseline.

### Step 3: Playtest every input path, retain restrained styling, and record evidence

Run the manual cases below. Start with the existing `.is-selected` border.
Only if it is not distinguishable on touch, strengthen that same selector
with an existing-token outline or restrained surface/shadow signal. Do not
add transform-based lift that competes with motion drag/layout transforms,
change mobile overlap, add labels, or remove focus rings. Follow `DESIGN.md`.
Repeat the affected manual cases after any CSS change.

Format only touched implementation files with the command above. Record the
actual commands/results and completed manual cases in Maintenance notes and
update the index row if you own it. Do not rewrite another plan's index data.

**Verify**: `pnpm exec vp lint` → exit 0, no added warnings/errors;
`pnpm exec vp fmt --check` → only the documented preexisting product-spec
format issue, or a clean check; `pnpm web:dev` → local app opens and every
manual case below gives its stated result.

## Test plan

No UI harness exists. Add none and add no new tests for this change; existing
engine tests protect placement legality, not browser interaction. Run the fast
web lane and type-aware lint as specified above, then record manual evidence.

Manual setup: use a disposable run, not the player's only saved game. Reach
the first planning week through the existing intake screens. It is always the
military-training week: `rest`, `eat`, `game` at hand indices 1–3, military
blocks at 早八/上午/下午, and legal empty slots 晚上/深夜/周末. `rest` has no
fit preference, so its first legal auto-place target is 晚上. These facts come
from `game/board.ts:39-47,87-100` and `content/cards.ts:26-34,43-51,62-74`.
Unplace cards between cases to reuse this deterministic setup.

- **Mouse**: hover card 1 without clicking → legal cells highlight, but zero
  `.week-empty-target` buttons and no pressed card. Click card 1 once → it
  stays in hand, has `.is-selected` and `aria-pressed="true"`, and three legal
  target buttons exist. Move off the hand → buttons stay. Click 周末 → that
  card occupies 周末, its original hand position is empty, selection/targets
  clear. No first-legal auto-placement occurs on the first click.
- **Double click / repeated number**: with card 1 returned and all three slots
  empty, double click card 1 → exactly one card is placed in 晚上, not two.
  Unplace it, then press `1` once → selected only; release and press `1`
  again → exactly one placement in 晚上. A held key must not repeat-place.
- **Keyboard only**: press `1` once, then Tab to `放到周末` and press Enter →
  card 1 goes to 周末, and the week does not commit. Targets occur before
  the hand in DOM order: from a focused hand card, Tab wraps through the page
  before reaching them; Shift+Tab is also valid. Focus/blur never clear
  selection. Tab to a different hand card without activating → selection
  unchanged; Enter selects it, and a second Enter auto-places it. Repeat with
  Space. Escape clears pressed state and targets without placing/committing.
- **Outside and other-card selection**: select card 1, click card 2 → only card
  2 is pressed and its legal target buttons remain. Hover card 3 → visual fit
  preview changes only; clicking a slot still places card 2. Click empty page
  chrome or the deck → no selection/targets; no placement. Tab out alone must
  not dismiss selection.
- **Touch emulation**: at a narrow mobile viewport in browser devtools, tap
  card 1 once → persistently distinguishable selection, no placement. Tap
  周末 → exact-slot placement. Repeat with double tap → first legal placement
  once. Drag a card onto 深夜 → exact-slot placement; the generated click must
  not place another card. Drop outside slots → existing snap-back/cancel behavior
  remains; no accidental auto-place. Check desktop drag as well.
- **Military training**: hand has exactly three cards; keys `4`, `5`, `6` are
  no-ops and do not clear an existing selection. No target appears on military
  blocks. The tutorial arrow remains through selection, hover, Escape, and a
  canceled drag; it disappears only after the first placement and stays gone
  after that card is unplaced.
- **Unplacing**: activate a placed card → it returns to its original hand index,
  no automatic placement or forced selection. Select it again and choose a
  different legal slot → it goes there. With another hand card already selected,
  unplacing must not lose that selection; newly freed legal slots become targets.
- **Redraw and next turn**: after leaving military week, select a card and use
  换一手 → selection/hover/targets clear, dots retain their capacity display,
  and the new hand requires a first activation. Select a card, commit and reach
  another planning turn → no old selected or hovered index survives.

## Done criteria

- [x] Lint/type-check exits 0 with no added errors or warnings.
- [x] Fast web lane passes; no UI harness or dependency was introduced (initial run passed; later integration failures below).
- [x] First activation selects; second activation auto-places; null indices do nothing.
- [x] Every selected legal empty slot has a native, Tab-reachable labeled button.
- [x] Hover only previews; no focus/leave/blur event changes sticky selection.
- [x] Escape, outside click, successful placement, redraw, and turn/run change clear selection.
- [x] All manual cases above are recorded as passed with input/viewport details.
- [x] Drag timing, legality, layout IDs, tutorial behavior, and playback are preserved.
- [x] Format check has no new in-scope failure; changes stay within Scope.
- [x] Plan evidence is updated; index belongs to orchestrator; no new UI text exists.

## STOP conditions

Stop and report, without widening scope, if:

- Current implementation differs from the excerpts after the drift check.
- The React Compiler or `motion` drag handlers make click/drag disambiguation
  (`dragEndedAt`) unreliable after the change. Do not increase the timeout or
  disable dragging to hide an accidental placement.
- Native Enter/Space causes both activation and week commit despite the existing
  hotkey guard, or precise keyboard placement requires changing the shared hook.
- A keyed turn boundary remounts on ordinary place/unplace/hover actions, loses
  redraw capacity, or disrupts shared layout animation in manual testing.
- A verification fails twice after a reasonable scoped fix attempt, or the
  solution requires engine/store/schema/dependency changes or a UI harness.

## Maintenance notes

This needs a short playtest. If testers find it slower, the revert is to restore
single-activation auto-place while keeping sticky selection for keyboard focus.
Review pointer-down/focus ordering carefully: selecting before native click
would silently restore first-click auto-placement. Keep selected target legality
separate from hovered previews, and keep the drag-ended click guard in one place.
Future hand-refresh entry points must clear both interaction states; do not use
`run.hand` reference identity because reducer cloning changes it on unrelated
actions. Record verification evidence here after execution, not anticipated results.

### Execution evidence — 2026-11-11

The orchestrator explicitly overrode the repeated-verification STOP condition
and directed an in-scope root-cause fix. React can remove an unplaced button
before a document click listener runs: classification now uses the original
`event.composedPath()` rather than the target's current DOM ancestry. The
complete other-selection/unplace/freed-target/dismissal sequence then passed.
A second issue exposed Motion's deferred drag-end callback: the generated click
could auto-place before `onDragEnd` ran. Activation now also ignores clicks while
`dragging.current` is true; the existing 200 ms timeout and drag handlers remain
unchanged. Exact desktop and touch drag placement both passed after this fix.
No engine, store, hotkey, dependency, or UI-harness changes were made.

- Drift: `git diff 20339ff -- packages/web/src/ui/stage/Board.tsx packages/web/src/ui/stage/board.css plans/011-tap-to-select-then-place.md plans/README.md`
  showed only new plan/index bookkeeping; implementation matched the excerpts.
- Step 1: `pnpm exec vp lint` exited 0. The intermediate implementation added
  an unused `hovered` warning pending step 2; this disappeared when preview
  handling was connected. Existing Board ref/unbound-method warnings remained.
- Step 2: `pnpm exec vp lint` exited 1 during concurrent plan edits. Errors were
  outside this plan: `store/meta.ts`, `game/__tests__/content.test.ts`, and
  server `routes/stats.ts` / `routes/desk.ts`. No Board errors or new Board
  warnings were reported. A final re-run was not reached before the STOP.
- `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'`
  exited 0: **10 files, 335 tests passed**. These exercise game code, not UI.
- `pnpm web:dev` started successfully at `http://localhost:5175/` (5173/5174
  were already occupied). Used isolated headless Chromium, desktop viewport
  **1440 × 1000**, scale factor 1.25, and a disposable run created through the
  existing letter, major, talent, dorm, and semester-opening screens.
- Passed browser cases: hover without selection/target buttons; first mouse
  activation selects with three targets and no placement; pointer leave keeps
  targets; exact 周末 placement; first-placement arrow disappears only on
  placement and stays absent after unplacing; double click places once at
  晚上; first number activation selects, repeated activation places once,
  held-key repeat does not place again; Tab reaches the 周末 target and Enter
  places without committing; focusing another card preserves selection;
  Enter and Space each select then auto-place on second activation; keys
  4/5/6 are no-ops during military week; Escape clears targets; clicking a
  second card changes selection; hovering a third card preserves selected
  targets and clicking 周末 places the selected second card.
- Initially failed browser case (twice): preserving another selected hand card
  while unplacing. After the orchestrator override and applying the original
  click ancestry fix, the complete sequence passed, including newly freed
  targets and deck/page dismissal. An explicit clean reload was used for the
  deferred-drag-end click guard verification.
- Additional passed cases: touch-emulated **390 × 844** first tap selection,
  exact 周末 tap placement, double tap placing exactly once at 晚上, touch
  drag to 深夜 without extra placement, and outside-slot touch cancellation
  with no placement. The existing selected border was visibly distinct in the
  mobile screenshot, so `board.css` is intentionally unchanged.
- Desktop **1440 × 1000** frame-paced mouse drag to 深夜 placed exactly once;
  outside-slot mouse cancellation snapped back without placement. Tab out alone
  retained selection. A fresh disposable run on `http://[::1]:5173/` verified
  no prior selection and the tutorial arrow surviving selection, hover, Escape,
  and canceled touch/desktop drags, then disappearing only on successful
  placement and staying gone after unplacing. That card could be selected and
  placed at a different exact slot afterward.
- Normal playback remained noninteractive. After military week, selecting a
  card and redrawing cleared pressed/hover/targets, retained the one-dot
  capacity with zero available dots, and required a fresh first activation.
  Committing with a selected card and advancing through the existing event,
  club, and dorm-dialog controls reached another planning turn with no old
  pressed state or preview (pointer moved away to avoid a new pointer-enter).
- Final `pnpm exec vp lint`: exit 0, no added Board warnings/errors; existing
  Board ref-render and two unbound-method warnings remain. The three baseline
  Board warning categories are unchanged.
- `pnpm exec vp fmt packages/web/src/ui/stage/Board.tsx`: exit 0. pnpm emitted
  a concurrent catalog/lockfile configuration warning but the formatter ran.
- `pnpm exec vp fmt --check`: exit 1 only outside scope, initially
  `store/meta.ts`; one later retry reported `store/meta.ts`,
  `store/__tests__/meta-legacy.test.ts`, and `ui/ending/LegacyPick.tsx`.
  Board and this plan were not reported. These concurrent files were not edited.
- Fast-lane final run and one later retry failed only concurrent metadata
  migration assertions in `store/__tests__/meta-stats.test.ts`: first
  **381 passed / 6 failed (12 files)**, then **389 passed / 6 failed (13 files)**.
  Assertions expected v1 legacy preservation while live migration returned v2
  with cleared legacy and `legacyRunId: null`. No in-scope tests failed;
  orchestrator was notified. The initial 335/335 pass remains the pre-integration
  result, not a claim that the final shared tree is green.
- A transient `QueryClient is not defined`/renamed RPC-module dev-server error
  during concurrent edits was resolved for manual testing by restarting only
  this executor's dev service (new URL `http://localhost:5173/`). No out-of-scope
  code was changed. No backend was needed for these local disposable-run cases.
- No balance simulation was run, as required for this UI-only plan.
- `plans/README.md` remains untouched per orchestrator ownership. No branch,
  commit, stash, reset, checkout, new UI text, or permanent test artifact was
  created.
