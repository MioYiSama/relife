# Plan 012: Vary recurring crises and show due crises after final-semester milestones

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm its expected result before moving on.
> If a STOP condition occurs, stop and report; do not improvise.
> When done, update only this plan's status row in `plans/README.md`, unless
> the operator says the advisor maintains the index.
>
> **Drift check (run first)**:
> `git diff --stat 20339ff..HEAD -- packages/web/src/game/types.ts packages/web/src/game/events.ts packages/web/src/game/engine.ts packages/web/src/game/finals.ts packages/web/src/content/events/crisis.ts packages/web/src/content/index.ts packages/web/src/content/STYLE.md packages/web/src/game/__tests__/events.test.ts packages/web/src/game/__tests__/content.test.ts packages/web/src/game/__tests__/finals.test.ts plans/README.md`
> Compare changed implementation sections with the excerpts below. Plan 002
> must already have landed: its documented free-pick changes in `events.ts`
> and associated tests are expected drift, not permission to overwrite them.
> Administrative index changes are also expected. Any other mismatch is a
> STOP condition. Never restore the HEAD-20339ff free-pick implementation.

## Status

- **Priority**: P3
- **Effort**: M
- **Risk**: MED
- **Depends on**: plans/002-storylet-pacing.md (both edit `pickEvent`)
- **Category**: bug
- **Planned at**: commit `20339ff`, 2026-11-10

## Why this matters

An out-of-tree probe using the repository's bots, AI off, measured 1,000 runs
per policy: 22% of random runs showed identical crisis text at least three
times, sometimes six; 9.6% of grinder runs showed at least three breakdown
scenes. These are supplied measurements, not commands to reproduce here.
All three turns of semester 7 have fixed milestones, which currently prevent
due forced events from playing at all. This change acknowledges recurring
crises and gives one due forced event a slot after each final-semester milestone
without changing any balance numbers.

## Current state

- `packages/web/src/game/types.ts:397-422` defines `EventDef`, with `text:
  string[]` but no repeat-copy field. `ActiveEvent` at lines 647-662 already
  holds the current definition and outcome; no additional state is needed.
- `packages/web/src/content/events/crisis.ts` contains ten crises: breakdown,
  broke_1, broke_2, sick, retake, counselor, chufen, breakup, dorm, home.
  `getRetakeEvent` at lines 365-381 spreads the authored retake definition and
  overrides only its choices/check DC. Repeat copy therefore survives generation.
- `packages/web/src/game/events.ts:44-45,145-147` constructs crisis definitions
  through `milestone`; put repeat selection after the retake replacement:

  ```ts
  if (id === "crisis_retake") e = getRetakeEvent(s.sem, MAJORS[s.majorId].difficulty);
  return e;
  ```

- `packages/web/src/game/events.ts:181-196` chooses fixed milestones first.
  The semester-7 entries are `7:0 → ms_result`, `7:1 → ms_thesis`, and
  `7:2 → ms_farewell`. The queue block at lines 227-234 runs only if no event
  has already been chosen:

  ```ts
  if (!e) {
    s.forcedQueue.sort((a, b) => a.due.sem * 3 + a.due.turn - (b.due.sem * 3 + b.due.turn));
    const due = s.forcedQueue.findIndex((x) => x.due.sem * 3 + x.due.turn <= s.sem * 3 + s.turn);
    if (due >= 0) {
      const [q] = s.forcedQueue.splice(due, 1);
      e = milestone(s, q!.id);
    }
  }
  ```

- `packages/web/src/game/events.ts:283,322-324` records an id in `seen` when
  its choice resolves, sets `event_was_ping`/`event_was_dorm`, and enters
  `outcome`. Therefore repeat means previously resolved, not merely queued.
- `packages/web/src/game/engine.ts:373-386` handles outcome acknowledgement:

  ```ts
  case "outcome": {
    const id = s.event!.def.id;
    if (s.flags.event_was_dorm) {
      s.flags.event_was_dorm = false;
      semesterIntro(s);
    } else if (["ms_first_result", "ms_transfer", "ms_track", "ms_recheck"].includes(id)) {
      startPlan(s);
    } else if (s.flags.event_was_ping) {
      s.flags.event_was_ping = false;
      afterWeek(s);
    } else if (!pickPing(s)) afterWeek(s);
    break;
  }
  ```

  The reducer does not leave `event` directly for a ping: `choose` calls
  `resolveChoice`, enters `outcome`, and only `ack` advances. Chain at that
  last acknowledgement branch, not when selecting or resolving a choice.
- Queue-site inventory:
  - `game/effects.ts:13-16` already rejects a waiting duplicate id, retaining
    its original due date. `applyEffects` delegates queue effects there
    (line 115).
  - `game/board.ts:332-350` already uses this guarded helper for broke_1/2,
    breakdown, counselor, sick, dorm, and breakup. Counselor additionally
    has a once-per-semester flag. Do not change these thresholds or flags.
  - `content/events/crisis.ts:213` queues chufen through `applyEffects`, so
    it is guarded. `content/events/milestone.ts:335,342` queues `ms_cet`
    through the same helper; the forced queue is not crisis-only.
  - `game/finals.ts:125-128` directly pushes retake on a failed taught
    semester, with no duplicate guard. This is the missing guard.
  - `game/engine.ts:95,141` initializes an empty queue and pushes one home
    crisis once during `newRun`, before `applyLegacy`; no waiting duplicate
    is possible there. Leave that initializer unchanged.
- `packages/web/src/content/index.ts:198-203,319-325` has a reusable `lines`
  validator for text limits/pronouns, but no `again` validation.
- Tests use `vite-plus/test`; follow `game/__tests__/events.test.ts:26-38`
  (the unchanged fixed-milestone displacement regression), `content.test.ts`
  `fixture`/`localErrors` helpers (lines 15-43), and `finals.test.ts:98-105`
  (`takeScore`). `mods.test.ts:764-785` already verifies duplicate queue
  effects retain the first due date and cross-semester arithmetic.
- `packages/web/src/content/STYLE.md:3-13` requires `humanizer-zh`, second
  person/present tense, concrete details, no gendered pronouns or self-harm
  details, and rest/help-seeking for emotional distress. Normal event bodies
  are 60–160 characters, at most three paragraphs. Write repeat bodies as
  one or two sentences within those limits; do not alter choices/effects.

## Commands you will need

Run from the repository root. No dependency installation is needed.

| Purpose | Command | Expected on success |
|---|---|---|
| Event tests | `pnpm --filter @relife/web exec vp test run src/game/__tests__/events.test.ts` | All tests pass, including plan 002 regressions |
| Content tests | `pnpm --filter @relife/web exec vp test run src/game/__tests__/content.test.ts` | All tests pass; authored content validates |
| Finals tests | `pnpm --filter @relife/web exec vp test run src/game/__tests__/finals.test.ts` | All tests pass |
| Fast web suite | `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` | All non-simulation tests pass |
| Full simulation gate | `pnpm web:test` | All tests pass, including 12,000-run simulation; run once after all changes |
| Lint/types | `pnpm exec vp lint` | Exit 0; no new errors/warnings (59 warnings at planning baseline) |
| Format touched files | `pnpm exec vp fmt <explicit touched paths>` | Exit 0; never format the whole repository |
| Format check | `pnpm exec vp fmt --check` | Exit 0 after plan 001; otherwise only `docs/RE_LIFE_PLAN_01.md` may be reported |

## Suggested executor toolkit

- Read and use the `humanizer-zh` skill before writing any Chinese copy,
  including the short copy-style documentation addition.
- Read `packages/web/src/content/STYLE.md`; keep pure engine code independent
  of React, stores, UI, network calls, and wall-clock time.

## Scope

**In scope** (implementation files allowed to change):
- `packages/web/src/game/types.ts`
- `packages/web/src/game/events.ts`
- `packages/web/src/game/engine.ts`
- `packages/web/src/game/finals.ts`
- `packages/web/src/content/events/crisis.ts`
- `packages/web/src/content/index.ts`
- `packages/web/src/content/STYLE.md` (one repeat-copy convention)
- `packages/web/src/game/__tests__/events.test.ts`
- `packages/web/src/game/__tests__/content.test.ts`
- `packages/web/src/game/__tests__/finals.test.ts`
- `plans/README.md` (only this plan's administrative status row)

**Out of scope**:
- `balance.ts`, simulation thresholds, bot policies, choice labels, outcome
  text, choice costs/conditions/checks/effects, and crisis trigger thresholds.
- `board.ts` and `effects.ts`: existing guards already satisfy the contract.
- New phases, saved-state fields/version/migrations, UI, AI/server changes,
  random repeat-variant selection, global cooldowns, or occurrence caps.
- Repairing duplicate entries already present in old saves or draining the
  entire backlog at graduation. The cap is one chained forced event per turn.
- Reworking plan 002's picker/pacing or changing behavior outside semester 7.

## Git workflow

- Branch: `advisor/012-crisis-variety-and-final-semester`.
- Commit per step or logical unit, with short lowercase messages, e.g.
  `vary recurring crisis copy` and `show final semester crises`.
- Do not push or open a PR unless the operator instructs it.

## Steps

### Step 1: Add authored repeat copy and validate it

1. Confirm plan 002 is marked DONE and its implemented picker/tests are present;
   if it has not landed, stop. Preserve its free-pick implementation throughout.
2. Add optional `again?: string[]` beside `EventDef.text`, with a short comment:
   replacement body after an earlier resolution of the same id in this run.
3. Add one `again` body to each of the ten definitions in `crisis.ts`. Use
   `humanizer-zh` and STYLE: one or two sentences acknowledging recurrence,
   without claiming a specific earlier choice, successful recovery, or number
   of occurrences. Do not make repeated breakdowns a joke. Leave original
   first-occurrence bodies, choices, outcomes, and every effect/check unchanged.
4. `getRetakeEvent` must retain `again` from the base retake definition via
   its existing spread. Do not duplicate the body inside the generator.
5. At the end of `milestone`, after `getRetakeEvent` has replaced `e`, apply
   `if (e.pool === "crisis" && s.seen.includes(id) && e.again) e.text = [...e.again];`.
   No RNG draw, no mutation of `seen`, no registry mutation, no choice changes.
6. In `validateContent`'s per-event loop, if `again !== undefined`, reject an
   empty array or a joined body whose trimmed text is empty, reporting a path
   ending in `.again`; then validate it with the existing `lines` helper and
   the same body/paragraph limits. Absence remains valid.
7. Add a short repeat-copy rule to the existing STYLE document. Add content
   tests for absent/valid `again`, `[]`, whitespace-only text, and existing
   maxima/pronoun validation on `again`. Assert all ten crises and the generated
   retake carry non-empty repeat bodies.
8. Add event tests comparing first/repeated crisis bodies and unchanged choices,
   parameterized over all ten ids. Include retake at a nonzero semester and
   compare its generated DC with `getRetakeEvent`; assert registry bodies stay
   unchanged. Exercise an actual `resolveChoice` on home's free last choice,
   then instantiate it again to prove `seen` triggers the repeat body.

**Verify**: Run the Content tests and Event tests commands above → all pass;
`validateContent()` still returns `[]` and second occurrences use `again`.

### Step 2: Guard the remaining duplicate queue site

1. Import existing `queue` alongside `applyEffects` in `game/finals.ts`.
2. Replace the failed taught-semester direct push with
   `queue(state, "crisis_retake", 3 - state.turn)`. This preserves the exact
   due date `{ sem: state.sem + 1, turn: 0 }` for any current turn, including
   fixtures whose `turn` is 0. Do not use the default delay of one turn.
3. Leave `failed` counting, defense handling, retakePending, and all score
   calculations untouched. Deduplication suppresses only a second waiting
   id, not a later occurrence after the earlier event was consumed.
4. Extend `finals.test.ts` using its fixture/scoring pattern: a failed semester
   with a pre-existing retake preserves exactly that one entry and due date;
   another distinct queued id remains; no waiting retake gives next-semester
   turn 0 for both current turn 0 and 2. Check `failed` still increments.
   Keep the existing below-sixty/sixty boundary test intact. Use the fixture's
   zeroed finals RNG and score-bonus setup rather than relying on random failure.

**Verify**: Run the Finals tests command above → all pass, including duplicate
retake coverage and unchanged failure/defense boundaries.

### Step 3: Chain one due forced event after each semester-7 milestone

1. In `events.ts`, extract the existing forced-queue sorting/due-date/splice
   block into exported `takeDueForcedEvent(s: RunState): EventDef | undefined`.
   Return `milestone(s, q.id)` for exactly one consumed due entry, otherwise
   `undefined`. Do not draw RNG, activate an event, filter to crisis-only,
   consume future entries, or change ordering/tie behavior.
2. Replace the original queue block in `pickEvent` with
   `if (!e) e = takeDueForcedEvent(s);`. Keep the fixed schedule's precedence,
   senior scene, final activation, and all plan 002 pacing/AI logic unchanged.
3. Import the helper into `engine.ts`. In `ack` → `outcome`, keep the dorm,
   intro-milestone and ping branches unchanged. Replace only the final generic
   `else if (!pickPing(s)) afterWeek(s)` with this shape:

   ```ts
   } else {
     const forced =
       s.sem === 7 && ["ms_result", "ms_thesis", "ms_farewell"].includes(id)
         ? takeDueForcedEvent(s)
         : undefined;
     if (forced) {
       s.event = { def: forced };
       s.phase = "event";
     } else if (!pickPing(s)) afterWeek(s);
   }
   ```

   The gate uses the event whose outcome is being acknowledged, not a new
   flag. A chained crisis or queued `ms_cet` is not one of these three ids;
   acknowledging its outcome follows the ordinary ping/afterWeek path. This
   supplies the one-chain cap without changing the save shape or phase union.
4. Add reducer regressions detailed below. Keep the existing test named
   `fixed milestones displace rather than consume queued crises` exactly as
   written; do not weaken its assertion or move queue consumption into pickEvent.

**Verify**: Run the Event tests command above → all pass: the milestone's
outcome stays visible until `ack`, then one due forced event appears before ping.

### Step 4: Run final integration gates and record completion

Format only touched implementation/test/doc files, then run lint/types,
format check, and the fast web suite. Run `pnpm web:test` once after all edits;
its balance simulation is required because the event flow changed. Do not
change balance numbers, thresholds, or seeds to make it pass. Update this
plan's index row only after the gates succeed; report commands and results.

**Verify**: Commands in the preceding paragraph → expected results from the
command table; the full web suite, including simulation, passes.

## Test plan

- Repeat-copy and validator cases: Step 1's `events.test.ts` and
  `content.test.ts` cases. Do not assert one exact authored Chinese sentence;
  compare against the definition's `again` and assert it differs from `text`.
- Duplicate queueing: new finals regression plus the existing
  `mods.test.ts` cross-semester duplicate-effect test and board counselor guard
  test, covered by the fast suite. No new guard implementation in those modules.
- Main final-semester regression (`events.test.ts`): fresh run, AI off, sem 7,
  turn 0, `trackTier = "F"`, queue containing only breakdown due at `{sem: 7,
  turn: 0}`. `pickEvent` must show `ms_result` and retain the queue. Choose its
  first choice through `reduce`; assert `outcome`, same milestone id, queue
  intact. Only then `ack`: assert phase `event`, breakdown id, empty queue,
  unchanged semester/turn, no inherited picked/result/reroll snapshot, and no
  RNG movement during that acknowledgement.
- Parameterize the chaining check for `ms_thesis` at turn 1 and `ms_farewell`
  at turn 2; select an available choice via `choiceViews`. Include overdue
  entries and prove future entries remain queued and are not shown early.
- One-chain cap and before-ping ordering: queue two distinct due ids and provide
  a deterministic AI ping fixture (clone the existing `scene`, change its id,
  kind/pool to `ping`, and use one free effect-free choice). Enable AI for this
  separate test. After milestone ack, only the earliest forced event appears
  and `usedPing` is unset. Resolve/ack it: ping appears, second forced id stays
  queued. Resolve/ack ping: turn 0 advances to 1, not another forced scene.
- No-due case: the same guaranteed ping appears directly after the milestone,
  without consuming a future queue entry. With the ping disabled and no
  eligible random ping selected, existing afterWeek behavior remains covered
  by integration/simulation tests; do not introduce RNG mocks into production.
- Keep the existing displacement test unchanged. Preserve plan 002's tests.
- Final integration: fast suite, lint/types, format check, then full
  `pnpm web:test` once. Never lower simulation expectations to accommodate a bug.

## Done criteria

- [ ] All ten crisis definitions and generated retake have non-empty `again`;
  first/repeated bodies, stable choices/DCs, and registry isolation tests pass.
- [ ] `validateContent()` returns `[]`; invalid `again` cases are rejected.
- [ ] Duplicate retakes retain the original queued item/due date; all existing
  queue guard and score-boundary tests pass.
- [ ] A breakdown due at sem 7 turn 0 is shown after `ms_result`'s acknowledged
  outcome, with the queue empty and no time advance or intervening ping.
- [ ] At most one forced event chains per turn; all three final milestones,
  future dates, ping ordering, and unchanged displacement test pass.
- [ ] Fast suite, full `pnpm web:test`, and lint/types pass; format check has
  no newly reported files. No balance numbers or saved-state shape changed.
- [ ] Only listed scope files changed; existing STYLE rule is updated and the
  plan index row is DONE (or handed back to its designated index owner).

## STOP conditions

Stop and report instead of improvising if:

- Plan 002 has not landed, or its pacing rewrite cannot be preserved while
  extracting the forced-queue block. Expected dependency drift is described
  above; any other excerpt mismatch needs a refreshed plan.
- Chaining the event requires a new phase or a change to the saved-state shape.
- A queued id can be one of the three semester-7 fixed milestone ids: the
  current-id one-chain gate would no longer enforce the cap without more design.
- A verification fails twice after a reasonable fix attempt, or simulation
  fails. Report the failure; do not retune balance or relax tests.
- The implementation requires any out-of-scope file, persistence migration,
  new counter/flag, additional random draw, or changed choices/effects.

## Maintenance notes

- `takeDueForcedEvent` is the single queue-consumption implementation for normal
  selection and final-semester chaining. Preserve due ordering and milestone
  precedence when changing scheduling or plan 002's free-pick logic.
- Repeated text intentionally does not remember which earlier option was chosen;
  keep recurrence copy compatible with every prior outcome. It replaces the
  body only, not the cost or meaning of a choice.
- The one-chain cap intentionally leaves excess backlog queued, even after the
  final turn. This plan does not promise to drain every crisis before graduation.
- Review the `outcome` acknowledgement branch carefully: moving chaining to
  `choose`, or permitting it after every crisis outcome, changes player-visible
  timing or removes the cap. New final-semester milestone ids need this gate
  and its tests updated together.
