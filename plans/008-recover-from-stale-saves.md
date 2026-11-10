# Plan 008: Recover from saved references to removed content

> **Executor instructions**: Follow this plan step by step. Run every verification
> command and confirm its expected result before proceeding. Honor the STOP
> conditions instead of improvising. The reviewer maintains `plans/README.md`;
> report completion so they can update this plan's status row.
>
> **Drift check (run first)**: `git diff --stat 20339ff..HEAD -- packages/web/src/game/validate.ts packages/web/src/game/__tests__/validate.test.ts packages/web/src/store/persist.ts packages/web/src/store/meta.ts packages/web/src/store/__tests__/stale-saves.test.ts packages/web/src/ui/RecoveryError.tsx packages/web/src/routes/__root.tsx packages/web/src/index.tsx docs/RE_LIFE_PLAN_01.md`
> Compare changed files against the excerpts below. Plan 007 deliberately changes
> `store/meta.ts` first: preserve its picker-state correction and apply this plan
> to the resulting migration. That known ordering change is not a STOP; unrelated
> or unexplained mismatches are.

## Status

- **Priority**: P2
- **Effort**: M
- **Risk**: LOW
- **Depends on**: plans/007-fix-legacy-picker-state.md (shared `store/meta.ts`; ordering only)
- **Category**: bug
- **Planned at**: commit `20339ff`, 2026-11-10

## Why this matters

A save can outlive a content id. Today a removed card, major, talent, or ending can
crash a returning player's run, or even the title page. Validate run references
before resuming, salvage valid metadata, and provide two usable escape actions
when rendering still fails. Do not change content ids or introduce save versions.

## Current state

- `packages/web/src/store/persist.ts:34-52` checks only the save envelope and a few fields:

  ```ts
  if (
    typeof run.seed !== "string" ||
    typeof run.runId !== "string" ||
    !run.rng ||
    !run.board ||
    !Array.isArray(run.hand)
  ) {
  ```

- `packages/web/src/store/meta.ts:18-30,56-123` defines `MetaData`, not `MetaState`.
  Its archive collections are `endings`, `titles`, `combos`, and `deskSeen`;
  `regretsResolved` is a count, not a regret-id collection. Migration accepts any
  string ending/talent id and currently slices legacy before registry validation:

  ```ts
  const dailyDone = Object.fromEntries(
    Object.entries(record(saved.dailyDone)).filter(([, id]) => typeof id === "string"),
  ) as Record<string, EndingId>;
  const last = record(saved.lastRun);
  ```

- `packages/web/src/routes/index.tsx:56-57,121,153-154` takes `dailyEnding` from
  `meta.dailyDone` and directly reads `ENDINGS[dailyEnding].sticker` and `.name`.
- `packages/web/src/game/events.ts:196-222` constructs `rare_senior` from the
  saved `majorId`, `endingId`, and `topCardId`; those references must remain safe.
- `packages/web/src/game/types.ts:715-843` defines `LastRun`, `MetaSnapshot`, `RunState`, and `Dossier`, including nested reroll snapshots, events, AI, finals/breaks, history and desk messages.
- `packages/web/src/content/index.ts:43-92,185-245` exports registries, `NIGHT_TOPICS` and `EVENT_BY_ID`. Match its own-key checks and recursive `Cond`/`Effect` traversal, not prose/balance validation or `validateContent()` itself.
- There is no family registry: use `BALANCE.economy.allowance` in `packages/web/src/game/balance.ts:183`. `content/tracks.ts:3-11` includes `none`; run track also permits null.
- `packages/web/src/ui/stage/Resolve.tsx:18-23` and `ui/ending/DeskComposer.tsx:10-22` directly dereference saved template indices. Banks live in `content/desk.ts:3-94`.
- `packages/web/src/game/summary.ts:163-169` projects `card_<id>` counter keys into `LastRun.topCardId`; validate those suffixes too.
- `packages/web/src/content/events/milestone.ts:626-629` indexes result copy by saved track/tier; `ui/primitives/Panel.tsx:30-39` indexes rarity chrome. Include those enum keys below.
- `packages/web/src/store/game.ts:40-43` already provides the correct discard API:

  ```ts
  abandon: () => {
    removeStored(RUN_KEY);
    set({ run: null });
  },
  ```

- `packages/web/src/routes/__root.tsx:9-11` sets only `component: Root`;
  `packages/web/src/index.tsx:8-11` sets only `routeTree` and `context`.
  Installed TanStack Router supports both error hooks. In
  `packages/web/node_modules/@tanstack/react-router/src/Match.tsx:85-86`:

  ```ts
  const routeErrorComponent =
    route.options.errorComponent ?? router.options.defaultErrorComponent
  ```

  `react-router/src/router.ts:26-33` types `defaultErrorComponent`.
  The installed `@tanstack/router-core@1.171.39` source,
  `node_modules/.pnpm/@tanstack+router-core@1.171.39/node_modules/@tanstack/router-core/src/route.ts:1616-1620`, declares:

  ```ts
  export type ErrorComponentProps<TError = ErrorBoundaryTypes['error']> = {
    error: TError
    info?: { componentStack: string }
    reset: () => void
  }
  ```

- Test patterns: `game/__tests__/events.test.ts:1-10` imports from `vite-plus/test`;
  `game/bot.ts:379-414` provides `playUntil(state, policy, stop)` using real actions.
- `AGENTS.md:3-7` requires the Chinese-copy/design skills, Base UI and Tailwind: “Avoid unnecessary secondary labels and descriptions. Let the layout do the explaining.” `DESIGN.md` specifies warm paper, near-black text and blue actions. `ui/primitives/Button.tsx:1-25` supplies 44px targets, focus and motion behavior.
- `docs/RE_LIFE_PLAN_01.md:170-174,604-606` documents storage and explicitly excludes marketing gate scripts for this game UI.

## Commands you will need

Run from the repository root. Do not install dependencies or use guessed scripts.

| Purpose | Command | Expected on success |
| --- | --- | --- |
| Pure validator tests | `pnpm --filter @relife/web exec vp test run src/game/__tests__/validate.test.ts` | all cases pass |
| Storage wiring tests | `pnpm --filter @relife/web exec vp test run src/store/__tests__/stale-saves.test.ts` | all cases pass |
| Fast web regression | `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` | all files pass; baseline 322 tests before additions |
| Lint + type-check | `pnpm exec vp lint` | exit 0, no new errors or warnings; baseline 59 warnings |
| Format changed files | `pnpm exec vp fmt <explicit touched paths>` | exit 0 |
| Format check | `pnpm exec vp fmt --check` | no failures except existing `docs/RE_LIFE_PLAN_01.md` baseline if plan 001 has not landed |
| Production integration | `pnpm web:build` | exit 0 |
| Manual browser checks | `pnpm web:dev` | Vite serves the game; use its printed local URL |

Do not run the slow full `pnpm web:test` simulation for this persistence-only change.

## Suggested executor toolkit

- Read `humanizer-zh` before player copy and the existing content style rules.
- Read `design-taste-frontend` and `DESIGN.md` for the small recovery screen;
  do not add marketing assets, gate files, new art, or page redesigns.
- Re-read the installed router source above before wiring its error component.

## Scope

**In scope** (only these final implementation changes):
- `packages/web/src/game/validate.ts` (create; pure validators)
- `packages/web/src/game/__tests__/validate.test.ts` (create)
- `packages/web/src/store/persist.ts`
- `packages/web/src/store/meta.ts`
- `packages/web/src/store/__tests__/stale-saves.test.ts` (create; focused wiring tests)
- `packages/web/src/ui/RecoveryError.tsx` (create; shared recovery component)
- `packages/web/src/routes/__root.tsx`
- `packages/web/src/index.tsx`
- `docs/RE_LIFE_PLAN_01.md` (G8 persistence paragraph only)

**Out of scope**: content ids/data, storage keys/versions, reducer behavior, server
validation, network response validation, title-page layout, plan 007's picker
logic, plan 014's broader persistence suite, generated route tree, dependencies.
Do not sprinkle optional chaining across UI consumers to conceal invalid saves.

## Git workflow

- Branch: `advisor/008-recover-from-stale-saves`.
- Commit each step/logical unit with short lowercase messages, such as
  `validate saved content references` and `add save recovery screen`.
- Do not push or open a PR unless instructed.

## Steps

### Step 1: Add pure reference validation and metadata sanitization

Create `game/validate.ts`, with `validRun(state: RunState): boolean` and
`sanitizeMeta(meta)` exported. These must use no store imports, storage, React,
network, time, randomness, or input mutation. Use small private helpers and
own-property registry membership, not `id in registry` (which accepts prototypes).
Guard containers before iteration so malformed persisted data returns false
rather than throwing; do not turn this into a general numeric-schema project.

Define the sanitizer's input as a structural game-layer contract containing
`MetaSnapshot` plus `endings`, `titles`, `combos`, `dailyDone`, `deskSeen` and
`legacySlots`; a generic return can preserve the store's additional fields.
Do not import `MetaData` from `store/meta.ts`, even as a type.

Implement the following exhaustive saved-reference inventory:

| Saved location | Validation source / rule |
| --- | --- |
| `majorId`, `majorOptions[]`, `adjustMajor` | `MAJORS` |
| `talents[]`, `talentOptions[]` | `TALENTS` |
| `family`; nullable `track`; nullable `trackTier` | own keys of `BALANCE.economy.allowance`; `TRACKS` including `none`; tier `S`/`A`/`B`/`F`, allowing only `null` as absence |
| `dossier.tier`, `dossier.rarity`; embedded event `pool` | nullable tier as above; rarity `n`/`r`/`sr`/`ssr`; own keys of `BALANCE.events.pool` |
| `roommates[]`, `npcs` keys, nullable `crush` | `NPCS`; roommates must be roommate ids; crush only `xinghe`/`xiazhi`; require the current NPC entries to exist, not only that existing keys are known |
| `clubs[].id` | `CLUBS` |
| `deck[]`, `discard[]`, `hand[]`, every `board[slot].card`, `history[].cards[]` | `CARDS`; only hand permits `null`, board card may be absent |
| `board`/`placedFrom` slot keys, `resolve[].slot`; board block ids | `SLOTS`, all six board entries present; `junxun`/`tangping`/`biyeshe` |
| `regrets[]`; `resolve[].combo` | `REGRETS`; `COMBOS` |
| `finals.options[]`, optional result strategy, optional `askNpc` | `STRATEGIES`, `NPCS` |
| `breakState.options[]`, optional result id | `BREAKS` |
| `nightTalk.npc`, `.topic` | `NPCS`, exact topic ids from `NIGHT_TOPICS` |
| `forcedQueue[].id` | `EVENT_BY_ID` (these really are registry references) |
| `meta.lastRun` and `meta.legacy` in every run | validate the compact last-run fields and legacy rules below; do not silently mutate a run to repair it |
| `dossier` when present | ending/major/title/combo/regret/NPC ids against their registries; nullable track against `TRACKS`; NPC line tier 0–3 |
| `event.def`, all `ai` scene/ping definitions | validate embedded reference fields as described below; definitions are not necessarily registry events |
| `event.rerollBase` | recursively validate its whole saved run; JSON saves have no cycles |
| `desk[]`, nullable `deskNote` | known major/ending; integer template index in `DESK_TEMPLATES`; each required placeholder's integer word index in its `DESK_WORDS` bank |
| `resolve[].deltas`, event/break result deltas | NPC ids against `NPCS`; delta keys against `ATTRS` plus `stress`, `money`, `luck`, `track` |
| attribute-record keys; `card_<id>` / `combo_<id>` counter suffixes | `ATTRS` (require current attribute entries); `CARDS` / `COMBOS`, including nested saved summaries |

For embedded `EventDef`, validate optional speaker (`NPCS`), scene (`SCENES` from
`content/scenes.ts`), and arc (`NPCS` for arc pool, `CLUBS` for club pool).
Traverse event/choice conditions, `choice.check.attr`, and both ok/fail outcomes.
Recursively visit `Cond.all/any/not` and effect `then/else`/`when`. Check ids in
conditions (`attr`, major, club, track, talent, family, npc, beat, clubBeat) and
effects (`attr`, npc, meet, addCard/removeCard, joinClub, setTrack/setMajor, beat,
queue) against the corresponding sources above. Preserve documented NPC selector
sentinels: condition `crush`; effect `crush`, `roommate_random`, `roommates`.

Do NOT require embedded `def.id` or `seen[]` ids to belong to `EVENT_BY_ID`:
AI events and the synthesized `rare_senior` are legitimate. `seen`, arbitrary
flag/counter names, log prose, message/run/client ids, and `deskLiked` are opaque
history, not registry keys. Sticker ids produce sprite fragment URLs rather than
registry property reads; do not invent a runtime sticker registry or change art.

`sanitizeMeta` returns a new object preserving unrelated values. Null `lastRun`
if major, ending, top card, track, attribute keys, or projected content counter
suffixes are invalid. Filter unknown talent legacy choices and invalid attr
choices; preserve valid money choices and existing bounds. Filter archive ending
keys, title/combo arrays and `dailyDone` values using the registries. Filter stale
`deskSeen` messages with the shared desk-reference helper. There is no top-level
regret collection to invent: preserve `regretsResolved`. Filter legacy before
applying `legacySlots`; preserve the surviving order and valid archive counts.

Add `game/__tests__/validate.test.ts`; use `playUntil(newRun(...), "grinder", "plan")`
for an actual bot-produced mid-run fixture and a fixed seed, not a partial cast.
Use fresh clones for corruptions. Include the cases in the Test plan below.

**Verify**: run the pure validator test command and `pnpm exec vp lint` → all new
cases pass, no new errors/warnings, no browser/store imports in `game/validate.ts`.

### Step 2: Enforce the boundary when loading persisted state

In `persist.ts`, keep the current version/envelope checks and storage-failure
behavior. After the envelope check, call `validRun(run)`; on false remove
`RUN_KEY` and return null. Valid saves must return unchanged; never repair deck
contents or change RNG streams. Keep `STORAGE_VERSION`, `RUN_KEY` and `META_KEY`.

In `meta.ts`, finish the existing shape migration by returning
`sanitizeMeta(migratedData)`. Move/remove the earlier legacy `.slice(...)` so
unknown ids cannot consume a slot before the sanitizer filters them. Preserve
plan 007's migrated picker semantics, all settings, `clientId`, run records,
counts, and `legacySlotsFor` thresholds. The existing module initialization
already writes the sanitized result back; do not add another persistence path.

Create focused `store/__tests__/stale-saves.test.ts`. Install a Map-backed
`localStorage` stub before dynamically importing `persist`/`meta`; restore globals
and reset modules after each case. This isolates meta's import-time read/write.
Use `vi`/hooks from `vite-plus/test`; do not add jsdom or dependencies. Cover
invalid saved card deletion, valid round trip, and migration actually invoking
the sanitizer (bad daily ending/last run removed, good archive data retained).

**Verify**: run both focused test commands and `pnpm exec vp lint` → all pass;
storage rejection removes only the run key, metadata is retained and sanitized.

### Step 3: Wire a small, usable router recovery screen

Create `ui/RecoveryError.tsx`, exporting one component typed with the installed
router's `ErrorComponentProps`. Use `useRouter`, not route-specific data hooks.
Render a paper background, centered single column, one line
`这一页出了点问题。`, and exactly two existing `Button` primitives:
`回到首页` (primary) and `放弃这一局` (utility). No stack trace, second description,
new art, extra badge, or custom button system. Keep equal padding, visible focus,
44px targets and narrow-screen fit; run copy through `humanizer-zh`.

Share a home action: navigate to `/` with `replace: true`, then reset once navigation
settles so the broken `/play` tree is not retried first. Home retains the run.
Abandon first calls `useGame.getState().abandon()` (storage and live store), then
uses the same home action. Never clear metadata, call `localStorage.clear()` or
reuse `start()`. Handle the navigation promise using the existing event-handler
convention; no error-message retry loop.

Set this component as `errorComponent` in `routes/__root.tsx` and
`defaultErrorComponent` in `index.tsx`, so child matches also use it.
Preserve context/providers, regardless of whether plan 015 lands.

**Verify**: `pnpm exec vp lint` and `pnpm web:build` → exit 0; perform the boundary
manual checks below → both actions leave the error screen and preserve/clear the
run as specified. Do not leave any injected exception or override enabled.

### Step 4: Document the policy and run final regression checks

Update only the G8 persistence paragraph in `docs/RE_LIFE_PLAN_01.md`: stale
run references discard only the current run; metadata is sanitized selectively;
the error screen offers home and abandon without erasing the archive. Preserve
the existing version/key wording. Use `humanizer-zh` for the Chinese edit.

Format explicit implementation paths with `vp fmt`; do not reformat the entire
large spec to fix an unrelated baseline. Then run the fast web regression,
lint, and format check. If a prior step's build already passed and no source
changed since, do not repeat it. Review the final changed-path list once.

**Verify**: fast web regression and `pnpm exec vp lint` → pass; format check →
no new failing paths; `git diff --name-only` → only scoped implementation files
plus this plan if supplied uncommitted by the reviewer.

## Test plan

- Pure tests: bot-produced plan-phase run passes without mutation; JSON round
  trip passes; fresh intake and a bot-completed ending also pass.
- Separate unknown card in deck, hand, discard and board; unknown major and
  talent each fail. Table-drive the other inventory locations, including NPC,
  family/track, clubs, finals/break/topic, queue, history, dossier, resolve combo,
  deltas, nested reroll state, embedded effect/condition, and desk template.
- Verify prototype names such as `toString` fail registry membership. Null hand
  holes, nullable track/crush, valid generated event ids and valid AI definitions
  pass. A missing container/NPC entry returns false without throwing.
- Sanitizer: unknown `dailyDone` ending dropped, bad `lastRun` nulled independently
  for major/ending/top card/track, unknown talent/archive ids removed, valid
  legacy after an invalid entry still fills the slot, stale desk message dropped.
  Good complete metadata remains deeply equal and the input remains untouched;
  settings, counts, opaque ids and unrelated dates survive. Sanitizing twice is
  deeply equal to sanitizing once.
- Storage wiring: tests from step 2 establish deletion and migration integration,
  not only the pure helpers. Keep plan 014's separate persistence tests intact.
- Manual stale card: in DevTools, create a normal saved run, then execute
  `const r = JSON.parse(localStorage.getItem('relife.run.v1')); r.deck.push('__removed_card__'); localStorage.setItem('relife.run.v1', JSON.stringify(r)); location.assign('/');`.
  After reload the title renders, there is no `继续`, and the run key is absent.
- Manual daily ending: set a bogus value in today's `dailyDone` entry of
  `relife.meta.v1` (date key is YYYYMMDD in Asia/Shanghai), reload `/`, and check
  the title and daily control render. The bogus entry is removed, other metadata
  remains, and starting a new run works.
- Boundary manual check: use DevTools Local Overrides outside the repository to
  inject a one-shot render exception into the served Play component. Gate it
  with a sessionStorage marker and remove the marker before throwing. With a
  valid saved run, visit `/play`, check the one-line/two-button screen, press
  `回到首页`, then confirm `继续` and the same saved run remain. Re-arm the marker,
  revisit `/play`, press `放弃这一局`, and confirm home has no `继续`, the run key
  is gone, and the archive/settings remain. Repeat a one-shot throw on the title
  component to exercise home recovery when already at `/`. Disable all overrides.
  Check keyboard operation and 390px layout as part of this same manual pass.

## Done criteria

- [ ] `validRun` covers the inventory, rejects stale references without throwing,
      and leaves valid states and RNG unchanged.
- [ ] `readRun` removes rejected saves; `migrateMeta` returns/persists sanitized
      metadata and retains good data, including plan 007's picker correction.
- [ ] Both router error hooks use the same screen; the two manual recovery
      actions have distinct, verified keep-run/discard-run behavior.
- [ ] Focused tests and the fast web regression pass; lint has no new errors or
      warnings; the web build passes; format check has no new failing paths.
- [ ] Stale-card and bogus-daily-ending DevTools scripts no longer crash home.
- [ ] G8 documents recovery; no ids, versions, keys, generated files, unrelated
      source or dependencies changed; no test exception/override remains.
- [ ] Report completion and checks to the reviewer for the plan-index update.

## STOP conditions

Stop and report, rather than adding unplanned fallbacks, if:

- A registry lookup using a saved id or numeric reference is discovered that is
  not enumerated in the inventory, including an indirect projection from history.
- Installed TanStack Router lacks per-route/default error-component APIs or the
  reset contract described here; do not guess a replacement API.
- In-scope code has unexplained drift beyond the expected plan 007 migration
  edit, or a fix requires files outside Scope.
- A legitimate bot/AI/generated state cannot pass without inventing content ids
  or relaxing a registry check for an actually dereferenced value.
- A step verification fails twice after a reasonable fix attempt.

## Maintenance notes

Update validators and tests whenever saved reference fields or registries change.
Review nested reroll snapshots, desk indices, counter-to-card projection,
filter-before-slot ordering and keep-run/discard-run behavior. Embedded AI/senior
events are snapshots, not registry ids. Network contracts and general schema
hardening remain separate; never reset the archive/settings as a shortcut.
