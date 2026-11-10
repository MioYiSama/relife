# Plan 002: Authored story arcs, club, major and track storylets actually appear in a run

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report — do not improvise. When done, update the status row for this plan
> in `plans/README.md` — unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**:
> `git diff --stat 20339ff..HEAD -- packages/web/src/game/events.ts packages/web/src/game/balance.ts packages/web/src/content/events/arc-yiwei.ts packages/web/src/game/__tests__/events.test.ts packages/web/src/game/__tests__/sim.test.ts docs/RE_LIFE_PLAN_01.md`
> If any of these files changed since this plan was written, compare the
> "Current state" excerpts against the live code before proceeding; on a
> mismatch, treat it as a STOP condition. (Plan 001 legitimately changes one
> line of `sim.test.ts`: `describe(` becomes `describe.runIf(...)(`. That
> change is expected and is not a mismatch.)

## Status

- **Priority**: P1
- **Effort**: M
- **Risk**: MED (changes which events players see; balance simulation must be re-run)
- **Depends on**: none required. `plans/001-fast-test-lane-and-root-gate.md` is recommended first (it makes the fast test loop 0.3 s instead of 215 s).
- **Category**: bug
- **Planned at**: commit `20339ff`, 2026-11-10

## Why this matters

The game has 42 NPC arc events, 30 club events, 24 major events and 18 track
events, but a player almost never sees them. Each run has about 9.5 "free"
main-event picks (the other 14.5 are fixed milestones and forced crises), and
at each free pick the 62-event `daily` pool takes 70–77% of the weight, because
the pool weight is multiplied into every single event. Measured with the
repo's own bots (1,500 runs per policy, AI off): about 1 arc beat per run, no
NPC arc ever finished, romance never started, and 17 of 53 endings were never
reached. With AI scenes on it is worse (0.4–0.8 arc beats per run), because the
AI scene takes the first free pick of six semesters.

The design pillar in the spec is 「三十秒一个笑点，一学期一次走心」. This plan
makes the second half true: one arc beat per semester whenever one is
available, and the remaining picks are shared between pools by pool weight
rather than by pool size.

Measured effect of exactly the change in this plan (out-of-tree prototype,
1,500 runs per policy, AI off; all six existing `sim.test.ts` assertions still
passed at 4,000 runs per policy):

| Metric | random before → after | grinder before → after | slacker before → after |
|---|---|---|---|
| Arc beats per run | 1.01 → 3.36 | 0.74 → 3.06 | 1.30 → 4.17 |
| Runs where some NPC reached beat ≥ 2 | 4.6% → 45% | 0.8% → 23.5% | 7.9% → 73% |
| Runs that finished a club arc (beat 3) | 1.3% → 13.7% | 0.2% → 7.3% | 0% → 1.3% |
| Club / major / track storylets per run | 0.65 / 0.59 / 0.34 → 1.69 / 1.25 / 0.76 | 0.18 / 0.75 / 0.24 → 0.65 / 1.75 / 0.41 | 0.22 / 0.45 / 0.24 → 0.58 / 1.38 / 0.68 |
| Daily storylets per run | 6.78 → 2.24 | 6.89 → 2.78 | 7.01 → 2.40 |

Distinct endings reached across the three policies: 36 → 44. Median GPA,
failure rate and breakdown rate did not move (they do not depend on which
storylet is drawn).

One product trade-off is built in and the operator should know it: with AI
scenes on, the AI scene no longer takes the first free pick of the semester. It
replaces a `daily` storylet when the `daily` pool is drawn. In the prototype
that lowers AI scenes from about 4 per run to about 1.6–2.0 per run. The AI
ping (one per semester), night talk and biography are unchanged. The knob is
`BALANCE.events.pool.daily` (higher = more daily and more AI scenes).

## Current state

Files:

- `packages/web/src/game/events.ts` — event selection and resolution. `eligible` (line 148), `eventWeight` (line 173), `pickEvent` (line 181), `pickPing` (line 250).
- `packages/web/src/game/balance.ts` — all tunable numbers. `BALANCE.events` starts at line 201.
- `packages/web/src/content/events/arc-yiwei.ts` — the arc of NPC `yiwei`; its beat 4 (line 124 onward) can never appear.
- `packages/web/src/game/__tests__/events.test.ts` — unit tests for event selection. One test pins the old AI rule and must be rewritten.
- `packages/web/src/game/__tests__/sim.test.ts` — the balance simulation (3 policies × 4,000 runs). Gets two new assertions.
- `docs/RE_LIFE_PLAN_01.md` — the product spec; section "G9 事件系统" (line 176) describes the old rule.

Vocabulary: a *pool* is the `pool` field of an `EventDef` (`milestone, crisis,
arc, track, club, major, daily, rare, ping`). An *arc beat* is one event of an
NPC's four-part story; `s.npcs[id].beat` is how many are done, and
`s.npcs[id].lastArcSem` is the semester of the last one (starts at `-1`). A
*free pick* is a main-event pick that is not a fixed milestone, the senior
scene, or a forced-queue event.

`packages/web/src/game/events.ts:173-180` — the weight multiplies the pool weight into each event:

```ts
function eventWeight(s: RunState, e: EventDef): number {
  return (
    (e.weight ?? 1) *
    BALANCE.events.pool[e.pool] *
    (e.tags?.some((t) => s.flags["played_" + t]) ? BALANCE.events.tagMul : 1) *
    (e.pool === "rare" ? mulMod(s, "rareMul") : 1)
  );
}
```

`packages/web/src/game/events.ts:235-249` — the end of `pickEvent`, the part this plan replaces:

```ts
  const ai = s.ai[s.sem];
  if (!e && s.sem >= 1 && s.sem <= 6 && s.turn >= 1 && s.aiEnabled && ai?.scene && !ai.usedScene) {
    e = ai.scene;
    ai.usedScene = true;
  }
  if (!e) {
    let pool = EVENTS.filter(
      (e) => !["milestone", "crisis", "ping"].includes(e.pool) && eligible(s, e),
    );
    if (!pool.length) pool = EVENTS.filter((e) => e.pool === "daily" && matches(s, e.when));
    e = weighted(s, "events", pool, (x) => eventWeight(s, x));
  }
  s.event = { def: e! };
  s.phase = "event";
}
```

Everything above line 235 in `pickEvent` (the `schedule` table of fixed
milestones, the `rare_senior` scene, the `forcedQueue` block) stays as it is.

`packages/web/src/game/events.ts:155-165` — the arc gate inside `eligible` (unchanged by this plan, shown so you understand the rule):

```ts
  if (e.pool === "arc" && e.arc && e.beat) {
    const n = s.npcs[e.arc as NpcId];
    if (
      !n ||
      !n.met ||
      n.beat !== e.beat - 1 ||
      n.affinity < BALANCE.events.arcAffinity[e.beat - 1]! ||
      n.lastArcSem === s.sem
    )
      return false;
  }
```

`packages/web/src/game/events.ts:257-258` — `pickPing` is the only other caller of `eventWeight`:

```ts
    const pool = EVENTS.filter((e) => e.pool === "ping" && eligible(s, e));
    if (pool.length) e = weighted(s, "events", pool, (x) => eventWeight(s, x));
```

`packages/web/src/game/balance.ts:201-213`:

```ts
  events: {
    pool: {
      milestone: 0,
      crisis: 0,
      arc: 6,
      track: 5,
      club: 4,
      major: 3,
      daily: 2,
      rare: 0.25,
      ping: 1,
    },
    tagMul: 3,
```

`packages/web/src/content/events/arc-yiwei.ts:130-137` — beat 4 requires semester 7, but all three turns of semester 7 are fixed milestones (`"7:0"`, `"7:1"`, `"7:2"` in the `schedule` table), so there is no free pick in which it could appear. The other NPCs' beat 4 use `gte: 6`.

```ts
    title: "毕业晚会最后一首",
    scene: "graduation",
    speaker: "yiwei",
    when: { stat: "sem", gte: 7 },
    tags: ["fun", "social"],
    text: [
      "你站在毕业晚会侧台，听见主持人报出最后一首歌名。江一苇递来旧谱，……
```

`packages/web/src/game/__tests__/events.test.ts:39-50` — this test asserts the old rule (AI scene taken immediately) and will fail after step 2:

```ts
  test("AI injection never advances any RNG stream", () => {
    const s = fresh();
    const next = reduce(s, { t: "aiContent", sem: 1, scene });
    expect(next.rng).toEqual(s.rng);
    expect(s.ai[1]).toBeUndefined();
    next.sem = 1;
    next.turn = 1;
    next.forcedQueue = [];
    pickEvent(next);
    expect(next.event?.def).toEqual(scene);
    expect(next.ai[1]?.usedScene).toBe(true);
  });
```

In the prototype this was the only one of the 322 fast tests that failed.

Conventions that apply:

- All tunable numbers live in `BALANCE` (`game/balance.ts`). Do not put literals in `events.ts`.
- Randomness goes only through `weighted / random / shuffle` from `game/rng.ts` with a named stream. `weighted(s, stream, items, weightFn)` makes exactly one draw.
- Tests import from `"vite-plus/test"` and build states with `newRun(...)` (see `fresh()` at the top of `events.test.ts`).
- Semester 6 is 大四上学期; its turns are labelled 9月, 11月, 12月 (`turnLabel` in `game/summary.ts`), and turn 2 is the `ms_sprint` milestone.

## Commands you will need

Run from the repository root.

| Purpose | Command | Expected on success |
|---|---|---|
| One test file | `pnpm --filter @relife/web exec vp test run src/game/__tests__/events.test.ts` | all pass |
| Fast web tests | `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` | 9 files pass (322 tests before this plan) |
| Balance simulation | if `package.json` has a `web:test:sim` script: `pnpm web:test:sim`; otherwise `pnpm web:test` | all pass; takes about 215 s |
| Lint + type-check | `pnpm exec vp lint` | exit 0, 0 errors (59 warnings is the baseline; do not add any) |
| Format files you touched | `pnpm exec vp fmt packages/web/src/game packages/web/src/content/events/arc-yiwei.ts` | exit 0 |

## Suggested executor toolkit

- Use the `humanizer-zh` skill for the two Chinese strings changed in step 4, and read `packages/web/src/content/STYLE.md` before editing event copy.

## Scope

**In scope** (the only files you should modify):

- `packages/web/src/game/events.ts`
- `packages/web/src/game/balance.ts` (two numbers)
- `packages/web/src/content/events/arc-yiwei.ts` (beat 4 only)
- `packages/web/src/game/__tests__/events.test.ts`
- `packages/web/src/game/__tests__/sim.test.ts`
- `docs/RE_LIFE_PLAN_01.md` (two list items in section G9)

**Out of scope** (do NOT touch, even though they look related):

- `BALANCE.events.arcAffinity` and any affinity effect in content — arc gates stay at `[35, 50, 65, 80]`. Lowering them was prototyped and makes arcs crowd out everything else.
- `eligible()` — unchanged.
- `pickPing`'s AI branch and its `random(s, "events") < pingChance` draw — plan 005 handles that. Here you only swap its weight function.
- `packages/web/src/game/bot.ts` — the bots stay as they are, so before/after numbers remain comparable.
- Any other event content, any UI file, anything in `packages/server`.
- The existing six assertions in `sim.test.ts` — do not loosen them.

## Git workflow

- Branch: `advisor/002-storylet-pacing`
- One commit per step; short lowercase messages in the repo's style (examples from `git log`: `complete the plan`, `refine`). For example: `pool-first event draw`, `guarantee one arc beat per semester`.
- Do NOT push or open a PR unless the operator instructed it.

## Steps

### Step 1: Record the baseline

Run the balance simulation once before changing anything and save its two
printed tables (ending distribution and the per-policy summary) to a scratch
file outside the repo. You will compare against them in step 6.

**Verify**: the simulation command exits 0 with 6 passing tests in `sim.test.ts`.

### Step 2: Replace per-event pool weighting with a pool-first draw and the arc guarantee

In `packages/web/src/game/events.ts`:

1. Replace `eventWeight` (lines 173–180) with two helpers and one constant. Put the constant next to them.

```ts
/** Pools a free pick can draw from, in a fixed order so the weighted draw is stable. */
const FREE_POOLS = ["arc", "track", "club", "major", "daily", "rare"] as const;

function tagWeight(s: RunState, e: EventDef): number {
  return (
    (e.weight ?? 1) * (e.tags?.some((t) => s.flags["played_" + t]) ? BALANCE.events.tagMul : 1)
  );
}
function poolWeight(s: RunState, pool: (typeof FREE_POOLS)[number]): number {
  return BALANCE.events.pool[pool] * (pool === "rare" ? mulMod(s, "rareMul") : 1);
}
```

2. Replace lines 235–246 of `pickEvent` (from `const ai = s.ai[s.sem];` through the closing brace of the `if (!e) { … }` block) with:

```ts
  if (!e) {
    const candidates = EVENTS.filter(
      (x) => !["milestone", "crisis", "ping"].includes(x.pool) && eligible(s, x),
    );
    const arcs = candidates.filter((x) => x.pool === "arc");
    const arcThisSem = Object.values(s.npcs).some((n) => n.lastArcSem === s.sem);
    if (arcs.length && !arcThisSem) {
      // 一学期一次走心: the first free pick with an eligible arc beat plays one.
      e = weighted(
        s,
        "events",
        arcs,
        (x) => tagWeight(s, x) * Math.max(1, s.npcs[x.arc as NpcId].affinity),
      );
    } else {
      const pool = candidates.length
        ? candidates
        : EVENTS.filter((x) => x.pool === "daily" && matches(s, x.when));
      const pools = FREE_POOLS.filter((p) => pool.some((x) => x.pool === p));
      const chosen = weighted(s, "events", pools, (p) => poolWeight(s, p));
      e = weighted(
        s,
        "events",
        pool.filter((x) => x.pool === chosen),
        (x) => tagWeight(s, x),
      );
      // Both draws above always happen, so AI content never shifts the events stream.
      const ai = s.ai[s.sem];
      if (
        chosen === "daily" &&
        s.sem >= 1 &&
        s.sem <= 6 &&
        s.aiEnabled &&
        ai?.scene &&
        !ai.usedScene
      ) {
        e = ai.scene;
        ai.usedScene = true;
      }
    }
  }
```

   The two lines after it (`s.event = { def: e! };` and `s.phase = "event";`) stay.
   Note what changed about the AI scene: the old `s.turn >= 1` condition is
   gone (if the content has not arrived yet, nothing is substituted), and the
   scene is used only when the `daily` pool was drawn.

3. In `pickPing` (line 258) change `eventWeight(s, x)` to `tagWeight(s, x)`. This is behaviour-neutral: the `ping` pool weight is `1` and pings are never in the `rare` pool.

4. Confirm nothing else references `eventWeight`: `grep -rn "eventWeight" packages/web/src` must return nothing.

**Verify**: `pnpm exec vp lint` → exit 0, 0 errors. Then
`pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` →
exactly one failure, `AI injection never advances any RNG stream` in
`events.test.ts`. (You fix it in step 5. Any other failure is a STOP condition.)

### Step 3: Retune the two pool weights

In `packages/web/src/game/balance.ts`, inside `BALANCE.events.pool`, change
`daily: 2` to `daily: 4` and `rare: 0.25` to `rare: 0.5`. Leave the other
entries alone.

Why: under a pool-first draw the weights are shares between pools. With
`daily: 2` the daily pool would get about 10% of free picks; `4` keeps roughly
one in four picks a daily joke. `rare` is doubled so rare events keep about the
frequency they have today (0.2–0.3 per run).

**Verify**: `grep -n "daily: 4" packages/web/src/game/balance.ts` → one match; `grep -n "rare: 0.5" packages/web/src/game/balance.ts` → one match.

### Step 4: Make the last beat of 江一苇's arc reachable

In `packages/web/src/content/events/arc-yiwei.ts`, in the event with
`id: "arc_yiwei_4"`:

1. Change `when: { stat: "sem", gte: 7 }` to `when: { stat: "sem", gte: 6 }`.
2. The scene now plays in 大四上学期 (September or November), so a graduation party no longer fits. Change the title from `毕业晚会最后一首` to `迎新晚会最后一首`, and in the first sentence of `text` change `毕业晚会侧台` to `迎新晚会侧台`. Run both strings through the `humanizer-zh` skill and keep the rest of the text, the choices and the effects exactly as they are. Leave `scene: "graduation"` unchanged (there is no other stage scene).

**Verify**: `grep -n '"sem", gte: 7' packages/web/src/content/events/arc-*.ts` → no matches.
`pnpm --filter @relife/web exec vp test run src/game/__tests__/content.test.ts` → all pass.

### Step 5: Update and add unit tests

In `packages/web/src/game/__tests__/events.test.ts`, inside
`describe("event orchestration", …)`:

1. Rewrite the test `AI injection never advances any RNG stream` (lines 39–50). Keep its first three assertions (the reducer does not touch `rng`; the original state is not mutated). Replace the rest with a loop over 40 seeds (`newRun("ai-" + i, …)` with the same meta and options as `fresh()`). For each seed: set `sem = 1`, `turn = 1`, `forcedQueue = []`; make copy A with `structuredClone`; make copy B with `reduce(state, { t: "aiContent", sem: 1, scene })` and note that `aiEnabled` must be true on B for substitution (check how `fresh()` and `newRun` set `aiEnabled`; set `B.aiEnabled = true` and `A.aiEnabled = true` explicitly). Call `pickEvent` on both and assert:
   - `B.rng` deep-equals `A.rng` (same number of draws with and without AI content);
   - if `A.event.def.pool === "daily"`, then `B.event.def` equals `scene` and `B.ai[1].usedScene` is `true`;
   - otherwise `B.event.def.id === A.event.def.id` and `B.ai[1].usedScene` is not `true`.
   After the loop assert that both branches happened at least once (count them).
2. Add `test("a free pick plays an eligible arc beat once per semester", …)`: `fresh()`, set `sem = 1`, `turn = 1`, `forcedQueue = []`, and `s.npcs.yiwei = { met: true, affinity: 40, beat: 0, lastArcSem: -1 }`. (Roommates start at affinity 30, below the first gate of 35, so no other arc is eligible.) `pickEvent(s)` → `s.event.def.id` is `"arc_yiwei_1"`. Then on a second fresh state with the same setup but `lastArcSem: 1`, loop `pickEvent` is not needed: assert only that `s.event.def.id !== "arc_yiwei_1"` (the per-NPC rule in `eligible` blocks a second beat in the same semester).
3. Add `test("the final beat of an arc is reachable in semester six", …)`: `fresh()`, `sem = 6`, `turn = 0`, `forcedQueue = []`, `s.npcs.yiwei = { met: true, affinity: 85, beat: 3, lastArcSem: 5 }` → after `pickEvent(s)`, `s.event.def.id` is `"arc_yiwei_4"`.

In `packages/web/src/game/__tests__/sim.test.ts`:

4. Add two fields to the `Simulation` interface and its initial value: `arcBeats: number` (start `0`) and `clubFinales: number` (start `0`). In the per-run loop, after the existing counters, add `result.arcBeats += Object.values(state.npcs).reduce((sum, npc) => sum + npc.beat, 0);` and `if (state.clubs.some((club) => club.beat >= 3)) result.clubFinales++;`. Add both (divided by `RUNS`) to the second `console.table`.
5. Add one test at the end of the `describe`:

```ts
  test("authored arcs surface: arc beats per run and finished club arcs", () => {
    for (const policy of POLICIES) {
      expect(simulations[policy].arcBeats / RUNS, policy).toBeGreaterThanOrEqual(2.5);
    }
    expect(simulations.random.clubFinales / RUNS).toBeGreaterThanOrEqual(0.05);
  });
```

   The thresholds sit well below the prototype's measurements (3.06–4.17 arc beats; 13.7% club finales for `random`) and well above today's (0.74–1.30; 1.3%).

**Verify**: `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` → all pass, 324 tests (322 + 2 new).

### Step 6: Run the balance simulation and compare

Run the simulation command from the table above.

**Verify**: exit 0; 7 tests pass in `sim.test.ts` (6 existing + 1 new). Compare
the printed summary with your step 1 baseline: `medianGpa`, `failedRate` and
`breakdownRate` for each policy must be within ±0.03 of the baseline (they do
not depend on storylet selection; a larger shift means something else changed).
`arcBeats / RUNS` should be near 3.4 / 3.1 / 4.2 for random / grinder / slacker.

### Step 7: Update the spec text

In `docs/RE_LIFE_PLAN_01.md`, section "### G9 事件系统", the numbered list under
"主事件选取 `pickEvent(state)`：" has four items. Leave items 1 and 2. Replace
items 3 and 4 (lines 184–185) with:

```markdown
3. 本学期还没出过任何人的 arc，且有 arc 事件满足条件：直接从这些 arc 事件里抽一个（权重 = 事件权重 × 标签加成 × 该 NPC 当前好感）。「一学期一次走心」靠这一条保证。
4. 否则先抽池，再抽事件：在当前有可用事件的池之间按池权重抽一个（`arc 6, track 5, club 4, major 3, daily 4, rare 0.5`；`rare` 乘天赋倍率），再在池内按事件权重抽取；事件 `tags` 与本回合打出的牌的标签有交集时 ×3。抽到 `daily` 池时，如果 `1 ≤ sem ≤ 6`、该学期的 AI 场景已到且没用过、设置里「即兴剧情」开着，就用 AI 场景顶替这一次的日常事件；两次抽取照常进行，`events` 流不会因为 AI 内容到没到而错位。同一 NPC 的 arc 每学期最多出一拍；`daily` 池不连续出两次同一 `scene`。`crisis` 与 `milestone` 池只经队列或固定日程触发。
```

Do not reformat or change anything else in that file.

**Verify**: `git diff --stat -- docs/RE_LIFE_PLAN_01.md` → 1 file changed, 2 insertions, 2 deletions.

## Test plan

- Rewritten: `AI injection never advances any RNG stream` — now proves draw-count parity with and without AI content and the "AI replaces a daily pick" rule, over 40 seeds.
- New: arc guarantee; final beat reachable in semester 6 (both in `events.test.ts`, modelled on the tests already in that file).
- New: one simulation assertion for arc beats and club finales (`sim.test.ts`).
- Verification: fast lane → 324 pass; simulation → 7 pass.

## Done criteria

ALL must hold:

- [ ] `pnpm exec vp lint` exits 0 with 0 errors and no more than 59 warnings
- [ ] `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` → all pass (324 tests)
- [ ] The balance simulation passes with 7 tests in `sim.test.ts`
- [ ] `grep -rn "eventWeight" packages/web/src` returns no matches
- [ ] `grep -n '"sem", gte: 7' packages/web/src/content/events/arc-*.ts` returns no matches
- [ ] `git status --short` lists only the six in-scope files
- [ ] `plans/README.md` status row updated

## STOP conditions

Stop and report back (do not improvise) if:

- The code at the locations in "Current state" does not match the excerpts.
- After step 2, any fast test other than `AI injection never advances any RNG stream` fails.
- After step 6, any of the six pre-existing simulation assertions fails, or GPA / failure / breakdown numbers moved by more than ±0.03. Do not edit other `BALANCE` numbers or the assertions to make it pass; report the printed table.
- The new simulation assertion fails (arc beats below 2.5, or club finales below 5%). Report the measured values.
- Making the tests pass appears to require changing `eligible()`, `bot.ts`, or arc affinity gates.

## Maintenance notes

- **Romance is still rare for the bots.** Dating requires beat 3 of 顾星河 or 夏栀 (affinity ≥ 65) and a passed check. None of the three bots invests in one NPC, so they still never date. A prototype run where one NPC started at affinity 100 reached beat 4 in 65–75% of runs and dating in 17% of `random` runs, so the path works once affinity is there. How players raise affinity on purpose is a separate question (see plan 018, ping promises).
- **AI scene frequency** now follows `BALANCE.events.pool.daily`. If the operator wants more AI scenes, raise that weight and re-run the simulation; do not reintroduce the early-return AI branch, because it skips `events`-stream draws and breaks the daily run's "same seed, same sequence" promise (plan 005 adds a test for that).
- **Endings still never reached by bots after this change** (1,500 runs per policy): `loop_awake` (needs several prior runs), `paper_star`, `canteen_partner`, `esports_pro`, `cat_guardian`, `follow_love`, `phd_direct`, `abroad_scam`, `lying_flat`. Worth a content pass later; not part of this plan.
- **Plans 012, 017 and 018 also edit `game/events.ts`.** They are written against the code as it is after this plan.
- A reviewer should look hardest at the replaced block in `pickEvent` (draw order and count) and at the simulation table before/after.
