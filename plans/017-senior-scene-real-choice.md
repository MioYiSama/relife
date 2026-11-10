# Plan 017: Give the senior's timetable a real refusal and a later consequence

> **Executor instructions**: Follow this plan step by step. Run every verification
> command and confirm its expected result before proceeding. Honor the STOP
> conditions; do not redesign the feature. Update this plan's status row in
> `plans/README.md` when done, unless the dispatching reviewer maintains the index.
>
> **Drift check (run first)**:
> `git diff --stat 20339ff..HEAD -- packages/web/src/game/balance.ts packages/web/src/game/events.ts packages/web/src/content/events/rare.ts packages/web/src/game/__tests__/events.test.ts packages/web/src/game/__tests__/content.test.ts docs/RE_LIFE_PLAN_01.md`
> Compare changed files against Current state before editing. Plan 002's documented
> free-pick changes are expected: preserve them. Any other incompatible drift is a
> STOP condition, not permission to replace the live file with an old version.

## Status

- **Priority**: P2
- **Effort**: S
- **Risk**: LOW
- **Depends on**: plans/002-storylet-pacing.md (ordering only; shared `game/events.ts`)
- **Category**: direction
- **Planned at**: commit `20339ff`, 2026-11-10

## Why this matters

The one scene that remembers the previous player currently offers the same card
on both branches. Refusing should mean giving up that card, not accepting it with
a different sentence. A later scene makes either choice matter without adding a
new progression system or changing what the next run inherits.

**Player rule (three sentences):** When you find the previous student's timetable,
you can take its card or leave it and gain luck and experience instead. Thirteen
turns later, the borrowed timetable prompts a choice to keep its card or remove
that card type for relief; refusing instead leads to leaving your own note.
A fixed campus milestone takes priority, so the follow-up waits until the next
available event turn.

## Current state

- `packages/web/src/game/events.ts:196-225` synthesizes the original scene from
  `s.meta.lastRun`; these are the two current outcomes:
  ```ts
  effects: [{ addCard: last.topCardId }],
  // The second choice also gives the same card:
  effects: [{ addCard: last.topCardId }, { attr: "yueli", add: 2 }, { stress: 2 }],
  ```
- `packages/web/src/game/events.ts:44-45` starts `milestone` with
  `let e = structuredClone(EVENT_BY_ID[id]!);`. The name is historical: it does
  not restrict the target pool. Fixed events are selected before the queue;
  `events.ts:227-234` only splices a due entry when no fixed event was selected.
- `packages/web/src/game/effects.ts:13-17` computes queue due dates as follows:
  ```ts
  export function queue(s: RunState, id: string, delay = 1): void {
    if (s.forcedQueue.some((x) => x.id === id)) return;
    const n = s.sem * 3 + s.turn + delay;
    s.forcedQueue.push({ id, due: { sem: Math.floor(n / 3), turn: n % 3 } });
  }
  ```
  Starting at `0:2`, delay 13 is due at `5:0`, occupied by `ms_midway`.
  `packages/web/src/game/__tests__/events.test.ts:26-37` already tests fixed
  milestones displacing rather than consuming a queued crisis. Add the same
  regression for these rare events; leave that existing test intact.
- `packages/web/src/game/effects.ts:98-102` requires a concrete card id and
  removes **every copy** of that id from deck, discard and hand:
  ```ts
  else if ("removeCard" in e) {
    s.deck = s.deck.filter((x) => x !== e.removeCard);
    s.discard = s.discard.filter((x) => x !== e.removeCard);
    s.hand = s.hand.map((x) => (x === e.removeCard ? null : x));
  }
  ```
  This is not an individual-card-instance engine. Keep that behavior and make
  the loss explicit in the kept follow-up's draft; do not rewrite `removeCard`.
- `packages/web/src/game/rng.ts:55-67` subtracts weights and selects only when
  the residual is negative, but falls back to the final item. Zero-weight items
  are safe beside positive weights, **not** in an all-zero draw. The mixed-weight
  test in `game/__tests__/rng.test.ts:129-145` does not cover the all-zero case.
- `packages/web/src/content/events/rare.ts:1-16` is the authored `EventDef[]`
  exemplar; `content/index.ts` registers it in `EVENTS` and `EVENT_BY_ID`.
  `content/index.ts:240-241` validates queue targets by registered id, not pool.
  `game/__tests__/content.test.ts:63-64` currently counts 13 authored rare events
  plus the one synthesized senior scene as 14; two new definitions make 16.
- `packages/web/src/game/types.ts:769,798` already has generic flags and
  `forcedQueue: { id: string; due: { sem: number; turn: number } }[]`.
  `game/cond.ts:25` treats an absent flag as false. `store/persist.ts:33-51`
  validates version/core shape and returns the saved run without filling defaults.
  This design introduces **no new RunState fields**, so persistence needs no edit.
- `packages/web/src/game/bot.ts:237-259` ranks available choices: random selects
  uniformly; slacker minimizes expected stress; grinder maximizes success
  probability, then track progress, then knowledge. Ties use policy-local entropy.
  `game/__tests__/sim.test.ts:9-11` uses 4,000 runs per policy and empty meta.
- `docs/RE_LIFE_PLAN_01.md:230` still describes the senior as an unconditional
  card gift; its rare-pool table at line 579 says 14. Update only those entries.

Copy rules from `packages/web/src/content/STYLE.md` that matter here:

> - 第二人称现在时，对玩家说「你」。
> - 事件正文 60–160 字，最多 3 段；选项 ≤ 12 字，动词开头；结果文案 20–80 字。
> - 不用「他」「她」，用名字或省略主语。不出现真实校名与真实人物。学校叫鹿鸣大学。
> - 每个事件 2–3 个选项，没有纯正确答案：每个选项都有代价、风险或放弃的东西；至少一个选项挂着检定、花费或条件。
> - 拒绝类选项（「算了」「不去」「直接说不」）标 `sayNo: true`，引擎会置 `said_no`。

All Chinese player copy below is **draft**, not approved final copy. Invoke
`humanizer-zh` on the original changed outcome and both new scenes before landing.
No UI work is needed: reuse the current event screen and existing `books` sticker.
If rendering changes become necessary, STOP rather than expand scope. UI follows
`DESIGN.md` ("Exactly one structural accent — Notion blue"; "Elevation by hairline
+ barely-there layered shadow"), `design-taste-frontend`, Base UI + Tailwind and
`packages/web/src/ui/primitives/*`. Follow `AGENTS.md`: "Avoid unnecessary secondary
labels and descriptions. Let the layout do the explaining."

## Commands you will need

Run from the repository root; use vite-plus, not another toolchain.

| Purpose | Command | Expected on success |
|---|---|---|
| Focused event tests | `pnpm --filter @relife/web exec vp test run src/game/__tests__/events.test.ts` | all pass |
| Content validation/tests | `pnpm --filter @relife/web exec vp test run src/game/__tests__/content.test.ts` | all pass; `validateContent()` equals `[]` |
| Fast regression lane | `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` | all pass (HEAD baseline: 322 tests) |
| Balance simulation | `pnpm web:test` | all pass, including 12,000-run simulation; about 215 s |
| Simulation if plan 001 landed | `pnpm web:test:sim` | simulation passes; use instead of the full-suite command above |
| Lint/type check | `pnpm exec vp lint` | exit 0; no new warnings (HEAD: 59 warnings) |
| Format touched code | `pnpm exec vp fmt packages/web/src/game/balance.ts packages/web/src/game/events.ts packages/web/src/content/events/rare.ts packages/web/src/game/__tests__/events.test.ts packages/web/src/game/__tests__/content.test.ts` | exit 0 |
| Format check | `pnpm exec vp fmt --check` | exit 0 after plan 001; otherwise only the existing `docs/RE_LIFE_PLAN_01.md` failure |

## Scope

**In scope** (only implementation files to modify):
- `packages/web/src/game/balance.ts`
- `packages/web/src/game/events.ts`
- `packages/web/src/content/events/rare.ts`
- `packages/web/src/game/__tests__/events.test.ts`
- `packages/web/src/game/__tests__/content.test.ts`
- `docs/RE_LIFE_PLAN_01.md` (the two entries identified above only)

**Out of scope:** bots, simulation implementation/thresholds, `types.ts`,
`store/persist.ts`, storage version, `effects.ts`, `rng.ts`, selection pacing,
AI scenes, endings, daily-mode policy, new art/UI, next-run note persistence.
The index status update is the only administrative exception to this list.

## Git workflow

- Branch: `advisor/017-senior-scene-real-choice`.
- Commit per logical unit; short lowercase messages, e.g. `make senior choices matter`.
- Do not push or open a PR unless the operator says to.

## Steps

### Step 1: Add balance values and registered queue-only follow-up templates

Add exactly this block under `BALANCE.events`; every new gameplay number belongs here:

```ts
senior: {
  delay: 13,
  declineLuck: 2,
  declineYueli: 3,
  removeStress: -4,
  noteYueli: 2,
  noteAffinity: 2,
},
```

Import `BALANCE` in `content/events/rare.ts`. Add complete templates for both ids:
`kind: "scene"`, `pool: "rare"`, `scene: "library"`, `sticker: "books"`,
`weight: 0`, and `when: { flag: "senior_queue_only" }`. This reserved sentinel
flag is **never set anywhere**: normal eligibility is always false, while the
existing queue path deliberately bypasses `eligible`/event-level `when`. Use the
flag in addition to weight zero because of `weighted`'s all-zero fallback. Add a
short code comment explaining that invariant; do not alter the RNG helper or add
special-case filters to plan 002's picker.

Exact runtime data uses existing contracts only: `ChoiceDef.ok.effects: Effect[]`,
`{ flag: "senior_kept" }` / `{ flag: "senior_declined" }`,
`{ queue: "rare_senior_kept" | "rare_senior_declined", delay: BALANCE.events.senior.delay }`,
and, after materialization, `{ removeCard: s.meta.lastRun!.topCardId }`.
The templates do not contain a fake/example card id. The kept template's second
choice contains the stress effect; step 2 injects the real removal effect into
its clone. This is the same authored-template/runtime-materialization convention
as the existing milestones, not a new event registry or effect variant.

Full follow-up draft copy and exact choices:

**`rare_senior_kept` — title: 「借来的一周」**

Body: 「你在图书馆整理旧本子，那张借书单又掉出来。纸上的安排已经照着过了好几个学期，连周末先去哪里，你都快不用想了。你把现在的课表摊在旁边，才发现留给自己的空格越来越少。那份安排确实帮过忙，只是这次，你想重新看看它还适不适合。」

- 「继续留着安排」; `when: { flag: "senior_kept" }`; effects `[]`.
  Outcome: 「你把借书单重新夹好，在空白处添上自己的安排。那张牌继续留着，腾出整周空闲的念头先放一放。」
- 「移出同类安排牌」; `when: { flag: "senior_kept" }`; `sayNo: true`;
  runtime effects: `{ removeCard: last.topCardId }`,
  `{ stress: BALANCE.events.senior.removeStress }`.
  Outcome: 「你把课表里这一类安排全划掉，将旧纸夹回书里。牌少了一种，周末却终于有一块不用提前填满的空白。」

Both keep the original `senior_kept` history flag. Keeping forgoes relief;
removing sacrifices **all copies of the inherited card id**, including copies
obtained elsewhere. Do not describe this as removing only the gifted instance.

**`rare_senior_declined` — title: 「夹页里的新字」**

Body: 「你又借到那本旧书，卷角的借书单还夹在原来那一页。你没有照着那份安排过日子，本子里倒攒下了不少自己的改动：没赶上的讲座、临时约成的晚饭，还有终于空出来的周末。你撕下一张便签，想给下一位翻书的人留句话，却不想再替谁排好一周。」

- 「留一句自己的话」; `when: { flag: "senior_declined" }`;
  effects: `{ attr: "yueli", add: BALANCE.events.senior.noteYueli }`.
  Outcome: 「你写下这学期最想记住的一件小事，把便签夹在旧纸后面。没有课程表，也没有要求照做的叮嘱。」
- 「叫室友一起写」; `when: { flag: "senior_declined" }`;
  effects: `{ npc: "roommates", add: BALANCE.events.senior.noteAffinity }`.
  Outcome: 「你把便签带回宿舍，三种笔迹挤满了纸角。第二天，你把这张有点吵的纸夹回书里，没再抄一份自己的安排。」

The alternative payoffs are experience versus roommate affinity, not cumulative.
Both leave a note in this scene only: no network call, desk-message insertion,
meta update, or change to the next run's `lastRun`. Run `humanizer-zh`, retaining
these facts and the loss wording. Update the rare-count assertion from 14 to 16
and add registry assertions for these two ids, rare pool and zero weights.

**Verify**: `pnpm --filter @relife/web exec vp test run src/game/__tests__/content.test.ts`
→ all pass, especially `validateContent() === []`; no validator exemption added.

### Step 2: Wire the original branch and materialize the inherited-card follow-up

Keep the original trigger, title, body and first label unchanged. First-choice
effects become add-card, `senior_kept`, then queue `rare_senior_kept` with the
balance delay. Second label becomes draft 「放回去，走自己的」, retains
`sayNo: true`, and has only luck +2, yueli +3, `senior_declined`, and queue
`rare_senior_declined`, all numeric values referenced through `BALANCE`.
Remove its old add-card and stress effects. Its draft outcome is:
「你把借书单放回夹页，合上书。晚上的安排还空着，你打算先去看看自己一直没去过的地方。」

Materialize the kept follow-up in code using `s.meta.lastRun.topCardId`, not a
hard-coded content id. Add a small builder beside the senior-scene construction
(extract the existing inline senior builder only if needed for adjacency), then
call it from `milestone` when id is `rare_senior_kept`, after cloning its registered
template. Prepend `{ removeCard: last.topCardId }` to choice 1's outcome effects.
Return the cloned definition; never mutate `EVENT_BY_ID`. A queued kept follow-up
without `meta.lastRun` is an invariant violation, not grounds to invent a card.
Leave queue precedence, due arithmetic and the free-picker block unchanged.

No new RunState fields are necessary: flags already default false when absent,
meta is captured in the run, and the queue already serializes. Old runs that
already resolved the cosmetic scene do not retroactively receive flags or queues;
old runs saved before it will encounter the new choice. Do not bump storage version.

**Verify**: run the focused event and content commands from the table → both pass;
existing fixed-milestone queue displacement remains unchanged.

### Step 3: Add cross-run regression coverage and update the two spec entries

Use `fresh()` and the existing queue test in `events.test.ts` as the patterns.
Construct a real `LastRun` fixture: name, major `cs`, ending `ordinary`, top card
`coffee`, track `job`, full attrs, flags and counters; set `meta.runs: 1`.
Use unclamped starting values, no talents, and controlled roommate affinity.
Add the cases listed in Test plan. Update the G11 senior bullet and rare-pool
count/list in `docs/RE_LIFE_PLAN_01.md` to describe the real refusal, 13-turn queue,
fixed-turn deferral, all-copy removal and scene-only note. Do not reformat that
whole document or repair unrelated stale spec counts.

Bot behavior needs **no code change**. At the initial scene, random samples both
choices; grinder ties (both certain, no track/knowledge); slacker ties (zero
stress). At the kept follow-up, random samples both, grinder ties, and slacker
chooses removal for stress -4. All policies tie on the declined follow-up's
experience/affinity alternatives. Preserve these visible-effect heuristics;
do not teach bots to inspect future queues or previous-run endings.

**Verify**: run fast regression, lint/type check and format commands, then exactly
one balance-simulation command from the table → all expected results hold.

## Test plan

Add focused tests in `game/__tests__/events.test.ts`:
- Parameterize both initial choices: exact card-count delta (+1 versus 0), flags,
  luck/yueli/stress deltas, `said_no` on refusal, exactly one correct queued id,
  and due `{ sem: 5, turn: 0 }`.
- For each branch, at `5:0` pick `ms_midway` without consuming the queue; at `5:1`
  pick its own follow-up once, empty the queue, resolve it and record `seen`.
- Exercise both kept outcomes on separate clones; keeping preserves cards and
  stress, removal clears matching ids from deck/discard/hand and relieves 4 stress.
  Include duplicate ids; unrelated cards and `meta.lastRun` stay unchanged.
- Exercise both declined outcomes separately: +2 yueli versus +2 affinity per
  roommate, no card gift, no changes to `meta`, `desk` or `deskNote`.
- Assert runtime materialization leaves the registered kept template unchanged.
- With either/both history flags true, `matches(state, template.when)` is still
  false for both follow-ups; queue delivery nevertheless succeeds. This guards
  their exclusion from random draws, including plan 002's rare-only pool draw.
- Use `vi.stubGlobal`/`vi.unstubAllGlobals` in `try/finally` for a localStorage
  fake and `readRun` from `store/persist.ts`: a serialized pre-feature run (valid
  v1/core fields, no senior flags or queue entries) still loads unchanged. Resume
  its `0:2` scene and assert both choices work on independent clones. This test
  changes no persistence implementation and must not depend on plans 008/014.

Keep `content.test.ts`'s empty-validation assertion and add registry assertions.
The simulation has empty meta: the new scenes are unreachable and numbers should
not move relative to the post-plan-002 baseline. Do not alter its seeds or targets:
≥40 combined endings; random ending share ≤18%; grinder median GPA 3.3–3.8;
slacker median 2.0–2.8 and failures 35–70%; random breakdowns 15–40%; pooled
mean distinct combos 4–9; all 4,000 runs per policy finish within 2,000 actions.
No claimed new cross-run balance distribution: the fixture tests cover this feature.

## Done criteria

- [ ] Event/content/fast tests pass, with all branch, deferral and save cases above.
- [ ] `validateContent()` remains `[]`; rare count is 16 including dynamic senior.
- [ ] The initial refusal contains no `addCard` or positive stress effect.
- [ ] Both follow-ups are registered, randomly ineligible, and delivered once via queue.
- [ ] All new gameplay numbers live in `BALANCE.events.senior`; bots/RNG are unchanged.
- [ ] One simulation run passes every existing measurable target; lint adds no errors/warnings.
- [ ] Chinese drafts passed through `humanizer-zh`; existing event UI/sticker reused.
- [ ] Formatting meets the documented baseline; only scoped files plus index status changed.

## STOP conditions

Stop and report, without widening scope, if:
- Drift is incompatible with Current state beyond plan 002's stated free-picker changes.
- The `queue` effect cannot target events outside the `milestone` / `crisis` pools.
- Queued events now enforce event-level `when`, making the queue-only sentinel block delivery.
- A new RunState field seems necessary: it would require an explicit old-save default in
  `store/persist.ts` and migration coverage, neither of which this plan authorizes.
- The kept queue can exist without its captured `meta.lastRun`; do not create a fake fallback.
- A change requires modifying effect semantics, bot policy, UI, simulation targets or unscoped files.
- A verification fails twice after a reasonable fix attempt, or the empty-meta simulation moves
  because either follow-up entered random selection. Do not loosen thresholds to make it pass.

## Maintenance notes

- Review the runtime card binding and all-copy removal wording together. Card-instance
  ownership would be a separate engine change; do not quietly promise it here.
- `senior_queue_only` must never acquire a producer. Queue eligibility and random eligibility
  are deliberately different; changing either path requires rerunning these regressions.
- The initial event remains run-local and cross-run meta remains read-only. The note is fiction
  inside the scene, not a new inheritance or multiplayer feature.
