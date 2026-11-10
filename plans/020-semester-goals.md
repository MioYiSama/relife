# Plan 020: Add optional semester goals and settle them at finals

> **Executor instructions**: Follow this plan step by step. Run each verification
> command and confirm its expected result before continuing. Stop and report if a
> STOP condition occurs; do not improvise. When finished, update this plan's row
> in `plans/README.md`, unless the dispatcher says they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 20339ff..HEAD -- packages/web/src/game/goals.ts packages/web/src/game/types.ts packages/web/src/game/balance.ts packages/web/src/game/engine.ts packages/web/src/game/board.ts packages/web/src/game/finals.ts packages/web/src/game/bot.ts packages/web/src/store/persist.ts packages/web/src/game/__tests__/goals.test.ts packages/web/src/game/__tests__/board.test.ts packages/web/src/game/__tests__/finals.test.ts packages/web/src/game/__tests__/sim.test.ts packages/web/src/store/__tests__/persist.test.ts packages/web/src/ui/stage/SemIntro.tsx packages/web/src/ui/stage/Finals.tsx packages/web/src/ui/shell/Shell.tsx packages/web/src/ui/ending/Wrapped.tsx docs/RE_LIFE_PLAN_01.md plans/README.md`
> Compare changed files against the Current state excerpts before editing. Expected
> predecessor changes to the plan index are harmless; a conflicting implementation
> or changed engine/persistence contract is a STOP condition, not permission to overwrite it.

## Status

- **Priority**: P3
- **Effort**: M
- **Risk**: MED
- **Depends on**: plans/001-fast-test-lane-and-root-gate.md
- **Category**: direction
- **Planned at**: commit `20339ff`, 2026-11-10

## Why this matters

A semester currently offers no optional objective between its opening page and GPA results. A small promise gives card placement a different purpose without adding a mandatory task or punishing a player who changes their mind.

**Player rule:** At the start of semesters 2–7, two paper slips offer small goals for that semester; take one or simply turn the page. Finals stamp the chosen slip kept or missed: keeping it gives a small stress/luck reward and contributes one line to the four-year recap; missing it has no penalty.

## Current state

- `packages/web/src/ui/stage/SemIntro.tsx:37-47` has only the page-turn action after the season sticker and semester heading:
  ```tsx
  <Button
    variant="primary"
    data-primary
    className="mt-16 min-w-44"
    onClick={() => {
      sfx("page");
      dispatch({ t: "ack" });
    }}
  >
    翻开这一页
  </Button>
  ```
- `packages/web/src/game/engine.ts:146-172` resets `sem_`, applies semester-start aid/modifiers, checks the track, and queues an intro milestone. `engine.ts:352-355` makes intro acknowledgement enter that milestone first, otherwise `startPlan(s)`. Taking a goal must use exactly that transition, not skip the milestone.
- `packages/web/src/game/types.ts:722-783` places numeric counters and `sem_` in JSON `RunState`; `types.ts:685-692` defines semester counters as `classes, attended, skips, caught, thesisCards, finalsBonus`. There are no semester combo/night/spending counters.
- `packages/web/src/game/board.ts:265-275` already counts card/tag plays, but `allnighters` is unsuitable for an empty-night-slot goal:
  ```ts
  if (b.card) {
    const c = CARDS[b.card];
    played.push(b.card);
    const effects = effectiveCardEffects(s, c, slot, coffee);
    if (c.special === "coffee") coffee++;
    if (slot === "night") count(s, "allnighters");
    if (c.thesis) s.sem_.thesisCards++;
    for (const tag of c.tags) {
      count(s, "tag_" + tag);
      s.flags["played_" + tag] = true;
    }
  ```
  `finals.ts:91-93` also increments `allnighters` for cramming. `effects.ts:54-56` increments `spent` for **every** negative money effect, including weekly living expenses, so it is not card-only spending. `board.ts:301-303` already counts `combo_<id>` triggers.
- `packages/web/src/game/finals.ts:109-140` writes scores, GPA and result, handles academic consequences, then enters the existing `finalsResult` phase. Its guards reject repeat settlement. `types.ts:650-665` defines `FinalsState.result`; it currently has no goal receipt.
- `packages/web/src/store/persist.ts:34-52` validates a version-1 save shallowly and then returns it unchanged:
  ```ts
  const run = value as RunState;
  if (
    typeof run.seed !== "string" ||
    typeof run.runId !== "string" ||
    !run.rng ||
    !run.board ||
    !Array.isArray(run.hand)
  ) {
    removeStored(RUN_KEY);
    return null;
  }
  return run;
  ```
  This is the old-save defaulting boundary; do not raise `STORAGE_VERSION` or discard otherwise valid saves.
- `packages/web/src/game/bot.ts:32-37` exemplifies entropy separate from the game:
  ```ts
  const hash = xmur3(`${state.seed}:bot:${policy}:${state.phase}:${state.sem}:${state.turn}`);
  const rng: RngState = [hash(), hash(), hash(), hash()];
  return () => sfc32(rng);
  ```
  `bot.ts:272-375` currently falls through to `ack` for `semIntro`. `sim.test.ts:27-134` runs 4,000 seeds per policy, retains full states, prints a policy table and checks six existing balance assertions.
- `packages/web/src/game/regrets.ts:26-64` is the code-predicate precedent; `game/__tests__/regrets.test.ts:9-65` builds fixtures from `newRun` and varies one condition. `finals.test.ts:27-91` instead constructs a complete `RunState` literal that will need the new required field.
- `packages/web/src/ui/stage/Finals.tsx:91-119` already renders result stamps. `ui/shell/Shell.tsx:188-238` contains the header/status region. `ui/ending/Wrapped.tsx:196-227` has the final recap's sticker/text/stamp rows; add a single summary line there, not a seventh screen.
- `packages/web/src/ai/director.ts:20-26` fires `ai.semester` on `semIntro` for `sem >= 1`; leave this module, the request, and its timing untouched.
- `docs/RE_LIFE_PLAN_01.md:49-63` defines eight semesters, three turns and the phase chain; line 49 says all numbers live in `game/balance.ts`. Its visual rules at lines 604–606 require equal edges, existing Fluent Emoji stickers, visible focus, reduced-motion support and targets at least 44px; game screens do **not** use marketing-page gate scripts.
- `AGENTS.md:4-7`: use `humanizer-zh`, `design-taste-frontend`, Base UI and Tailwind; “Avoid unnecessary secondary labels and descriptions. Let the layout do the explaining.” `DESIGN.md:10-37,116-148` provides white/off-white surfaces, hairlines, quiet ink and blue structure. `content/STYLE.md:3-7` requires humanized Chinese and normally second person; the goal slips are deliberately first-person promises under this feature's explicit rule.

## Commands you will need

Run from the repository root. The author did not run tests or builds for this planning task.

| Purpose | Command | Expected |
|---|---|---|
| Focused goals | `pnpm --filter @relife/web exec vp test run src/game/__tests__/goals.test.ts` | all pass |
| Board/finals | `pnpm --filter @relife/web exec vp test run src/game/__tests__/board.test.ts src/game/__tests__/finals.test.ts` | all pass |
| Persistence | `pnpm --filter @relife/web exec vp test run src/store/__tests__/persist.test.ts` | all pass |
| Fast web lane | `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` | all pass; baseline 9 files / 322 tests, under 2s |
| Simulation/full suite | `pnpm web:test` | existing assertions and new goal-rate assertion pass; baseline about 215s |
| Simulation alternative | `pnpm web:test:sim` | use only if plan 001 installed it; same balance assertions pass |
| Lint/types | `pnpm exec vp lint` | exit 0, no new errors/warnings; baseline 59 warnings |
| Format touched files | `pnpm exec vp fmt <touched-paths>` | exit 0 |
| Format check | `pnpm exec vp fmt --check` | pass after 001; before its fix only `docs/RE_LIFE_PLAN_01.md` may be reported |
| Build | `pnpm web:build` | exit 0 |
| Manual UI | `pnpm web:dev` | reachable local Vite app |

## Suggested executor toolkit

- Read `humanizer-zh` before finalizing **all** player-facing Chinese below, including stamps, accessible names and recap. These strings are drafts, not approved final copy.
- Read `design-taste-frontend`, `DESIGN.md` and `packages/web/src/content/STYLE.md`; apply the game's visual constraints above, not new landing-page scaffolding, assets or gate scripts.
- Reuse `Button`, `Sticker`, `Stamp` and existing shell layout. No new UI library or image generation.

## Scope

**In scope** (only these files):
- Create `packages/web/src/game/goals.ts` and `packages/web/src/game/__tests__/goals.test.ts`.
- Modify `packages/web/src/game/{types,balance,engine,board,finals,bot}.ts`.
- Modify `packages/web/src/store/persist.ts`; extend/create `packages/web/src/store/__tests__/persist.test.ts` (reuse plan 014's file if present).
- Modify `packages/web/src/game/__tests__/{board,finals,sim}.test.ts`.
- Modify `packages/web/src/ui/stage/{SemIntro,Finals}.tsx`, `packages/web/src/ui/shell/Shell.tsx`, `packages/web/src/ui/ending/Wrapped.tsx`.
- Update `docs/RE_LIFE_PLAN_01.md` narrowly for the new rule and `plans/README.md` status.

**Out of scope:** AI director/endpoints/prompts, events, regret rules, deck/content changes, new phases, archives/dossier/server payloads, new assets, dependencies, CSS-system redesign, promises/items/mutators from other plans. Do not turn this into a generalized quest framework.

## Git workflow

- Branch `advisor/020-semester-goals`.
- Commit per step or logical unit, using short lowercase messages, e.g. `add semester goals`.
- Do not push or open a PR unless the operator asks.

## Steps

### Step 1: Define the ten goals, snapshots and balance values

1. In new `game/goals.ts`, export the exact model below; type-only imports prevent a runtime cycle with `types.ts`. Export a stable ordered `GOALS: readonly GoalDef[]`, a lookup by id, `goalOffer(s): GoalId[]`, `goalBase(s): GoalBase`, and later `settleGoal(s): GoalResult | null`.
   ```ts
   export type GoalId = "no_skips" | "finals_score" | "save_money" | "combos"
     | "roommate" | "empty_nights" | "fitness" | "steady" | "track_cards" | "free_cards";
   export interface GoalBase {
     money: number;
     tipo: number;
     roommates: { id: RoommateId; affinity: number }[];
     combos: Partial<Record<ComboId, number>>;
     breakdowns: number;
     nightCards: number;
     trackCards: number;
     cardSpent: number;
   }
   export interface GoalDef {
     id: GoalId;
     text: string;
     sticker: StickerId;
     done: (s: RunState, base: GoalBase) => boolean;
   }
   export interface GoalResult { id: GoalId; kept: boolean }
   ```
2. Add `RunState.goal: { id: GoalId; base: GoalBase } | null` in `types.ts`; initialize `null` in `newRun` and its explicit literal in `finals.test.ts`. Add `Action` member `{ t: "takeGoal"; id: GoalId }`. Add required `goal: GoalResult | null` inside `FinalsState.result`, initialized `null` whenever a result is constructed. No offer list, functions or extra history field is persisted.
3. Add `BALANCE.goals = { firstSem: 1, lastSem: 6, offerCount: 2, relief: 8, luck: 1, finalsScore: 85, moneyGain: 2000, distinctCombos: 3, roommateAffinityGain: 10, tipoGain: 8, stressMax: 60, trackCards: 3, randomTakeChance: 0.5 }`. All numeric goal thresholds, rewards and bot acceptance odds read these properties. Interpolate numeric copy from the same values; do not freeze thresholds in prose strings.
4. Implement the following predicates exactly. `c(key)` means `s.counters[key] ?? 0`; compare deltas to the captured base, not run totals. Snapshot only current roommates and all currently known combo counters, copying values into fresh JSON arrays/objects.

| Id | Sticker | Draft first-person slip text | Kept predicate |
|---|---|---|---|
| `no_skips` | `books` | 这学期我不翘课 | `s.sem_.skips === 0` |
| `finals_score` | `memo` | 期末我要考到 {finalsScore} 分 | current semester score exists and `>= finalsScore` |
| `save_money` | `money-bag` | 我再攒下 {moneyGain} 块 | `s.money - base.money >= moneyGain` |
| `combos` | `sparkles` | 我试出 {distinctCombos} 种连携 | number of distinct `combo_` ids whose count increased from base `>= distinctCombos`; repeats count once |
| `roommate` | `handshake` | 我让一位室友好感涨 {roommateAffinityGain} | at least one captured roommate's affinity increased by the threshold, not a sum across roommates |
| `empty_nights` | `zzz` | 这学期我把深夜空出来 | `c("goal_night_cards") === base.nightCards` |
| `fitness` | `flexed-biceps` | 我把体魄练高 {tipoGain} 点 | `s.attrs.tipo - base.tipo >= tipoGain` |
| `steady` | `leaf-fluttering-in-wind` | 我不崩溃，期末压力不到 {stressMax} | `c("breakdowns") === base.breakdowns && s.stress < stressMax` |
| `track_cards` | `compass` | 我打出 {trackCards} 张方向牌 | `c("tag_track") - base.trackCards >= trackCards` |
| `free_cards` | `coin` | 我不在卡牌上花钱 | `c("goal_card_spent") === base.cardSpent` |

All ten stickers already exist in `stickers.gen.ts`. Do not add redundant numeric badges or labels when the slip/sticker already communicates them; show required thresholds once, not as secondary descriptions. Keep first-person voice through humanization.

5. `goalOffer` returns `[]` outside semesters 1–6. Filter out `track_cards` unless `s.track` is non-null/non-`none` and a track-tagged card exists in deck/discard/hand; exclude `fitness` if current tipo plus its threshold exceeds the attribute cap, and `roommate` if no roommate has room below the affinity cap for the required gain. No predictive simulation or hidden-RNG inspection. Other goals are mechanically achievable with the existing cards; a hard goal is not automatically impossible. At semester 4 the track milestone happens **after** the intro, so do not offer a track goal in anticipation of that choice.
6. Generate a private `[hash(), hash(), hash(), hash()]` from `xmur3(s.seed + ":goal:" + s.sem)`; Fisher–Yates shuffle a copy of eligible ids using `sfc32(localRng)`, take two. Never call stream-bound `shuffle/random/pick`, mutate `s.rng`, or seed from phase/AI availability. Repeated rendering or reloading yields the same distinct offers.

**Verify**: focused goals command → ten kept/missed predicate pairs, threshold boundaries, deterministic offers, eligibility, JSON-safe snapshot independence and unchanged run RNG all pass; `pnpm exec vp lint` → no new type errors.

### Step 2: Add only the missing bookkeeping and migrate old saves

1. Add exactly two run counter keys: `goal_night_cards` and `goal_card_spent`. In `board.ts:commitWeek`, increment the former only when actually resolving a card in `night` (not placing, unplacing, skipping, a block, cramming or an idle night).
2. Around the **single existing** `applyEffects(s, effects)` for each resolved card, capture `spent` before and after, reuse the returned deltas in the resolve step, and add the nonnegative difference to `goal_card_spent`. This measures gross negative card effects, including conditional/chance branches, costs and tag modifiers, even if the same card earns money; exclude living costs, events, combos and finals. Do not apply card effects twice, preview them, or consume extra RNG.
3. Initialize `goal_night_cards`, `goal_card_spent`, `goals_kept` and `goals_missed` to zero in `newRun.counters`; all reads still use `?? 0`. These are cumulative counters; the base snapshot supplies semester deltas. Do not extend `SemStats` or reset these totals at semester boundaries.
4. In `readRun`, after existing structural validation and before returning, default absent `run.goal` to `null`, absent four counter keys to `0`, and an existing finals result's absent `goal` receipt to `null`. Preserve saved active goals/receipts, storage version 1, old RNG, scores and other data. Apply the same defaults inside an existing `event.rerollBase` snapshot: it is another saved `RunState` that the reducer can later restore. Use a small local defaults helper for these same fields, not a general save-validation rewrite. Follow any already-landed persistence conventions rather than duplicating `readRun`.
5. Extend persistence tests with in-memory localStorage and restoration after each test; no browser/network dependencies. Old saves in intro, midsemester, finals and outcome-with-reroll-base must load without acquiring a retroactive goal. New saves round-trip active base snapshots and result receipts unchanged.

**Verify**: board/finals and persistence commands → all pass, including night-slot versus cram, gross card spending versus living expenses, unchanged preview/input RNG, and old-save/reroll defaults; fast web lane → all pass.

### Step 3: Wire legal acceptance and single finals settlement

1. Extract the tiny intro continuation from `ack` into a private `continueSemesterIntro(s)` helper in `engine.ts`; call it both for intro `ack` and successful `takeGoal`. Validate `phase === "semIntro"`, `s.goal === null` and `goalOffer(s).includes(a.id)` before accepting; illegal actions return the original state reference. Set `{ id, base: goalBase(s) }` **before** continuation. Taking a slip is one click, including semesters that first transition to an intro event.
2. `ack` keeps its existing skip behavior and does not set a goal. Preserve AI, milestone order and semester-start money/modifiers. A snapshot is taken on acceptance, after those intro adjustments; it includes changes from subsequent milestones, weekly actions and the chosen finals strategy.
3. Implement `settleGoal`: no active goal returns `null`; otherwise evaluate once, count kept/missed, apply `[{ stress: -BALANCE.goals.relief }, { luck: BALANCE.goals.luck }]` only for kept goals through `applyEffects`, clear `s.goal`, and return `{ id, kept }`. No missed-goal penalty, extra random draws, log history or new phase.
4. In `takeFinals`, call settlement after score/GPA and existing finals effects/consequences are recorded, immediately before entering `finalsResult`; store the receipt in `finals.result.goal`. Evaluate predicates **before** reward relief/luck, so the reward cannot satisfy its own stress/score condition. A rejected/repeated strategy does not settle twice. Receipt remains visible after reload even though the active goal is gone.

**Verify**: focused goals plus board/finals commands → all pass for eligible/invalid ids, all wrong phases, no replacement, original-reference rejection, ack skip, milestone preservation, kept/missed rewards, pre-reward stress boundary, cleared active goal and repeated-settlement rejection; fast web lane → all pass.

### Step 4: Render the slips, active chip, stamped receipt and recap

1. `SemIntro.tsx`: derive offers with `goalOffer(run)`; below the existing heading render two paper-slip `Button`s, each with one existing sticker and its goal text. Clicking plays the page sound and dispatches `takeGoal`, with no radio selection, confirmation or second click. Keep the original turn-page button and `data-primary` behavior as the opt-out; semesters 0 and 7 remain unchanged. Use a two-column desktop row that stacks at narrow widths, quiet hairline borders and existing surface tokens.
2. `Shell.tsx`: render a single noninteractive active-goal chip between the status region and columns, only when `run.goal` exists. Show one sticker and the same goal text once; no progress bar, numeric-progress badge, tutorial heading, repeated sidebar/mobile copy or extra description. Let text wrap rather than clip the only statement of the goal.
3. `Finals.tsx`: in the existing result branch, show the saved slip receipt with its goal text, one sticker and a `Stamp`. Draft stamp copy: `守住了` / `没守住`. Do not infer result from the now-null active goal or add another screen/button; use existing stamp timing/reduced-motion behavior.
4. `Wrapped.tsx`: inside screen 5, add one paragraph only when `(run.counters.goals_kept ?? 0) > 0`, using `RollingNumber` for the count and matching the existing recap typography. Draft: `答应自己的事，有 {count} 件做到了。` No extra screen, new history schema, dossier/API change, or line for zero kept goals.
5. Pass every new player-facing Chinese string through `humanizer-zh`; preserve numerical meaning and first-person slips. Use Base UI-backed existing primitives/Tailwind, visible focus and 44px targets. Do not add explanations below the slips or generated artwork.

**Verify**: `pnpm exec vp lint` and `pnpm web:build` → exit 0. With `pnpm web:dev`, record manual checks at 390px and 1440px: eligible intro has two keyboard-accessible distinct slips plus skip; take advances once and preserves milestone; chip appears once; kept/missed result survives reload; no goal/recap line when skipped; semesters 0/7 unchanged; no horizontal overflow; reduced motion leaves all text/stamps usable. Do not claim automated UI coverage.

### Step 5: Keep bot simulation meaningful, document and finish

1. Add explicit `semIntro` handling in `bot.ts:nextAction`. `random` takes a goal if offers exist and the existing **policy-local** random function draws below `BALANCE.goals.randomTakeChance`, choosing uniformly between the two; otherwise ack. `grinder`/`slacker` always ack. All policies keep existing card, event and finals behavior: none optimizes a goal or peeks at future state.
2. Extend `Simulation` in `sim.test.ts` with kept/missed totals accumulated from ending-state counters and print `goalsKeptRate = kept / (kept + missed)` (zero denominator prints zero). The denominator is **accepted and settled goals**, not runs or available offers. Add a random-policy assertion `0.15 <= rate <= 0.50`, with nonzero settled goals, and assert both other policies' totals are zero. Keep all existing assertions and seeds unchanged.
3. Run the full simulation once after integration. Existing numerical targets remain: at least 40 combined endings; random ending share <=18%; grinder median GPA 3.3–3.8; slacker median 2.0–2.8 and failed-run rate 35–70%; random breakdown-run rate 15–40%; pooled distinct combos average 4–9; all 12,000 runs reach ending within 2,000 actions. These are acceptance gates, not observations claimed by this plan.
4. If goal-kept rate is outside 15–50%, retune only goal difficulty thresholds in `BALANCE.goals`, then rerun the simulation. Preserve rewards (initial relief 8/luck 1), 0.5 acceptance, all ten goals, bot identities and existing balance targets; do not weaken assertions or adjust unrelated mechanics. Refresh interpolated copy automatically via BALANCE and update threshold fixtures. If goal tuning cannot satisfy both new and existing targets, STOP rather than redesigning.
5. Update `docs/RE_LIFE_PLAN_01.md` G1/G5/V3 with the optional semester window, acceptance, finals result/reward, old-save defaults and BALANCE ownership; do not rewrite historical sections or unrelated numbers. Format touched files, run final gates, and update the index status.

**Verify**: `pnpm web:test` (or fast lane plus `pnpm web:test:sim` after 001) → all existing and new assertions pass with printed random kept rate 15–50%; `pnpm exec vp lint`, `pnpm exec vp fmt --check`, `pnpm web:build` → success under the documented baseline rule.

## Test plan

- `game/__tests__/goals.test.ts`: follow `regrets.test.ts`'s `newRun` fixtures and `rng.test.ts`'s pure-reducer/RNG assertions. Test ten kept and ten missed fixtures, exact inclusive/exclusive thresholds, repeated combo versus distinct increases, per-roommate rather than aggregate affinity, absent score, old counter history excluded, and detached baseline data.
- Offers: same seed/semester/state yields same pair across calls and JSON reloads; both ids distinct; no offers at sem 0/7; cap/track exclusions; membership in eligible set; frozen input and all run streams unchanged. Across a fixed seed sample, more than one pair appears; do not require every consecutive semester to differ.
- Reducer/finals: valid take, forged/not-offered id, wrong phase/semester, duplicate take, unchanged original reference on rejection, ack skip, intro milestone still next, score/strategy effects included, pre-reward steady test, reward clamps, no-goal null receipt, missed no extra effects, clear once and no duplicate counters on repeat action.
- `board.test.ts`: increment only resolved night cards, not previews/unplaced cards; noNightStress/nightFree still count as occupied; cramming does not count; card spending includes gross losses/conditional losses but excludes income, events/allowances/combos, using only the existing single card-effects execution.
- `store/__tests__/persist.test.ts`: current round-trip plus absent fields in old saves, old finals receipt default and nested reroll snapshot normalization; do not broaden into the persistence hardening owned by plans 008/014.
- `sim.test.ts`: retain the complete original six gates and add accepted-goal rate/zero opt-in checks. Manual UI checks are reported separately from automated tests.

## Done criteria

- [ ] All ten goals have code predicates, short humanized first-person text and existing stickers; every tunable number is in `BALANCE.goals`.
- [ ] Offer generation and UI consume no game RNG; two distinct eligible goals appear only in semesters 2–7.
- [ ] Acceptance/skip preserve the intro milestone path; finals settle once with no new phase, clear the goal and retain a receipt.
- [ ] Old version-1 saves, including reroll snapshots, load with null/zero defaults; new saves retain active goals/results.
- [ ] Chip, kept/missed slip and conditional single recap line pass the recorded desktop/mobile/reduced-motion checks.
- [ ] Fast tests, full simulation, lint, format and build pass; all original simulation targets and random kept rate 15–50% hold.
- [ ] Only scoped files changed; gameplay spec and plan index are updated. No AI request code, new assets or dependency changes.

## STOP conditions

Stop and report instead of improvising if:
- Current-state code materially differs after reviewing drift, or predecessor work changes the reducer/save contract this plan relies on.
- Settlement at finals requires a new phase.
- More than three of the ten goals need new bookkeeping. This design uses only two new measurement counters; kept/missed are settlement totals, not predicate instrumentation.
- A predicate needs event history, future hidden state, a new RNG stream, or unavailable tracking beyond its stated snapshot/counter.
- Fewer than two goals remain eligible in a valid intro state, or the settled no-track/cap filters cannot be met without changing the rule.
- Goal-only threshold tuning cannot satisfy the new rate and all existing simulation targets together, or a verification gate fails twice after a reasonable fix.
- Completion requires a file outside Scope, storage-version rejection of old runs, AI-request changes, or unrelated mechanics changes.

## Maintenance notes

- Goals are code predicates like regrets, not serialized functions. Saved ids must remain resolvable; changing threshold meanings changes active promises, so review future tuning for save semantics.
- Keep measurement at actual resolution, not UI placement or previews. `allnighters` and `spent` deliberately retain their broader existing meanings.
- Acceptance snapshots occur after semester-start grants but before milestone choices. Track eligibility is evaluated at the actual intro state, not anticipated milestones.
- Review receipt persistence and nested reroll snapshots whenever RunState gains fields; null active goal does not mean the finals slip should vanish.
- Future goals must declare bot impact, BALANCE thresholds, eligibility and kept/missed fixtures; do not add telemetry or a generalized quest engine under this feature.
