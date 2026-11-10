# Plan 004: Confirm before replacing an unfinished run

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If a STOP condition occurs, stop and report; do not improvise.
> When done, update this plan's status row in `plans/README.md`, unless the
> reviewer who dispatched you says they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 20339ff..HEAD -- packages/web/src/routes/index.tsx packages/web/src/ui/primitives/AlertDialog.tsx packages/web/src/ui/primitives/index.ts plans/README.md`
> If an in-scope file changed, compare the Current state excerpts with live
> code before proceeding. A mismatch in implementation assumptions is a STOP
> condition. Index-only changes from other completed plans are expected;
> preserve their rows.

## Status

- **Priority**: P1
- **Effort**: S
- **Risk**: LOW
- **Depends on**: none
- **Category**: bug
- **Planned at**: commit `20339ff`, 2026-11-10

## Why this matters

A title-page key press can replace an unfinished run without warning. A player
can lose a substantial session even though the adjacent Continue action would
have kept it. Make global Enter resume, and require explicit confirmation for
new-run actions when an unfinished save exists. Keep the store's `start()`
unconditional: this is a UI decision, not a persistence rule.

## Current state

- `packages/web/src/routes/index.tsx:49-77` selects the saved run, handles daily
  entry, and funnels all title starts into one store call:

  ```tsx
  const openDaily = () => {
    if (!dailyEnding) {
      enter(true);
      return;
    }
    setDailyOpen(true);
    setDailyError(false);
    void api.client.stats
      .get({ scope: "daily" })
      .then(setDailyCounts)
      .catch(() => setDailyError(true));
  };
  const enter = (daily = false) => {
    start(daily ? dailySeed() : (seed ?? crypto.randomUUID().slice(0, 8)), daily);
    void navigate({ to: "/play" as never });
  };
  useHotkeys({ Enter: () => enter() });
  ```

- `packages/web/src/routes/index.tsx:112-130` labels the primary button
  `seed ? "同款开局" : "入学"`; its click calls `enter()`. The Continue button
  renders whenever `saved` is truthy and only navigates to `/play`.
  `validateSearch` at lines 18-21 trims a string `?seed=`; it does not auto-start.
- `packages/web/src/store/game.ts:25-38` implements `start` by calling `newRun`,
  then `set({ run })` and `writeRun(run)` immediately. Leave it unchanged.
- `packages/web/src/store/persist.ts:3-5` defines:

  ```ts
  export const RUN_KEY = "relife.run.v1";
  export const META_KEY = "relife.meta.v1";
  export const STORAGE_VERSION = 1;
  ```

  `writeStored` adds `v` to JSON; compare the whole stored string when checking
  cancellation, not only the displayed name or seed.
- `packages/web/src/ui/ending/Ending.tsx:141-150` does **not** call `start`:

  ```tsx
  <Button
    variant="primary"
    className="w-full"
    onClick={() => {
      useGame.getState().abandon();
      void navigate({ to: "/" });
    }}
  >
    再读一次
  </Button>
  ```

  This is already a finished run. Keep this button unguarded and unchanged.
  The same file at lines 91-100 creates `/?seed=` share links; opening the link
  merely shows the title, so guard its eventual primary-button start instead.
- `packages/web/src/game/engine.ts:388-402` enters `wrapped`, creates the dossier,
  then advances to `ending`. Preserve a `wrapped` save as resumable: the player
  still has the summary to view before the ending page records cross-run data.
  For this plan, `hasResumableRun = saved !== null && saved.phase !== "ending"`.
- `packages/web/src/ui/primitives/Text.tsx:145-171` exposes
  `useHotkeys(bindings, enabled = true)`. It ignores inputs, composition, repeats,
  modified shortcuts, `[role=dialog]`, and Enter on buttons/links. It does not
  explicitly filter `[role=alertdialog]`; disable the title binding while this
  confirmation is open instead of changing the shared hook.
- `packages/web/src/ui/primitives/Drawer.tsx:24-35` is the house wrapper pattern:

  ```tsx
  <BaseDrawer.Root open={open} onOpenChange={onOpenChange} swipeDirection="down">
    {trigger && <BaseDrawer.Trigger render={trigger} />}
    <BaseDrawer.Portal>
      <BaseDrawer.Backdrop className="fixed inset-0 z-50 bg-black/20 transition-opacity duration-250 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
      <BaseDrawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center">
        <BaseDrawer.Popup
  ```

  Match its Base UI alias, typed props, portal, token classes, focus styling,
  and reduced-motion treatment, but center this dialog rather than copy swipe UI.
- `packages/web/src/ui/primitives/Button.tsx:10-21` wraps Base UI Button, adds
  tap sound, focus rings, minimum 44px targets, and primary/utility variants.
  Reuse it through Base UI's `render` composition; do not build new button styles.
  `packages/web/src/ui/primitives/index.ts:1-5` exports wrapper functions and props.
- Installed Base UI is 1.9.0. Its `package.json:91-104` exports `./alert-dialog`;
  `alert-dialog/index.d.ts` exports the `AlertDialog` namespace. Its parts include
  Root, Portal, Backdrop, Viewport, Popup, Title, Close, and Trigger, but no
  special Action component. Popup supports `initialFocus` and `finalFocus` refs.
- `AGENTS.md:4-7` requires the `humanizer-zh` and `design-taste-frontend` skills,
  Base UI, Tailwind, and this rule: “Avoid unnecessary secondary labels and
  descriptions. Let the layout do the explaining.”
- `DESIGN.md:97-112,231-235` gives the modal surface white background, 16px
  radius (`rounded-xl`), 24px padding (`p-6`), and elevated-card chrome.
  Reuse `bg-canvas`, `border-hairline`, `shadow-elevated`, and existing blue
  primary/neutral utility buttons. No new art or colors.
- `packages/web/src/content/STYLE.md:3` says all copy goes through `humanizer-zh`.

### Complete start-call inventory at the planned commit

| Location / entry | Current path | Required behavior |
|---|---|---|
| `routes/index.tsx:74` | The only production game-store `start(...)` invocation | Keep one execution function; call it only after the title guard passes or the user confirms. |
| `routes/index.tsx:112-113`, ordinary title button | `enter(false)` with a random seed | Confirm if `hasResumableRun`; otherwise start immediately. |
| `routes/index.tsx:77`, global Enter | `enter(false)` | Resume the saved run without calling `start` when resumable; otherwise use the normal new-run path. |
| `routes/index.tsx:61-64`, first daily entry | `enter(true)` using `dailySeed()` | Confirm if resumable; preserve `daily: true` and the captured daily seed. |
| `routes/index.tsx:18-21,112-113`, seed-link entry | Same button, labeled 同款开局, using the trimmed search seed | No automatic start on load; confirm on click if resumable. Global Enter still resumes the existing run, not the link's seed. |
| `routes/index.tsx:66-71`, daily already finished | Opens results Drawer, never calls start | No confirmation and no save mutation. |
| `ui/ending/Ending.tsx:141-150`, 再读一次 | `abandon()` then title navigation; no start call | No confirmation; do not change. |
| `game/__tests__/rng.test.ts:163,164,186,232,248` | Calls a local test helper declared at line 20 | Not the store; unchanged. |
| `lib/sfx.ts:66` | `oscillator.start(at)` | Web Audio, not a run start; unchanged. |

`store/game.ts:12` is a method declaration, not another call site. Repeat the
inventory before editing and after switching callers; STOP if a new call site
is missing from this table, including a differently named store-start alias.

## Commands you will need

Run from the repository root. No dependency install or new testing package.

| Purpose | Command | Expected result |
|---|---|---|
| Inventory | `rg -n '\bstart\s*\(' packages/web/src` and `rg -n '\bstart\b' packages/web/src/routes packages/web/src/ui/ending packages/web/src/store` | Only the classified sites/definitions above before changes; afterward the title store call remains guarded. |
| Confirm library export | `pnpm --filter @relife/web exec node --input-type=module -e 'import { AlertDialog } from "@base-ui/react/alert-dialog"; for (const k of ["Root", "Portal", "Backdrop", "Viewport", "Popup", "Title", "Close"]) if (!AlertDialog[k]) throw new Error(k); console.log("alert-dialog export ok")'` | Prints `alert-dialog export ok`. |
| Lint + type-check | `pnpm exec vp lint` | Exit 0, no errors; baseline 59 warnings, no new warnings. |
| Fast web tests | `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` | 9 files / 322 tests pass at the planned commit. |
| Format touched source | `pnpm exec vp fmt packages/web/src/routes/index.tsx packages/web/src/ui/primitives/AlertDialog.tsx packages/web/src/ui/primitives/index.ts` | Exit 0. |
| Format check | `pnpm exec vp fmt --check` | No changed file reported; existing `docs/RE_LIFE_PLAN_01.md` failure is allowed until plan 001 lands. |
| Manual UI | `pnpm web:dev` | Vite prints the local URL; keep it running during the script below. |

Do not use full `pnpm web:test`; it includes the long balance simulation.

## Suggested executor toolkit

- Read `skill://design-taste-frontend` and `DESIGN.md` before styling the dialog.
  This is a small addition to an existing game screen, not a title-page redesign.
- Run the three draft strings through `skill://humanizer-zh`; preserve their
  direct tone and meaning. No body paragraph, helper text, or secondary label.

## Scope

**In scope** (the only files to modify):
- `packages/web/src/ui/primitives/AlertDialog.tsx` (create).
- `packages/web/src/ui/primitives/index.ts` (export the primitive and props).
- `packages/web/src/routes/index.tsx` (title intent guard and hotkey).
- `plans/README.md` (only this plan's completion status, unless reviewer-owned).

**Out of scope**:
- `store/game.ts`, `store/persist.ts`, and `store/meta.ts`: no store confirmation,
  schema change, undo system, backup slot, or extra persistence writes.
- `ui/ending/Ending.tsx`, `ui/primitives/Text.tsx`, engine, server, and tests.
- New UI harnesses, dependencies, analytics, new assets, or title-route splitting.
- Daily/replay rules (plan 005), stale-save recovery (008), persistence tests
  (014), and route splitting (016). No dependency on these plans.

## Git workflow

- Branch: `advisor/004-confirm-before-overwriting-run`.
- Commit per step or logical unit; short lowercase messages such as
  `add run replacement dialog` and `guard title run starts`.
- Do not push or open a PR unless the operator asks.

## Steps

### Step 1: Add the reusable alert-dialog primitive

1. Repeat the call inventory and check the installed export before editing.
2. Create `AlertDialog.tsx`, importing
   `AlertDialog as BaseAlertDialog` from `@base-ui/react/alert-dialog`.
3. Export a small controlled `AlertDialog` and `AlertDialogProps` with `open`,
   `onOpenChange`, `title`, `confirmLabel`, `cancelLabel`, and `onConfirm` props.
   Keep game/store knowledge out of this primitive; no children/body API needed.
4. Compose Root, Portal, Backdrop, centered Viewport, Popup, Title, and actions.
   Use `bg-canvas border-hairline shadow-elevated rounded-xl border p-6`, a
   compact width with mobile side padding, and Drawer-style backdrop/transition
   classes. Honor reduced motion and keep both actions at least 44px high.
5. Use `BaseAlertDialog.Close render={<Button ... />}` for cancel. Use the
   existing primary `Button` for confirm; call `onConfirm` only on its activation.
   Route-controlled state closes the dialog on confirmation. Do not use
   nonexistent `BaseAlertDialog.Action` or nest one button inside another.
6. Put cancel before confirm in the tab order and explicitly focus cancel via
   Popup `initialFocus`. Keep Base UI's default focus restoration, Escape close,
   focus trap, and pointer-dismissal policy. No destructive action on dismissal.
   With no body, omit Description and set Popup `aria-describedby={undefined}`.
7. Draft copy: title 「放弃现在这一局？」, confirm 「重新入学」, cancel 「再想想」.
   Review with humanizer-zh; retain these concise strings unless that review
   identifies a concrete wording problem. Export the wrapper and props in index.

**Verify**: Run the library-export command, then `pnpm exec vp lint` → export
message, exit 0, no new errors/warnings. Browser accessibility is checked in step 3.

### Step 2: Guard every title new-run intent and change global Enter to resume

1. In `TitlePage`, compute `hasResumableRun` as defined above. Keep the existing
   Continue button's behavior; share a `resume()` navigation helper with Enter.
2. Replace `enter` with `requestStart(intent: { seed: string; daily: boolean })`
   and `executeStart(intent)`; store `pendingStart` with that shape or `null`,
   not a callback or only a boolean. Resolve random, search, or daily seed once
   at the caller when the request is made. This signature also supports plan 005.
3. `executeStart` calls `start(intent.seed, intent.daily)` once, then navigates
   to `/play`. `requestStart` sets pending intent if resumable; otherwise executes
   immediately. No `abandon`, store mutation, navigation, meta change, or random
   reroll while merely opening/cancelling the dialog.
4. Route 入学 / 同款开局 clicks and first-daily `openDaily` through `requestStart`.
   Preserve completed-daily Drawer behavior and existing labels.
5. Render one AlertDialog controlled by `pendingStart !== null`. On cancel or
   any close event, clear pending intent only. On confirmation, capture intent,
   clear it, then execute once. Ignore confirmation if no intent exists.
6. Bind global Enter to `resume()` when a resumable run exists; otherwise request
   a normal/seeded run. Pass `pendingStart === null && !dailyOpen` as the
   `useHotkeys` enabled argument. Do not override Enter on a focused title button:
   native button activation must still request confirmation for a new run.
7. Keep `start()` and the ending restart button unchanged. Preserve seed URL
   validation and the absence of any auto-start effect.

**Verify**: `pnpm exec vp lint` → exit 0, no new errors/warnings. Repeat the
inventory commands → every production run-start path matches the table; only
the execution function invokes store start. Then run the fast web tests → all pass.

### Step 3: Exercise the save-protection flows and record completion

Run the exact manual script below. Format only the three touched source files,
run lint/type-check and fast tests after all edits, and update this plan's index
row only after every required case passes. Do not add a UI harness.

**Verify**: `pnpm exec vp lint` and the fast-test command → exit 0; format check
reports no changed file; manual console assertions below produce no failures.

## Test plan

No new automated tests: this repository has no UI test harness. Existing engine
tests do not exercise React buttons, focus, or title hotkeys. Do not pretend they
do; use the fast lane for regressions and the following manual checks for this fix.

### Exact manual script

1. Run `pnpm web:dev`, open the printed local URL in a disposable browser profile
   with localStorage available. No server is required for this save-protection
   check; failed AI/statistics requests must not block local play.
2. With no saved run, click 入学. Complete major, talent, and dorm selection,
   advance the semester introduction, place cards until 过完这一周 is enabled,
   click it, and advance the resulting scenes until the next weekly timetable.
3. Click the shell's Re:LIFE link to return to `/`. Wait for state to settle.
   In DevTools Console run:
   ```js
   window.beforeRun = localStorage.getItem("relife.run.v1");
   window.beforeId = JSON.parse(window.beforeRun).runId;
   console.assert(JSON.parse(window.beforeRun).phase !== "ending");
   ```
4. Close DevTools, click a noninteractive part of the title (not a button), and
   press Enter once. Expect `/play`, the same timetable/progress, and no dialog.
   Reopen DevTools and run:
   ```js
   console.assert(JSON.parse(localStorage.getItem("relife.run.v1")).runId === window.beforeId);
   ```
5. Return with Re:LIFE, capture `window.beforeRun` again using step 3, then click
   入学. Expect one alertdialog and unchanged URL/save. Cancel is initially
   focused. Tab cycles only its actions; Shift+Tab stays trapped. Click 再想想:
   dialog closes, focus returns to 入学, Continue remains available. Run:
   ```js
   console.assert(localStorage.getItem("relife.run.v1") === window.beforeRun);
   ```
6. Reopen and press Enter while cancel has initial focus: it cancels, does not
   resume behind the dialog or replace the save. Repeat using Escape. Both must
   preserve the same stored string. Verify outside clicks never start a run.
7. Reopen, explicitly activate 重新入学. Expect `/play` at initial admission:
   ```js
   const afterRun = JSON.parse(localStorage.getItem("relife.run.v1"));
   console.assert(afterRun.runId !== window.beforeId && afterRun.phase === "letter");
   console.assert(afterRun.daily === false);
   ```
8. Return to title while this new run is unfinished. Capture storage again,
   click 今日新生 on this fresh profile, cancel, and assert the full string is
   unchanged. Repeat and confirm; the stored run must have `daily === true` and
   a different `runId`. If today's daily is already completed, the button should
   only open results; use a fresh profile for the uncompleted-daily branch.
9. With an unfinished run, navigate to `/?seed=confirm-check-004`. Loading alone
   must not change storage. Click 同款开局, cancel, and assert unchanged storage.
   Click again and confirm: stored `seed === "confirm-check-004"`,
   `daily === false`, and `runId` changed. Separately, global Enter on this URL
   with an unfinished save must resume that save instead of using the link seed.
10. On mobile-width 390px and desktop, confirm no clipped dialog/actions and a
    visible keyboard focus ring. Enable reduced motion and repeat opening/close.
    Inspect the accessibility tree: role alertdialog, the title is its accessible
    name, no empty or extra description, and both action names are correct.
11. For the completed-run case, use the existing DEV-only 自动毕业 button from
    a weekly screen, advance the wrapped summary to the ending page, then click
    再读一次. Expect immediate return to title with no confirmation and no saved
    run. 入学 now starts immediately. Do not add a new debug shortcut.

## Done criteria

- [ ] Entry inventory is complete; no unlisted start call or alias was found.
- [ ] All three title new-run intents require confirmation for unfinished saves.
- [ ] Global Enter resumes an unfinished save, including on a seed-link title.
- [ ] Cancel, Escape, and initial-focus Enter leave `relife.run.v1` byte-identical.
- [ ] Confirmation starts exactly the captured normal/daily/seeded intent once.
- [ ] Finished-daily results and finished-run restart stay unguarded as specified.
- [ ] Primitive uses Base UI AlertDialog, existing Button, design tokens, safe
      focus behavior, and no body paragraph; copy received humanizer-zh review.
- [ ] `pnpm exec vp lint` and fast web tests exit 0; no new warnings.
- [ ] Format check reports no touched file; manual assertions all pass.
- [ ] Only the Scope files changed; index status updated unless reviewer-owned.

## STOP conditions

Stop and report; do not substitute a different dialog library or hidden fallback:

- `@base-ui/react` does not export AlertDialog at `@base-ui/react/alert-dialog`,
  or the export command reports a missing required part.
- Any `start(` call site or game-store start alias exists that the inventory did
  not list. Classify it with the operator before continuing.
- The live code differs from the excerpts or route splitting has moved these
  handlers; reconcile with the operator rather than invent a parallel title path.
- Fixing the issue requires out-of-scope store, persistence, engine, or test-harness
  changes; no UI confirmation inside `start()`.
- A verification fails twice after a reasonable fix, or focus/save-preservation
  checks cannot pass with the installed Base UI API.

## Maintenance notes

- All future title new-run actions must use the same request/execute guard;
  keeping only one production store-start invocation makes this reviewable.
- `wrapped` remains protected because it precedes ending-page recording. Recheck
  that boundary if ending/meta recording moves; do not silently drop this guard.
- Plans 005 and 016 touch title behavior. Their executors must preserve this
  confirmation, pending seed/daily intent, and global-Enter resume behavior.
- Plan 014 owns persistence tests; this plan neither changes the save key nor
  establishes UI testing infrastructure. Review focus and unchanged-save evidence
  directly rather than treating passing engine tests as coverage for the dialog.
