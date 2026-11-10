# Plan 007: Restore legacy selections and expire them at the next ending

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before proceeding.
> If a STOP condition occurs, stop and report; do not improvise. Update this
> plan's status row in `plans/README.md` when done unless the dispatcher owns it.
>
> **Drift check (run first)**:
> `git diff --stat 20339ff..HEAD -- packages/web/src/store/meta.ts packages/web/src/store/persist.ts packages/web/src/store/__tests__/meta-legacy.test.ts packages/web/src/ui/ending/LegacyPick.tsx docs/RE_LIFE_PLAN_01.md`
> Compare changed files against the excerpts below before editing. Plan 006's
> stats-retry fields/actions in `meta.ts` are an expected ordering dependency:
> preserve them and reconcile the additive migration explicitly. Any other
> conflicting mismatch is a STOP condition, not permission to overwrite it.

## Status

- **Priority**: P2
- **Effort**: S
- **Risk**: LOW
- **Depends on**: plans/006-retry-ending-stats-submission.md (ordering only; shared `store/meta.ts`)
- **Category**: bug
- **Planned at**: commit `20339ff`, 2026-11-10

## Why this matters

Reloading an ending restores checked categories but resets the talent dropdown
independently; the next edit can overwrite the talent the player actually chose.
A chosen legacy also survives indefinitely when subsequent endings skip the
picker. Make metadata authoritative, expire a choice when the next distinct run
finishes, and use the engine's existing choices so the display matches gameplay.

## Current state

- `packages/web/src/ui/ending/LegacyPick.tsx:9-20` owns two independent state
  sources and duplicates the money calculation:

  ```tsx
  const slots = useMeta((s) => s.legacySlots);
  const [talent, setTalent] = useState(run.talents[0]!);
  const [selected, setSelected] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("relife.legacy." + run.runId) ?? "[]") as string[];
    } catch {
      return [];
    }
  });
  const highest = ATTR_IDS.reduce((a, b) => (run.attrs[a] >= run.attrs[b] ? a : b));
  const amount = Math.max(0, Math.min(3000, Math.floor(run.money / 10)));
  ```

  The same file's `save` writes category keys separately at lines 43-58;
  the dropdown updates local state and conditionally saves at lines 100-120.
  Existing copy is `一个天赋`, `一成存款`, the attribute name, and `+6`.
- `packages/web/src/store/meta.ts:18-38` defines `MetaData.v: 1` and
  `setLegacy(legacy: LegacyPick[]): void`; there is no originating run id.
  `migrateMeta` at lines 56-123 sanitizes stored collections/settings and legacy
  items. `setLegacy` at line 136 truncates to `legacySlots`.
  `recordRun` at lines 145-167 already has the required idempotency guard:

  ```ts
  recordRun: (dossier, state) => {
    const meta = get();
    if (meta.recordedRunIds.includes(state.runId)) return;
    const regretsResolved =
      meta.regretsResolved + dossier.regrets.filter((regret) => regret.done).length;
  ```

  Its update records counters, slots, summary, daily results and `recordedRunIds`,
  but does not clear legacy. Plan 006 adds independent stats-retry data here.
- `packages/web/src/store/persist.ts:3-5,17-23` uses stable storage keys and a
  shared writer that forcibly stamps the run version:

  ```ts
  export const RUN_KEY = "relife.run.v1";
  export const META_KEY = "relife.meta.v1";
  export const STORAGE_VERSION = 1;
  // Within writeStored(key, value):
  localStorage.setItem(key, JSON.stringify({ ...value, v: STORAGE_VERSION }));
  ```

  Therefore changing only `MetaData.v` would not persist a metadata version bump.
  Storage reads/writes already catch unavailable storage; importing the store
  does not require a DOM if a test supplies storage and modern Node's crypto.
- `packages/web/src/game/legacy.ts:13-29` supplies `legacyChoices(run)`:
  one item per run talent, one money item, one highest-attribute item.
  It uses `BALANCE.outcomes.legacyMoneyRate` and `legacyMoneyCap` and keeps the
  first highest attribute on ties. The current UI's tie rule agrees.
  `packages/web/src/game/balance.ts:46-53` defines slots 1/2/3 at resolved
  regrets 0/3/8, rate 0.1, cap 3000 and attribute bonus 6.
- `packages/web/src/game/types.ts:725-736` defines the unchanged engine contract:

  ```ts
  export type LegacyPick =
    | { kind: "talent"; id: TalentId }
    | { kind: "money"; amount: number }
    | { kind: "attr"; attr: AttrId };

  export interface MetaSnapshot {
    runs: number;
    lastRun: LastRun | null;
    legacy: LegacyPick[];
    regretsResolved: number;
  }
  ```

  `store/game.ts:25-36` passes `meta.legacy` into `newRun`. In
  `game/engine.ts:40-51,141-144`, `newRun` clones that snapshot and calls
  `applyLegacy` before returning. In `game/legacy.ts:32-49`, `applyLegacy`
  limits picks by slots, deduplicates talent ids and clamps money/attributes.
  Neither needs the new origin field. Do not change either engine function.
- `packages/web/src/ui/ending/Ending.tsx:20-27,67-80` records the ending from
  an effect; reload/remount can call `recordRun` again. Clearing must stay
  after the distinct-run guard. Plan 006 owns submission behavior there.
- `docs/RE_LIFE_PLAN_01.md:228-229` specifies:
  “累计释怀数解锁传承栏位：0 → 1 格，3 → 2 格，8 → 3 格。” and
  “结局页三选一带入下一局：本局的一个天赋 / 存款的一成（上限 3000）/ 最高属性初值 +6。”
  Interpret the expiry precisely as the interval between two distinct endings,
  not consumption on start: abandoned/restarted runs in that interval may reuse it.
- Tests use `describe`, `expect`, `test` from `vite-plus/test`; model fixtures on
  `packages/web/src/game/__tests__/regrets.test.ts:1-36,230-275` using `newRun`.
  `game/endings.ts:91-128` exports `evaluateEnding(state)` for a real dossier.
  `packages/server/src/__tests__/llm.test.ts:1-10` shows `vi.stubGlobal` cleanup.
  No DOM/UI test harness exists; do not add one for this fix.
- Follow `AGENTS.md`: use vite-plus tooling, no unnecessary secondary copy.
  Preserve layout, Tailwind classes and existing Sticker primitives. If changing
  player-facing Chinese, first read `humanizer-zh`; if redesigning UI, first read
  `design-taste-frontend` and `DESIGN.md` (a redesign is not part of this plan).

## Commands you will need

Run from the repository root. No install is needed.

| Purpose | Command | Expected on success |
|---|---|---|
| Focused regressions | `pnpm --filter @relife/web exec vp test run src/store/__tests__/meta-legacy.test.ts` | all new tests pass |
| Existing engine coverage | `pnpm --filter @relife/web exec vp test run src/game/__tests__/regrets.test.ts` | all existing tests pass |
| Fast web suite | `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` | all tests pass; baseline 9 files / 322 tests before other plans |
| Lint and types | `pnpm exec vp lint` | exit 0, no errors, no new warnings; baseline 59 warnings |
| Format touched files | `pnpm exec vp fmt <explicit-touched-paths>` | exit 0 |
| Format check | `pnpm exec vp fmt --check` | only pre-existing `docs/RE_LIFE_PLAN_01.md` failure until plan 001; no other file reported |
| Manual dev | `pnpm web:dev` and optionally `pnpm server:dev` | web loads; server is not needed for local legacy persistence |

Do not use `pnpm web:test`; its balance simulation is unnecessary here.

## Scope

**In scope** (only implementation files to modify/create):
- `packages/web/src/store/meta.ts`
- `packages/web/src/store/persist.ts` — only backwards-compatible writer version parameter
- `packages/web/src/store/__tests__/meta-legacy.test.ts` (create)
- `packages/web/src/ui/ending/LegacyPick.tsx`
- `docs/RE_LIFE_PLAN_01.md` — G11/A4 metadata contract only

`plans/README.md` may receive only this plan's completion status if you own the index.

**Out of scope**:
- Engine files, `MetaSnapshot`, `LegacyPick` union, run saves and storage key names.
- `Ending.tsx`, RPC, retry queue and stats accounting (plan 006 owns these).
- Daily-run policy, consuming legacy on start, RNG, balance tuning and UI redesign.
- New dependencies, UI testing frameworks, image assets or broad storage cleanup.

## Git workflow

- Branch: `advisor/007-fix-legacy-picker-state`.
- Commit each logical unit with short lowercase messages, e.g. `fix legacy expiry`.
- Do not push or open a PR unless instructed.

## Steps

### Step 1: Version and migrate authoritative legacy metadata

1. Read the post-006 `meta.ts` before editing and preserve all retry fields/actions.
   Define/export `META_VERSION = 2` if 006 still uses v1; otherwise use the next
   free metadata version. Type `MetaData.v` against that constant and return it
   from `migrateMeta`. Add `legacyRunId: string | null` to `MetaData` only.
2. Add optional `version = STORAGE_VERSION` to `writeStored(key, value, version)`;
   serialize that argument as `v`. Leave default behavior, `writeRun`, `readRun`,
   `RUN_KEY`, `META_KEY` and `STORAGE_VERSION = 1` unchanged. Pass `META_VERSION`
   at both metadata write sites (initialization and `update`).
3. Migration retains sanitized legacy only if it has a nonempty string
   `legacyRunId`; otherwise migrate to `legacy: []`, `legacyRunId: null`.
   Old saves cannot identify the source run, so discard unowned choices instead
   of inventing an origin from `lastRun` (which has no run id). Preserve the
   client id, settings, archives, counters, run ids and all plan-006 data.
   Use `BALANCE.outcomes.legacyMoneyCap` instead of the migration's duplicate 3000.
4. On initialization from a version older than `META_VERSION` (including missing
   metadata), remove only localStorage keys starting with `relife.legacy.`.
   Snapshot matching keys before removing them to avoid skipping shifted indexes.
   Catch unavailable storage as existing helpers do. Keep this side effect outside
   pure `migrateMeta`; do it before writing the migrated version marker. Current-
   version loads do not scan storage. Failed/unavailable storage stays nonfatal.
5. Start the focused test file now: stub a Map-backed localStorage with `length`,
   `key`, `getItem`, `setItem`, `removeItem`; use `vi.stubGlobal`, `vi.resetModules`
   and dynamic import to exercise initialization after seeding storage. Clean up
   globals/module state between tests. Cover old/current versions, orphan clearing,
   version round-trip, selective one-time prefix cleanup and unavailable storage.
   Test the writer default still stores run v1 while explicit metadata writes use
   `META_VERSION`. Do not install a DOM environment.

**Verify**: `pnpm --filter @relife/web exec vp test run src/store/__tests__/meta-legacy.test.ts` → migration/writer/cleanup tests pass.

### Step 2: Couple legacy writes to the finished run and expire on a new ending

1. Change the action signature to `setLegacy(runId: string, items: LegacyPick[])`.
   Its single update writes `legacyRunId: runId` and slot-truncated items together.
   Empty items still belong to that run; only expiry/migration resets origin to null.
2. In `recordRun` add `legacy: []` and `legacyRunId: null` to the successful first-
   recording update. Leave the duplicate guard before every mutation, so a repeated
   record of run N cannot erase a choice made after N was first recorded. Preserve
   stats retry behavior introduced by 006.
3. Add a small exported pure selector `legacyForRun(meta, runId): LegacyPick[]`
   accepting only `{ legacyRunId, legacy }`. Return the stored array for a matching
   origin and a shared stable empty array otherwise. UI and tests must use it;
   do not create a new `[]` inside a subscribed Zustand selector on every read.
4. Update the sole UI action call now to pass `run.runId` (the full state cutover
   follows in step 3), so this commit stays type-correct.
5. Add direct store tests with real `newRun`/`evaluateEnding` fixtures for distinct
   and duplicate recordings. If the live post-006 store truly cannot be imported
   without a DOM, extract its record/set transitions into pure functions within
   `meta.ts`, call them from production actions, and test them; do not test a
   parallel reimplementation. No fake dossiers or broad `as unknown as` fixtures.

**Verify**: `pnpm --filter @relife/web exec vp test run src/store/__tests__/meta-legacy.test.ts` → a second distinct ending clears both fields; a duplicate ending preserves a choice picked in between; all prior tests pass.

### Step 3: Derive picker state and displayed amounts from authoritative sources

1. Remove `selected` component state, its initializer and every per-run storage
   read/write from `LegacyPick.tsx`. Subscribe to slots and use
   `legacyForRun(meta, run.runId)` for selected items. Derive selected categories
   from their `kind`, and the active talent from the stored talent item.
2. A local `draftTalent` is allowed only for previewing an unselected talent
   category. Display `storedTalent?.id ?? draftTalent`, with the first run talent
   as the initial preview. It must never override a stored talent after reload.
   On dropdown changes, update the draft; when talent is selected, immediately
   persist the new id together with the other current selections. No syncing
   effect or second persisted state is needed. On another run's ending no category
   is selected, even if the store still contains that other run's choices.
3. Build picks from `legacyChoices(run)`: use its talent items as dropdown options,
   its money item for both persisted amount and formatted money label, and its
   attribute item for attribute identity/name/sticker. Use
   `BALANCE.outcomes.legacyAttrBonus` to produce the `+6` label. Remove `ATTR_IDS`,
   the duplicated highest-attribute calculation, cap/division literals and `+6`
   literal. Preserve existing Chinese copy and visual treatment; current numbers
   are correct. Do not change `BALANCE` or consume RNG in the UI.
4. `save` calls `setLegacy(run.runId, items)` once. Preserve current slot behavior:
   deselect clicked picks, add below capacity, replace at capacity only when there
   is one slot, otherwise leave the choice unchanged. Keep existing category order
   (talent, money, attr) when assembling items and preserve the stored talent while
   changing money/attribute. Use proper discriminant narrowing, not unchecked casts.
5. Extend tests: store a non-first talent, serialize metadata, migrate/reload it,
   call the same `legacyForRun` selector used by the UI and assert that talent is
   restored; add another pick through `setLegacy` and assert the talent stays.
   Also assert mismatched run ids select nothing. Actual dropdown rendering is
   checked manually below, not claimed from a selector-only test.

**Verify**: `pnpm --filter @relife/web exec vp test run src/store/__tests__/meta-legacy.test.ts src/game/__tests__/regrets.test.ts` → all tests pass; `pnpm exec vp lint` → no errors or new warnings.

### Step 4: Document the lifecycle and complete regression checks

1. Update only the G11 legacy bullet and A4 metadata description in
   `docs/RE_LIFE_PLAN_01.md`: note the origin id, restore behavior and expiry on
   the next distinct ending; mention old unowned picks are discarded on migration.
   Use `humanizer-zh` for these Chinese edits. Keep all balance values unchanged.
2. Run the manual script below; record results in the handoff, including storage
   availability and the exact non-first talent selected. Do not claim unrun checks.
3. Format only touched files, run the fast suite/lint/format check once, and update
   the plan's index status if that is your responsibility.

**Verify**: `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` → all pass; `pnpm exec vp lint` → no errors/new warnings; `pnpm exec vp fmt --check` → no unrelated format failures, subject to the documented spec-file baseline.

## Test plan

- New `store/__tests__/meta-legacy.test.ts` uses vite-plus/test and Node storage
  stubs. Minimum regressions: reload preserves a non-first talent; next distinct
  ending clears legacy and origin; recording the same run twice preserves legacy
  selected between calls. Assert counters/run ids remain idempotent too.
- Cover slot truncation, mismatched origin, empty selection, migration preservation
  of unrelated metadata (including post-006 queue), orphan migration, writer
  versions, selective prefix cleanup once, and unavailable-storage nonfatal behavior.
- Existing `game/__tests__/regrets.test.ts` remains unchanged and passes, covering
  authoritative choices, bounds and application. Add no balance simulation run.
- Manual script using `pnpm web:dev`:
  1. Complete a run with at least two talents (use the existing development
     auto-graduate control if desired). If a second slot is not unlocked, in a
     disposable browser profile set saved `regretsResolved` to 3 and reload;
     migration recomputes slots. Do not alter committed fixtures for this.
  2. Select talent and choose a talent other than the first. Inspect
     `JSON.parse(localStorage.getItem('relife.meta.v1'))`: its origin must equal
     the finished run's id and its talent item must equal the displayed talent.
  3. Reload. Confirm talent remains checked and the dropdown shows that same id.
     Toggle money while retaining talent (two slots), inspect metadata again and
     confirm the talent id did not revert. Confirm no `relife.legacy.*` keys exist.
  4. Reload again; the idempotent ending record must not clear either selection.
     Start the next run, verify inherited effects, finish it and skip the picker.
     Confirm legacy is `[]` and origin null; another start must not inherit old picks.

## Done criteria

- [ ] `setLegacy` takes run id everywhere; no old signature/call remains.
- [ ] The UI has no `relife.legacy.*` storage access or independently saved categories.
- [ ] Origin/selection persist together; reload and option toggles retain non-first talent.
- [ ] A first distinct record clears both fields; duplicate records preserve both.
- [ ] Migration removes only old picker keys once and preserves unrelated metadata.
- [ ] Metadata round-trips its new version; run persistence still round-trips v1.
- [ ] UI amounts/attribute identity come from `legacyChoices`/`BALANCE`; engine shape unchanged.
- [ ] Focused and fast tests pass; lint has no errors or added warnings; manual script passes.
- [ ] Scope and index ownership rules followed; lifecycle docs updated.

## STOP conditions

Stop and report without improvising if:
- Unexplained drift conflicts with these excerpts or post-006 retry fields cannot be preserved.
- `applyLegacy` or `newRun` depends on the shape of `meta.legacy` in a way not listed
  above (the listed dependencies are cloning, slot slicing, discriminated kinds,
  ids/amount/attribute fields, deduplication and clamps).
- `setLegacy` has additional live callers or the finished run can have no valid
  talent, requiring behavior beyond the existing picker contract.
- A metadata version conflict cannot be solved by selecting the next free version
  while preserving current fields, or writing a version requires changing run keys/versions.
- A verification fails twice after a reasonable scoped correction, or an out-of-
  scope file is required beyond the stated index update.

## Maintenance notes

- Origin belongs to the mutable archive store, not the immutable engine snapshot.
  Review the duplicate-record guard before the clear whenever ending recording changes.
- Do not later consume legacy on start without an explicit product decision:
  this lifecycle intentionally allows restarts before the next ending.
- Future balance changes must flow through `legacyChoices`/`BALANCE`; a new pick
  kind requires coordinated UI, migration and engine updates, not a local label patch.
- Old metadata lacks origin and loses that single unowned choice on migration;
  archives/settings and newer owned picks remain intact. Keep cleanup narrowly prefixed.
