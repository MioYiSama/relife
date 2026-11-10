# Plan 018: Let phone replies create next-week promises

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving on. If a STOP condition occurs, stop and report; do not improvise. Update this plan's status row in `plans/README.md` when finished unless the reviewer owns the index.
>
> **Drift check (run first)**: `git diff --stat 20339ff..HEAD -- packages/web/src/game/{types,balance,effects,engine,board,events,bot}.ts packages/web/src/content/{index.ts,events/pings.ts} packages/web/src/store/persist.ts packages/web/src/ui/stage/{Board.tsx,board.css} packages/web/src/game/__tests__/{board,events,content,sim}.test.ts packages/web/src/store/__tests__/persist.test.ts docs/RE_LIFE_PLAN_01.md plans/README.md`
> Compare changed paths with the Current state excerpts before editing. Plan 002's documented free-pick `pickEvent` changes are expected; do not undo them. The `eligible` and `pickPing` contracts below must still hold. Do not execute this plan before plan 002 lands.

## Status

- **Priority**: P2
- **Effort**: M
- **Risk**: MED
- **Depends on**: plans/002-storylet-pacing.md
- **Category**: direction
- **Planned at**: commit `20339ff`, 2026-11-10

## Why this matters

The supplied bot measurement reports about 14.5 pings per run from 40 authored pings; this plan does not remeasure that baseline. Small immediate stat changes give those frequent replies little influence over the next planning decision. A promise makes a familiar reply matter next week and gives players a deliberate route toward NPC affinity gates without changing bot intelligence.

**Player rule:** Some messages invite you to do something next week; accepting reserves one promise. Play at least one card with its tag next week to keep it and gain affinity with that NPC; otherwise lose a little affinity. Only one promise can be active, and offers never arrive on a semester's final turn.

## Current state

- `packages/web/src/game/types.ts:353-377` defines `Effect`; its existing NPC-affinity variant is `{ npc: NpcId | "crush" | "roommate_random" | "roommates"; add: number }`. A promise's `npc` property will overlap that discriminant: handle `promise` first.
- `packages/web/src/game/types.ts:615-626` defines `ResolveStep`; `kind` currently ends with `"allowance" | "warn"`. `Delta` already represents `{ npc: NpcId; value: number }`. `RunState` has no promise field (`types.ts:740-830`).
- `packages/web/src/game/board.ts:268-278` records actual played tags, not cards merely drawn or contemplated:
  ```ts
  for (const tag of c.tags) {
    count(s, "tag_" + tag);
    s.flags["played_" + tag] = true;
  }
  count(s, "card_" + c.id);
  ```
- `board.ts:30-38` clears `played_` flags in `prepareBoard`. `board.ts:350-361` ends `commitWeek` with desk-note selection, history, discard/hand cleanup and `s.phase = "resolve"`. Settlement can be appended immediately before that final phase assignment without restructuring the function.
- `packages/web/src/game/events.ts:149-157` already accepts generic content conditions:
  ```ts
  function eligible(s: RunState, e: EventDef): boolean {
    if (
      !matches(s, e.when) ||
      (e.once !== false && s.seen.includes(e.id)) ||
      !e.choices.some((c) => matches(s, c.when) && (!c.cost || s.money >= c.cost))
    )
      return false;
  ```
- `events.ts:244-261` selects authored pings through that predicate:
  ```ts
  } else if (random(s, "events") < BALANCE.events.pingChance) {
    const pool = EVENTS.filter((e) => e.pool === "ping" && eligible(s, e));
    if (pool.length) e = weighted(s, "events", pool, (x) => eventWeight(s, x));
  }
  ```
- `packages/web/src/game/cond.ts:11-13,26,33` supports `all`, `not`, flags and played tags. Use a maintained `promise_active` flag; no new `Cond` variant or picker rewrite is necessary.
- `packages/web/src/game/effects.ts:59-88` resolves random roommates using `pick(s, "misc", s.roommates)`, applies affinity modifiers/clamping, returns actual NPC deltas and unlocks NPC cards at the affinity threshold. Reuse this affinity path for settlement.
- `packages/web/src/content/index.ts:224-242,267-275` validates NPC references and sums `effect.add` for every effect containing `npc`. Promise effects must be excluded from immediate affinity budgets, not counted as `undefined` or `NaN`. `ENGINE_GENERATED_FLAGS` is an explicit allowlist (`index.ts:97-113`).
- `packages/web/src/content/cards.ts:3-14,16-83` gives every starting deck `study`, `rest`, `sport`, `eat`, `game`, `fun`, `social`; `shop` covers both final tags. **No starting card has `club`.** A promise must be keepable with any deck, so add seven pings and omit `club`. Do not manufacture a starter club card or change decks.
- `packages/web/src/content/events/pings.ts:4-33` is the content pattern: NPC `speaker`, roommate condition, two replies, refusal marked `sayNo: true`. `game/__tests__/content.test.ts:47-59` currently asserts 40 pings; it must become 47.
- `packages/web/src/store/persist.ts:34-51` checks version and minimal shape, then returns the run:
  ```ts
  const run = value as RunState;
  // seed/runId/rng/board/hand checks precede the return
  return run;
  ```
  Keep storage version 1; default the new field at this boundary. `types.ts:651-653` also permits a saved `event.rerollBase` containing an older RunState.
- `packages/web/src/game/engine.ts:71-93` initializes flags, counters and nullable state. `engine.ts:374-385` acknowledges a ping outcome before `afterWeek`, so a promise created there naturally survives into the next plan phase.
- `packages/web/src/ui/stage/Board.tsx:224-227,264-275` owns the board section and hand buttons. `ui/stage/board.css:30-33` has a suitable low-key highlight:
  ```css
  .week-slot.is-fit {
    background: color-mix(in srgb, var(--week-fit) 13%, white);
    border-color: var(--week-fit);
  }
  ```
  Hand selection already uses `.week-hand-card.is-selected` (`board.css:253-255`); do not impersonate selection.
- `packages/web/src/ui/stage/Resolve.tsx:155-170` renders any non-combo step with its sticker, label and `EffectChips`. `ui/primitives/Stats.tsx:28-52` already renders NPC deltas as affinity chips. No additional resolve panel or animation component is needed.
- `packages/web/src/game/bot.ts:90-105,158-208,248-264` ranks knowledge/progress/stress, chooses randomly for `random`, and never anticipates promises. Preserve those policies unchanged.
- `packages/web/src/game/__tests__/sim.test.ts:8-20,41-60,80-90` runs 4,000 seeds per policy, retains final RunState, and prints per-policy aggregates. Measure actual settlement deltas rather than estimating `8 × kept - 4 × broken` (modifiers and bounds can change that).
- `packages/web/src/ui/ending/Dossier.tsx:54-61,95-107` has fixed stats and authored NPC ending lines, not a generic counter recap. `game/summary.ts:139-161` composes the biography from ending/title/NPC/regret lines. Leave promises as counters; do not add dossier UI or biography copy.
- Repo conventions: `AGENTS.md:3-7` requires `humanizer-zh`, `design-taste-frontend`, Base UI + Tailwind, and “Avoid unnecessary secondary labels and descriptions. Let the layout do the explaining.” `DESIGN.md:17-29,75-92,143-148` supplies blue primary, warm paper, 8px/12px radii and quiet pill badges. Reuse `Sticker`/existing primitives, existing art only.
- `packages/web/src/content/STYLE.md:3-13`: second-person present tense; body 60–160 characters, at most three paragraphs; labels ≤12; outcomes 20–80; no forbidden third-person pronouns; one conditional/cost/check reply; refusals use `sayNo`. All Chinese copy below is **draft** and must pass `humanizer-zh` before landing.

## Commands you will need

Run from repository root; no dependency installation is needed.

| Purpose | Command | Expected on success |
|---|---|---|
| Engine board tests | `pnpm --filter @relife/web exec vp test run src/game/__tests__/board.test.ts` | existing and promise tests pass |
| Event/content tests | `pnpm --filter @relife/web exec vp test run src/game/__tests__/events.test.ts src/game/__tests__/content.test.ts` | all pass; `validateContent()` is `[]` |
| Save tests | `pnpm --filter @relife/web exec vp test run src/store/__tests__/persist.test.ts` | old/new saves pass |
| Fast suite | `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` | all pass; baseline was 322 tests in 9 files |
| Balance simulation | `pnpm web:test` | all tests pass; about 215 s; promise table printed |
| Optional isolated simulation | `pnpm web:test:sim` | use only if plan 001 added it; same simulation targets |
| Lint/typecheck | `pnpm exec vp lint` | zero errors; no additional warnings over baseline 59 |
| Format touched files | `pnpm exec vp fmt <touched-paths>` | exit 0 |
| Format check | `pnpm exec vp fmt --check` | no failures except pre-existing `docs/RE_LIFE_PLAN_01.md` if plan 001 is absent |
| Build / manual app | `pnpm web:build` / `pnpm web:dev` | build exits 0 / app opens for manual checks |

## Suggested executor toolkit

- Read `humanizer-zh` before editing any Chinese player copy, including labels, accessible names and settlement text.
- Read `design-taste-frontend`, `DESIGN.md` and `content/STYLE.md` before UI/content work. This is a small game-board addition, not a page redesign; do not introduce marketing sections, assets or a new design system.
- Match `game/__tests__/board.test.ts:10-50` for real reducer fixtures and deterministic blocked-slot setup; match `content.test.ts:15-43` for validator fixtures.

## Scope

**In scope** (only these implementation files, plus this plan's index status):
- `packages/web/src/game/{types,balance,effects,engine,board}.ts`
- `packages/web/src/content/{index.ts,events/pings.ts}`
- `packages/web/src/store/persist.ts`
- `packages/web/src/ui/stage/{Board.tsx,board.css}`
- `packages/web/src/game/__tests__/{board,events,content,sim}.test.ts`
- `packages/web/src/store/__tests__/persist.test.ts` (create only if plan 014 has not already created it)
- `docs/RE_LIFE_PLAN_01.md` (one G9 mechanics paragraph and the ping pool count)
- `plans/README.md` (018 status only)

**Out of scope**:
- Changes to `events.ts`, `cond.ts`, `bot.ts`, resolve UI, ending/dossier UI, summary generation or decks. Read these contracts; do not refactor them.
- AI response schemas/conversion/server prompts: promises are authored content only.
- Storylet pacing, new NPC arcs, additional tags/assets, bot optimization, notifications, tutorials, multiple promises, cross-semester deadlines, save-version bumps or general save validation.

## Git workflow

- Branch `advisor/018-ping-promises` after plan 002 is integrated.
- Commit per step or logical unit; short lowercase messages, e.g. `add next week promises`.
- Do not push or open a PR unless the operator instructs it. Preserve unrelated working-tree changes.

## Steps

### Step 1: Add the promise contract and one-week engine settlement

1. Add exactly this Effect variant and RunState field in `game/types.ts`:
   ```ts
   | { promise: CardTag; npc: NpcId | "roommate_random" }
   // RunState:
   promise: { tag: CardTag; npc: NpcId } | null;
   ```
   Add `"promise"` to `ResolveStep.kind`; keep `Delta` unchanged. Document `promises_kept`, `promises_broken`, and `promise_affinity_net` in the counter comment. Counters use their existing implicit zero default, not new RunState fields.
2. Add `BALANCE.promise: { keep: 8, miss: 4 }`; these are the only new gameplay magnitudes. Set `promise: null` in `newRun`.
3. In `applyEffects`, handle `"promise" in e` before `"npc" in e`. If already active, ignore the second promise without consuming RNG. Otherwise resolve `roommate_random` exactly once with the existing `misc` picker, store the concrete NPC/tag and set `flags.promise_active = true`. Promise creation changes no affinity and returns no affinity delta.
4. In `content/index.ts`, register `promise_active` in `ENGINE_GENERATED_FLAGS` with a lifecycle comment. Teach effect validation to validate promise NPCs (only the random-roommate alias is allowed), and check that the promise tag appears among authored card tags. Branch before generic NPC handling. In `budgetPaths`, only immediate NPC effects with `add` contribute affinity: promise creation contributes zero. Add a validator regression so an ordinary oversized affinity effect after a promise still fails; do not hide it with NaN.
5. At the very end of `commitWeek`, immediately before `s.phase = "resolve"`, inspect the active promise against `s.flags["played_" + promise.tag]`. Apply one existing NPC effect with `keep` or `-miss`, increment the matching counter, and sum the returned actual NPC deltas into signed counter `promise_affinity_net`. Reuse `applyEffects` so affinity modifiers, bounds and card unlocks stay consistent.
6. Append one slotless `ResolveStep` with `kind: "promise"`, the promised tag's existing sticker, the returned deltas, and draft label `${NPCS[npc].name}：赴约了` or `${NPCS[npc].name}：没等到你`. The label must remain visible even if affinity was clamped and deltas are empty. Clear `promise` and set `promise_active = false`; never clear it during `prepareBoard`.
7. Add board/event unit tests listed below as part of this logical unit. Do not change risk-queue ordering or move the rest of `commitWeek` around.

**Verify**: `pnpm --filter @relife/web exec vp test run src/game/__tests__/board.test.ts src/game/__tests__/events.test.ts src/game/__tests__/content.test.ts` → all existing and new engine/validator tests pass; content still validates.

### Step 2: Add seven authored promise pings

Append the drafts below in `content/events/pings.ts`. Each uses `kind: "ping"`, `pool: "ping"`, `title: NPCS[speaker].name` (or the existing literal name convention), `speaker`, the listed sticker and `tags: [tag]`. Leave default once-per-run behavior and weight intact. Do not retrofit the 40 existing messages.

Every event has `when: { all: [{ stat: "turn", lte: 1 }, { not: { flag: "promise_active" } }, { npc: speaker, roommate: true }] }`. Give its yes choice the same turn/no-active guard as `when`; this supplies STYLE's conditional reply and protects a stale offer. Yes effects are exactly `[{ promise: tag, npc: speaker }]`; no effects are `[]`, with `sayNo: true`. Refusal forgoes the invitation but causes no immediate affinity loss. Keep all numbers out of authored effects.

The following are complete draft bodies, replies and outcomes. Run every string through `humanizer-zh`; preserve next-week timing and the promised activity. Break bodies into at most three chat bubbles without changing their meaning.

| id suffix | speaker | tag | sticker |
|---|---|---|---|
| `sport` | `ziheng` | `sport` | `running-shoe` |
| `eat` | `xiaoman` | `eat` | `cooked-rice` |
| `study` | `ziheng` | `study` | `books` |
| `game` | `duoduo` | `game` | `video-game` |
| `social` | `xiaoman` | `social` | `shopping-bags` |
| `fun` | `yiwei` | `fun` | `shopping-bags` |
| `rest` | `shenmo` | `rest` | `bed` |

Use IDs `ping_promise_<suffix>`.

**sport**
- Body: 你收到周自横发来的跑道照片，镜头边上还有半只没系好鞋带的鞋。消息接着弹出来：“下周一起动一动？不测配速，也不算圈数。你肯来，我就把那个一直报成绩的手表留在宿舍。”
- Yes `约好下周运动` → 你回了一个好字，把运动鞋从床底拖出来。下周的课表还没排，这件事先记下。
- No `留着自己安排` → 你说下周想自己安排，周自横收回了组队邀请。那张跑道照片仍留在聊天里。

**eat**
- Body: 你正准备关掉手机，白小满发来一张食堂菜单，三号窗口被圈了两遍。消息里说新来的师傅终于不把土豆炒成薯片，下周想找你一起吃顿饭。你放大照片，看见菜单底下还写着“售完不补”。
- Yes `约好下周吃饭` → 你答应下周一起吃饭，顺手存下菜单。白小满回了个空餐盘，表示已经开始等。
- No `先别替我占座` → 你说先别替自己占座，下周的饭点还没定。白小满把圈好的菜单留给你参考。

**study**
- Body: 你收到周自横拍来的复习提纲，第一页只有标题，第二页已经写满。消息说下周想约你一起自习，谁先看懂就给对方讲一遍。你往后翻了翻，发现最后还留着一整页空白，页眉写着“不会的”。
- Yes `约好下周自习` → 你答应一起看书，把提纲存进学习文件夹。那一页不会的题，下周再慢慢填。
- No `按自己的进度来` → 你说想先按自己的进度复习，周自横把空白提纲也发过来。下周各自找座位。

**game**
- Body: 你点开许多多的消息，先看见一张灰掉的组队界面。今晚已经散场，许多多想把下一局放到下周，还特地补了一句不用打排位。你盯着截图，发现队伍备注已经从“必胜”改成了“来个人就行”。
- Yes `约好下周开黑` → 你答应下周一起玩，许多多给你留了个队伍位置。今晚的电脑先不用打开。
- No `留出别的安排` → 你说下周先不组队，许多多把位置重新开放。你关掉截图，课表上仍留着空格。

**social**
- Body: 你收到白小满发来的问号，后面跟着一张空白行程表。下周想约你一起出去逛逛，不赶打卡，也不用帮忙凑饭局。你正想问去哪，下一条消息已经到：“地点可以慢慢挑，先问你愿不愿意来。”
- Yes `约好下周碰面` → 你答应下周见面，地点暂时还空着。白小满在行程表上先写下了你的名字。
- No `这次先不约` → 你说这次先不约，白小满把行程表收起来。下周想见谁、想去哪，你再自己决定。

**fun**
- Body: 你收到江一苇拍来的街边橱窗，玻璃上映着一截琴包。下周想找你出去逛一会儿，不排练，也不讨论演出。你把照片往旁边划，第二张是隔壁店的打折牌，才明白这趟出门大概也不会空着手回来。
- Yes `约好下周逛逛` → 你答应下周一起出去逛，先把店铺照片存好。江一苇说琴包这回就留在宿舍。
- No `留在学校忙别的` → 你说下周想留在学校，江一苇把店铺地址发来。逛街这件事，暂时不算进安排。

**rest**
- Body: 你收到沈默发来的一张枕头照片，边上压着摊开的笔记。消息只有几行：下周找个空当一起歇歇，不带题，也不比谁先睡着。你把照片放大，发现笔记角上贴着便签，提醒沈默记得把闹钟关掉。
- Yes `约好下周休息` → 你答应下周留点时间休息，把消息标成未读。空下来的那段时间，不必急着填满。
- No `先按自己的节奏` → 你说想先按自己的节奏来，沈默回了一个点头。下周的闹钟，还是由你自己决定。

Update the ping count assertion to 47. Test each promise event's yes/no shapes, refusal marking, base-deck tag coverage, turn-2 exclusion and exclusion while active. Do not export `eligible` just for testing: isolate a target ping by marking all other events seen, disabling AI and setting `rng.events = [0, 0, 0, 0]` so the chance draw succeeds, then call `pickPing`. Include eligible turn 0 and turn 1 controls and a non-roommate exclusion.

**Verify**: `pnpm --filter @relife/web exec vp test run src/game/__tests__/events.test.ts src/game/__tests__/content.test.ts` → all pass, 47 authored pings, `validateContent()` returns `[]`.

### Step 3: Show the active promise without adding chrome

1. In `ui/stage/Board.tsx`, show one inline small pill inside the existing board section, just above the timetable, only when `run.phase === "plan" && run.promise`. Render the concrete `NPCS[npc].name` plus the tag's existing `Sticker`. No heading, subtitle, tutorial, timer, reward preview or separate panel.
2. Use a small local typed tag-to-sticker/name mapping for all `CardTag` values (the contract permits more than the seven authored offers). Reuse existing art: study/books, rest/bed, sport/running-shoe, eat/cooked-rice, phone/mobile-phone, game/video-game, fun and social/shopping-bags, work/page-facing-up, club/guitar, track/memo, date/love-letter. Draft tag names: 学习、休息、运动、吃饭、手机、游戏、放松、打工、社交、社团、方向、约会. Its accessible name identifies NPC plus promised activity; do not add visible secondary text.
3. Mark matching hand buttons with a dedicated `is-promise` class when `CARDS[id].tags.includes(run.promise.tag)`. Reuse the existing `.week-slot.is-fit` color-mix/border treatment in `board.css`, not the `is-selected` state. Use the quiet primary color; preserve focus outlines, selected-state precedence, drag behavior, hotkeys and placement geometry. No new interaction or RNG calls.
4. Confirm the generic resolve renderer displays the new slotless step and its affinity chip; no edits to `Resolve.tsx` or `Stats.tsx` are expected. Check kept and broken cases, including empty clamped deltas.

**Verify**: `pnpm exec vp lint` and `pnpm web:build` → zero errors / build exits 0. With `pnpm web:dev`, inspect a reducer-created promise at 390px and 1440px, keyboard and reduced motion: one small NPC/sticker chip, matching cards highlighted, existing placement works, settlement appears in the normal animation, chip disappears afterward, no new descriptions or horizontal overflow. Do not commit debug fixtures or controls.

### Step 4: Keep old version-1 saves loadable

In `store/persist.ts`, after existing acceptance checks and before returning, apply `run.promise ??= null`, then derive `run.flags.promise_active = run.promise !== null`. This repairs the derived flag as well as defaulting old saves; preserve a valid active promise unchanged. Normalize any saved `event.rerollBase` RunState the same way (including a nested base if present), so reroll cannot restore a state lacking the new field. This is additive compatibility, not a broad save-migration redesign; do not bump the version or remove an otherwise accepted old save.

Extend `store/__tests__/persist.test.ts` if plan 014 provided it; otherwise create it using `vite-plus/test`, an in-memory localStorage stub and cleanup restoring globals. Use `newRun`/JSON round trips, not an incomplete hand-written RunState cast. Delete `promise` from the serialized fixture to represent the old format. Cover old save default, old nested reroll base, active promise/tag/NPC round trip, derived active flag, and unchanged invalid-version behavior.

**Verify**: `pnpm --filter @relife/web exec vp test run src/store/__tests__/persist.test.ts` → all save cases pass; old saves remain present and usable.

### Step 5: Measure balance, document the rule and finish

Extend `Simulation` and its accumulation/printed policy table with totals and per-run means for `promisesKept`, `promisesBroken`, and `promiseAffinityNet` (read missing counters as zero). Use the signed actual delta counter from step 1. Keep all three bot policies and every existing simulation assertion unchanged; new promise effects naturally score zero in their existing ranking functions. Random replies remain random and placement ignores promises; grinder/slacker keep their existing ranks and also ignore promises. Add no promise-aware ranking or selection branch.

Acceptance target: the random policy's printed mean promise affinity change per run is within **[-10, +10]**. This is a reviewed balance target, not a new brittle assertion. All existing targets still apply: ≥40 pooled endings, random ending share ≤18%, grinder GPA median 3.3–3.8, slacker median 2.0–2.8, slacker failure rate 35–70%, random breakdown rate 15–40%, pooled distinct combos mean 4–9, and every run completes within the action cap. If adjustment is necessary, change only `BALANCE.promise.keep/miss`, rerun, and retain the reported values; never relax old assertions or make bots smarter. Stop if reasonable promise-only tuning cannot satisfy both old and new targets.

Update G9 in `docs/RE_LIFE_PLAN_01.md` with the next-week/same-semester/one-active rule, kept/missed balance keys, counters and the authored-only boundary. Update only the ping row to 47 (40 existing + 7 promise invitations, club deliberately omitted). Pass new Chinese prose through `humanizer-zh`; do not rewrite unrelated historical spec sections. Leave dossier stats and recap unchanged because there is no existing promise recap slot.

Format touched files, run final gates, record the simulation's actual numbers in the completion report, and update only plan 018's index row.

**Verify**: `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'`, `pnpm web:test` (or fast suite plus `pnpm web:test:sim` when available), `pnpm exec vp lint`, `pnpm exec vp fmt --check`, `pnpm web:build` → tests/build pass, no lint errors or added warnings, format passes subject only to the known spec-file baseline, all old balance targets pass and random mean promise affinity lies in [-10, +10].

## Test plan

- In `board.test.ts`, use its reducer fixture and placement helper: kept with one matching card, broken with no matching tag, multiple matching cards reward only once, and unrelated cards do not count. Use a non-affinity-producing `study`/`rest` card to isolate the promise delta.
- Verify promise is cleared and active flag false after the first settlement; a second week changes neither promise counter. `prepareBoard` must clear old `played_` flags but preserve an active promise; previous-week matching cards cannot fulfill it.
- Check one new slotless promise resolve step, correct concrete NPC, returned actual delta, affinity bounds and ordinary affinity modifiers/card unlock behavior. Check `promise_affinity_net` uses clamped actual gain/loss; a boundary can produce zero while still recording kept/broken.
- In `events.test.ts`, directly apply a concrete and a random-roommate promise effect: no immediate affinity delta; random target is a run roommate and remains fixed through settlement; no game RNG stream changes for concrete creation, and only `misc` changes for random creation. A second creation does not replace the first or consume RNG.
- Test a real ping yes choice followed by outcome acknowledgment, next `plan` and `commitWeek`: the accepting week's old played flags do not settle it early. No reply sets `said_no` and creates no promise. Cover turn 0/1 eligibility, turn 2 exclusion and no offer while active.
- In `content.test.ts`, assert count 47, valid tags/NPCs and `validateContent() === []`; reject invalid promise refs and ordinary oversized affinity effects following a promise. Preserve all pre-existing validator tests.
- In `store/__tests__/persist.test.ts`, test old missing-field and nested-reroll saves, active round trips, flag derivation and version rejection with restored globals between cases.
- Run the unchanged 12,000-run simulation with the new printed measurements; report all three policy means and the random [-10, +10] target. Do not add a new assertion for that measurement.

## Done criteria

- [ ] Scoped engine/content/save tests and the fast suite pass; all named regression cases exist.
- [ ] Seven new invitations cover the seven base-deck-supported tags, 47 total pings, content validator empty.
- [ ] Every new RunState field defaults on old-save load, including saved reroll snapshots; storage remains version 1.
- [ ] A promise lasts exactly the next planning week, settles once using played tags, has a visible normal resolve step and records actual signed affinity delta.
- [ ] Plan board has one chip and matching-card highlights, without new descriptions, chrome or interaction regressions at mobile/desktop sizes.
- [ ] Existing simulation assertions all pass; printed random mean promise affinity is within [-10, +10], with no promise-aware bots.
- [ ] Lint/typecheck and build exit 0; no new warnings; formatter meets the documented baseline.
- [ ] Only scoped paths changed; G9/ping count updated, all Chinese drafts humanized, no temporary fixtures remain, index row updated.

## STOP conditions

Stop and report instead of improvising if:
- Plan 002 has not landed, or its implementation changed `pickPing` / `eligible` from the excerpts above. Expected changes within `pickEvent`'s free-pick branch alone are not a blocker.
- Settlement cannot be appended after all `played_<tag>` flags without restructuring `commitWeek`.
- Any other in-scope contract differs from these excerpts in a way not explained by a landed related plan; reconcile before proceeding.
- Supporting the new Effect requires a second affinity interpreter, changing bot strategy, adding a Cond variant or editing the AI/server contract.
- A required change needs an out-of-scope file, a verification fails twice after a reasonable repair, or promise-only BALANCE tuning cannot preserve all existing simulation targets plus the random net-affinity target.

## Maintenance notes

- `promise` is authoritative; `promise_active` is derived and must be created, cleared and load-normalized with it. Do not clear promises with per-week played flags.
- Promise effects share the `npc` property with immediate affinity effects: future interpreters/validators must distinguish them before accessing `add`.
- Keep measurement based on actual returned deltas; multiplying kept/missed counts loses bounds and talent modifiers.
- Adding a future invitation tag requires a deck-availability check and tag sticker/copy coverage. Club was intentionally omitted because it is not in every starting deck.
- No dossier/biography/schema expansion is deferred work here: retaining counters without new UI is the chosen complete behavior.
