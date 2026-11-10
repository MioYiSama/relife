# Plan 023: Make earlier choices return as handwritten and AI scenes

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm its expected result before continuing. Stop and report on the conditions below; do not improvise. Update this plan's status in `plans/README.md` when finished, unless the reviewer maintains the index.
>
> **Drift check (run first)**: `git diff --stat 20339ff..HEAD -- packages/web/src/content/events/callback.ts packages/web/src/content/events/milestone.ts packages/web/src/content/events/daily-class.ts packages/web/src/content/events/club.ts packages/web/src/content/events/daily-money.ts packages/web/src/content/events/pings.ts packages/web/src/content/index.ts packages/web/src/content/STYLE.md packages/web/src/game/types.ts packages/web/src/game/balance.ts packages/web/src/game/engine.ts packages/web/src/game/events.ts packages/web/src/game/summary.ts packages/web/src/game/__tests__/content.test.ts packages/web/src/game/__tests__/callbacks.test.ts packages/web/src/game/__tests__/sim.test.ts packages/web/src/ai/director.ts packages/web/src/ai/__tests__/director.test.ts packages/web/src/store/persist.ts packages/web/src/store/__tests__/persist.test.ts packages/server/src/shared.ts packages/server/src/routes/ai.ts packages/server/src/lib/prompts.ts packages/server/src/__tests__/ai.test.ts`
> Compare changed files to the excerpts below. Changes required by dependencies 002/003 are expected: read those landed implementations and integrate with them. Unrelated semantic drift is a STOP condition, not permission to restore old code.

## Status

- **Priority**: P3
- **Effort**: L
- **Risk**: MED
- **Depends on**: plans/002-storylet-pacing.md; plans/003-tighten-server-input-contracts.md
- **Category**: direction
- **Planned at**: commit `20339ff`, 2026-11-10

## Why this matters

Most choices end with their immediate rewards. A later scene that remembers a specific choice makes the run feel continuous, including with AI disabled. Ship the handwritten half independently; AI may replace a callback, never make it necessary.

**Player rule:** Some choices leave a mark that returns in a later scene. Handwritten consequences appear at least two semesters later; with AI enabled, a semester scene can instead continue one recorded fact from an earlier semester. Either version settles that thread, so the same choice does not produce both versions.

## Current state

- `packages/web/src/game/types.ts:379-395` defines outcomes and choices; neither carries callback metadata:
  ```ts
  export interface Outcome {
    text: string[];
    effects: Effect[];
  }
  ```
  `RunState` has `flags` at line 769, `seen` at 799, and semester AI slots at 801–804:
  ```ts
  ai: Record<
    number,
    { scene?: EventDef; ping?: EventDef; usedScene?: boolean; usedPing?: boolean }
  >;
  ```
- `packages/web/src/game/events.ts:156-182` rejects seen events and adjacent daily scenes with the same `scene`. At 251–266, `resolveChoice` selects `ok`/`fail`, applies its effects, then pushes the event into `seen`. This is the place to capture newly set marks, including failed outcomes that genuinely performed the action.
- `packages/web/src/game/events.ts:230-242` currently injects AI before the free draw. **Do not extend that version.** Plan 002 moves substitution into a pool-first daily draw and keeps its RNG consumption independent of AI availability.
- `packages/web/src/game/engine.ts:71-72,95-98` initializes flags/counters/seen/AI but no marks. Its `aiContent` branch at 197–207 copies scene/ping into the requested semester. The reroll branch at 331–344 restores a full pre-choice snapshot; mark recording must therefore live inside that snapshot's normal resolution path.
- `packages/web/src/store/persist.ts:34-52` accepts version-1 saves, checks a few core fields, and returns the cast run without defaults:
  ```ts
  const run = value as RunState;
  // seed/runId/rng/board/hand checks ...
  return run;
  ```
  `ActiveEvent.rerollBase` is also a `RunState` (`game/types.ts:647-649`); old pending rerolls need defaults too.
- `packages/web/src/game/summary.ts:94-120` builds `Brief` and drops oldest `recent` entries until the serialized brief fits its bound. `packages/web/src/ai/director.ts:17-35` requests once at `semIntro`, passes `brief(run)`, converts results, and dispatches `aiContent`; rejection is swallowed without affecting gameplay.
- `packages/server/src/routes/ai.ts:11-34` validates a brief, including a serialized 2,000-character bound. At 170–187 it fills `SEMESTER_SYSTEM`, then sends that system message and `JSON.stringify(input.brief)` as the user message. The line need not be interpolated into system instructions.
- `packages/server/src/lib/prompts.ts:1-4` begins:
  ```ts
  export const SEMESTER_SYSTEM = `你是文字游戏《Re:LIFE》的编剧。故事发生在虚构的鹿鸣大学，对玩家用第二人称「你」。
  文风：吐槽幽默为主，笑点来自具体的大学生活细节，不堆网络流行语。不用「他」「她」，用名字。不出现真实校名和真实人物。不涉及政治、色情、自伤。
  根据玩家档案写两段内容，必须用到档案里的专业、室友或最近发生的事，让玩家觉得这是只属于这一局的剧情。
  只输出一个 JSON 对象，不要任何其他文字：
  ```
- `packages/web/src/content/index.ts:63-89` registers handwritten arrays. `game/__tests__/content.test.ts:51-62` asserts 62 daily events today; preserve dependency-added content and add eight rather than resetting counts. Its existing registry test asserts `validateContent()` is empty.
- `packages/web/src/game/bot.ts:65-107,245-265` values visible effects only: random picks a legal choice, grinder ranks probability/progress/knowledge, slacker minimizes expected stress. `game/__tests__/sim.test.ts:27-120` already runs 4,000 seeds per policy with AI off and six acceptance assertions; keep those assertions intact.
- `packages/web/src/content/STYLE.md:3-14` requires humanizer-zh, second-person event copy, 60–160 body characters, 20–80 result characters, 2–3 choices, and a check/cost/condition on at least one choice. `AGENTS.md:4-7` says use humanizer-zh, Base UI/Tailwind for UI, and “Avoid unnecessary secondary labels and descriptions. Let the layout do the explaining.” `DESIGN.md:10-17` defines quiet canvas/surface/ink tokens. This plan needs no new UI or artwork.

## Commands you will need

Run from the repository root; use vite-plus, not a second toolchain.

| Purpose | Command | Expected |
|---|---|---|
| Content gate | `pnpm --filter @relife/web exec vp test run src/game/__tests__/content.test.ts` | all pass; validator empty |
| Callback gate | `pnpm --filter @relife/web exec vp test run src/game/__tests__/callbacks.test.ts` | all pass |
| Director gate | `pnpm --filter @relife/web exec vp test run src/ai/__tests__/director.test.ts` | all pass |
| Persistence gate | `pnpm --filter @relife/web exec vp test run src/store/__tests__/persist.test.ts` | all pass |
| Fast web suite | `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` | all pass |
| Server suite | `pnpm server:test` | all pass |
| Simulation | `pnpm web:test` | all assertions pass; about 215 seconds today |
| Lint/type-check | `pnpm exec vp lint` | exit 0; no new warnings (59 baseline) |
| Format touched paths | `pnpm exec vp fmt <touched-paths>` | exit 0 |
| Format check | `pnpm exec vp fmt --check` | no findings except existing `docs/RE_LIFE_PLAN_01.md` until 001 fixes it |
| Build | `pnpm web:build` | exit 0 |

If plan 001 has landed, `pnpm web:test:sim` may replace the simulation command; still run the fast suite separately. Do not run simulation after every step: run it once for Part A and once after Part B.

## Suggested executor toolkit

- Invoke `humanizer-zh` on every new Chinese string below, including authored fact lines and the added prompt instruction. They are drafts, not approved copy. Keep their facts, consequence, bounds, and trade-offs intact.
- Read `packages/web/src/content/STYLE.md`. If a UI change unexpectedly becomes necessary, stop first; any approved UI must use design-taste-frontend, `DESIGN.md`, Base UI + Tailwind and existing `ui/primitives/*`. Do not add callback badges, help panels, or secondary descriptions.

## Scope

**In scope:** precisely the paths in the drift-check command. Create `content/events/callback.ts`, `game/__tests__/callbacks.test.ts`, and `ai/__tests__/director.test.ts`; create `store/__tests__/persist.test.ts` only if absent (extend it if plan 014 already created it). All web paths here are under `packages/web/src/`; all server paths are under `packages/server/src/`.

**Out of scope:** bot changes, pacing/pool policy changes, new condition/effect variants, AI output schema changes, retries, provider configuration, chat/biography behavior, new assets/UI, storage version bumps, and unrelated save validation. Do not edit `game/bot.ts` or loosen any existing simulation assertion. `plans/README.md` is only an executor status update.

## Git workflow

- Branch `advisor/023-callback-storylets-and-ai-callbacks`.
- Commit Part A independently, then logical Part B units; short lowercase messages, e.g. `add handwritten callbacks`, `continue marks with ai`.
- Do not push or open a PR unless instructed.

## Steps

### Step 1: Author eight set-ups and eight handwritten consequences (Part A)

Use the following eight **existing** choices without rewriting their existing prose. Their ids/labels were checked at HEAD. `id` below is the flag and future mark id; callback event id is the same suffix with `callback_` instead of `mark_`.

| id | Source file under `content/events/` | Event id / exact choice label / outcome | Last set-up semester | Callback minimum semester |
|---|---|---|---:|---:|
| `mark_window` | `milestone.ts` | `ms_checkin` / 挑靠窗的床 / ok | 0 | 2 |
| `mark_door` | `milestone.ts` | `ms_checkin` / 挑靠门的床 / ok | 0 | 2 |
| `mark_upper_bunk` | `milestone.ts` | `ms_checkin` / 爬上剩下的铺 / ok | 0 | 2 |
| `mark_class_help` | `daily-class.ts` | `daily_classroom_called` / 承认没懂再请教 / ok | 4 | 6 |
| `mark_cet_notes` | `milestone.ts` | `ms_cet` / 提笔认真作答 / ok only | 2 | 4 |
| `mark_band_cable` | `club.ts` | `club_band_1` / 出钱换根连接线 / ok | 3 | 5 |
| `mark_paid_files` | `daily-money.ts` | `daily_money_month_end` / 接资料整理活 / ok and fail | 3 | 5 |
| `mark_home_photo` | `pings.ts` | `ping_home_photo` / 也拍校园发去 / ok | 3 | 5 |

Locations: `milestone.ts:164-193,313-333`; `daily-class.ts:40-88`; `club.ts:76-108`; `daily-money.ts:5-38`; `pings.ts:590-600`. Bed choices are mutually exclusive; that is intentional. Both paid-file outcomes actually deliver paid work; failed CET does not earn a passing-exam mark.

Put every new tuning number in `game/balance.ts` under `BALANCE.callbacks`: `weight: 3`, `handwrittenDelay: 2`, `aiDelay: 1`, `setupLastSem` keyed by the eight suffixes above; `cost` keyed by suffix with values `window:20, door:40, upper_bunk:30, class_help:20, cet_notes:20, band_cable:40, paid_files:20, home_photo:30`; and `attrGain:2, effortStress:3, reliefStress:-2, roommateGain:2`. Add `randomMeanMin:0.5, randomMeanMax:2` for the new simulation gate. Existing budgets remain authoritative.

Append this **conditional** effect to each named outcome, using its own suffix and BALANCE entry:
```ts
{ when: { stat: "sem", lte: BALANCE.callbacks.setupLastSem.window },
  then: [{ flag: "mark_window" }] }
```
This is necessary: a static `sem >= 2` alone cannot mean “two semesters after a variable-time choice.” A late set-up retains its old outcome but does not seed this feature. Do not shorten the source event's eligibility or invent a timestamp condition. CET retries after semester 2 must not set its mark.

Create `content/events/callback.ts`, default-exporting eight `EventDef`s. Each is `kind:"scene", pool:"daily", once:true, weight:BALANCE.callbacks.weight`, no tags (avoid an incidental tag multiplier), and:
```ts
when: { all: [ { flag: "mark_window" },
  { stat: "sem", gte: BALANCE.callbacks.setupLastSem.window + BALANCE.callbacks.handwrittenDelay } ] }
```
Use each row's appropriate flag/bounds. Normal daily scene-repeat filtering and plan 002's pool-first draw still apply. Do not force callbacks into the queue or increase daily-pool weight. Register the array once in `content/index.ts`. Update the existing daily-count assertion in `content.test.ts` by eight now, preserving any dependency additions, so this step's content gate can pass before step 2 adds deeper tests.

Full draft event copy follows. Each A option has the corresponding `BALANCE.callbacks.cost` (deducted via `ChoiceDef.cost`, not duplicated in effects). A gains `attrGain` in the named attribute and `effortStress`; the three dorm A options additionally gain `roommateGain` for `roommates`. Every B is free, gains `reliefStress`, and forgoes the task/reward described. No checks or fail branches are needed. All eight use existing sticker `books`; reuse the existing event screen.

**`callback_window` — title 窗边又漏风 / scene dorm / A attribute yueli**
- Body: 你刚合上书，窗边又响起熟悉的哐当声。入学时挑了靠窗的床，关窗也跟着成了你的活。如今窗扣松了，{r1}抱着被子等风停，{r2}翻出报修二维码，{r3}找来一卷只剩纸芯的胶带。楼下的小店还没关门，明早的作业也还没写完。
- A label 买胶带先封窗；result: 你买回胶带封住缝隙，再补上报修单。风声轻了，今晚给作业留的时间也少了一截。
- B label 把报修单交出去；result: 你把二维码发进群里，先拉好自己的床帘。今晚不再跑腿，漏风的窗仍等着有人处理。

**`callback_door` — title 门口的旧习惯 / scene dorm / A attribute renyuan**
- Body: 你还没放下书包，门外先响起一串敲门声。入学时挑了靠门的床，开门这件事慢慢都有了默认人选。{r1}忘带钥匙，{r2}提着两袋东西，{r3}在群里问能不能顺便接一下快递。你刚坐稳的椅子，又离桌子远了一点。
- A label 买挂钩整理钥匙；result: 你买回挂钩，把备用钥匙的位置说清楚。大家少跑几趟，你的这顿晚饭却又吃凉了。
- B label 约定各带各的钥匙；result: 你在群里说好以后先带钥匙，今晚不再守门。耳边清静下来，门外的敲门声还得另找人应。

**`callback_upper_bunk` — title 那块没借出的桌角 / scene dorm / A attribute linggan**
- Body: 你从上铺下来，发现桌角还留着入学时摆的那摞课本。当初爬上剩下的铺，倒一直保住了这块没人借用的位置。{r1}拿着一张海报草稿过来，想借桌面赶个排版；纸张摊开后，你今晚准备读的书只剩下一条窄窄的边。
- A label 买夹板一起排版；result: 你买块夹板把草稿铺平，陪着改好两处错位。海报能交了，自己的书只能留到明晚。
- B label 留好自己的桌面；result: 你收齐课本，没有把桌角让出去。今晚读完了原定章节，那张海报仍得去别处找位置。

**`callback_class_help` — title 又一次课后留下 / scene classroom / A attribute xueshi**
- Body: 你收书时，老秦又把保温杯放在讲台边。早先那次没懂就留下请教的事，老秦还记着。今天有位同学也卡在同一个前提，老秦问你愿不愿意把当时的笔记找出来。你翻到折角的一页，午饭的队伍大概已经排到门口。
- A label 印份旧笔记再讲；result: 你印出旧笔记，陪着从前提推到结尾。问题终于接上了，午饭只剩窗口最后一盘菜。
- B label 留下页码先去吃饭；result: 你圈好关键页码，把书递过去就去吃饭。午休保住了，当面讲清那一步的机会也让了出去。

**`callback_cet_notes` — title 词汇书又被翻开 / scene library / A attribute xueshi**
- Body: 你把四级词汇书从书架底下抽出来，夹着的准考证已经有点卷边。那次认真答完并查到合格的经历，被同学记住了。如今有人问能不能借走这本书，顺便讲讲最后几周怎么安排。你本来打算用这个下午补上另一门课的进度。
- A label 印张复习安排；result: 你印好当时的安排，边翻旧书边讲清取舍。对方记满一页，你自己的复习又往后挪了些。
- B label 借出书先做作业；result: 你把书借出去，提醒别把那张旧准考证弄丢。手头作业按时写完，复习经验只能改天再聊。

**`callback_band_cable` — title 连接线还在 / scene clubroom / A attribute linggan**
- Body: 你路过排练室，听见音箱里又传来熟悉的电流声。当初出钱换的那根连接线仍贴着标记，如今被压在一摞谱子下面。社团群正讨论要不要再买一根，有人认出你的字，问这回能不能帮着试试。门外的钟声提醒你，原定的自习已经开始了。
- A label 买转接头再试音；result: 你买来转接头，翻出旧线一起试音。杂音总算停了，自己计划练的段落却没有时间再过。
- B label 说明旧线的位置；result: 你发出旧线的照片和位置，没有留下试音。自习没再耽误，排练室里还得慢慢排查杂音。

**`callback_paid_files` — title 旧文件带来新消息 / scene phone / A attribute yueli**
- Body: 你翻找课程资料，收到一条熟悉的整理文件邀约。上次月底接下的活，文件名里还留着你逐项改过的日期。这回对方想让你教新同学统一格式，先问能不能做份示例。报酬和时间还没谈好，你周末原本留出的补觉安排已经开始松动。
- A label 打印示例谈清工时；result: 你印好示例，逐项谈清需要交付的内容。安排终于有了边界，准备材料仍花掉半个午休。
- B label 留好模板婉拒邀约；result: 你把旧模板发过去，说明这周不再接单。补觉的时间留住了，这次后续合作也先停在这里。

**`callback_home_photo` — title 家里还记得那棵树 / scene phone / A attribute linggan**
- Body: 你点开家庭群，看到早先拍回家的校园花树又被转了一遍。照片下面多了一句：现在长成什么样了？当时家里问品种，你也没查明白，如今树旁倒真的挂了介绍牌。天色还亮，绕过去拍一张不难，只是今晚出门前的空档已经不多了。
- A label 印张新照寄回去；result: 你拍清介绍牌，把新照片印好寄回去。群里终于认准树名，你却没赶上原定的晚饭时间。
- B label 约好下回再拍；result: 你回复这周有点赶，把新照片留到下次。今晚按时出门，群里的那张旧照片还会继续用一阵。

Mark the B refusal choices `sayNo:true` where they explicitly decline a task (upper_bunk, band_cable, paid_files); do not turn every deferred conversation into a refusal. Rework draft wording with humanizer-zh until STYLE bounds and all trade-offs hold. Add a short callback-authoring paragraph to `content/STYLE.md`: static maturity is paired with a bounded set-up; fact lines are authored, not player input; do not write facts the outcome did not establish.

**Verify:** content gate → registry contains eight additional daily events, all eight linked set-ups exist, and `validateContent()` is empty. Do not proceed until the tests in step 2 cover the new data.

### Step 2: Prove Part A works without AI

Extend `content.test.ts` with recursive walkers over event/choice conditions, outcome effects, nested `when`/`chance` branches and `else`. Collect every `mark_*` read and every true-setting `mark_*` effect; assert set equality in both directions and exactly eight distinct marks. Assert each mark maps to one callback, each callback is daily/once/weight 3, and each producer's upper semester bound plus `handwrittenDelay` is no greater than callback minimum. Do not whitelist engine-produced orphan mark flags.

Create `game/__tests__/callbacks.test.ts` following `events.test.ts`'s `newRun`/`reduce` fixtures. For every set-up, resolve the actual registered event/choice at its last allowed semester and at one semester too late. Assert the flag is set only on the intended outcome and within the window, existing rewards still apply, and the callback condition is false before maturity and true at maturity. Include CET failure/retry, both paid-file branches, and reroll restoring a failed outcome. Test the callback through the landed pool-first picker with a controlled daily draw; resolve it and show it is ineligible thereafter. AI must be off throughout these Part A tests.

In `sim.test.ts`, accumulate handwritten callback resolutions from `state.log` (a callback title at its resolution is a reliable count here; derive the title set from the callback registry, not duplicated prose). Do **not** count `seen` entries: Part B adds synthetic seen entries for AI consumption. Add a table column `callbacksPerRun` for all three policies and assert the random mean lies between the BALANCE targets 0.5 and 2 inclusive. Keep all six existing assertions and deterministic seeds untouched. No simulation result is claimed by this plan; report the observed mean, not an estimate.

**Bots unchanged:** random uniformly selects available callback choices; grinder applies its existing probability/progress/knowledge ranking (therefore favors the knowledge option in class/CET callbacks); slacker favors free stress relief. Flags/marks have no hidden bot value, lookahead, or policy bias. New options must remain legal for all three bots, including negative-money states (B is always free).

**Verify:** callback gate + fast web suite + simulation → all pass, existing balance thresholds unchanged, random mean 0.5–2 reported. Commit Part A alone. If the callback mean misses target, STOP and report; do not secretly change weight 3, bots, pool weights, or existing balance assertions.

### Step 3: Record authored facts and load old saves safely (Part B)

Choose the smaller **parallel-table** design; do not change `Outcome`. In `callback.ts` export `CALLBACK_MARKS: readonly { id:string; callbackId:string; line:string }[]`, in table order above. Exact draft fact lines, with no interpolation/free text:
- `mark_window`: 玩家入学时挑了靠窗的床，也接下了关窗的任务。
- `mark_door`: 玩家入学时挑了靠门的床，顺手关门成了日常。
- `mark_upper_bunk`: 玩家入学时爬上剩下的铺，把课本摆在床头并保住了自己的桌角。
- `mark_class_help`: 玩家曾向老秦承认没有听懂，并在课后留下请教。
- `mark_cet_notes`: 玩家认真完成四级考试，查分时确认成绩合格。
- `mark_band_cable`: 玩家曾为社团排练买了一根连接线，消除了当时的电流声。
- `mark_paid_files`: 玩家曾在月底接下整理资料的工作，交付文件并收到报酬。
- `mark_home_photo`: 玩家曾拍下校园里开花的树，把照片发回家庭群。

Add only one required `RunState` field: `marks: { id:string; sem:number; line:string }[]`. Initialize `marks:[]` in `newRun`. In `resolveChoice`, track table flags that were false before effects and true afterward; append a mark with current `sem` and its **table-authored** line if the id is not already recorded. Do not infer marks from logs, use `fill`, or record unselected/failing branches unless their actual flag was set. Never replace the first acquisition semester. Normal full-state reroll snapshots must remove undone marks automatically.

In `readRun`, after existing validation and before return, default missing `marks` to `[]`; do not bump `STORAGE_VERSION` or discard a valid old save. Apply this same default to any retained `event.rerollBase` RunState snapshots recursively, so resuming a pre-feature pending reroll cannot reintroduce an undefined field. Preserve existing migration/default work from plans 008/014. Optional AI metadata in step 4 defaults to absent; no synthetic consumption or reconstructed historical marks.

Extend the persistence test file using in-memory localStorage: old save with no marks, old outcome save with an old reroll snapshot, marked save round-trip, and existing malformed/version handling. Engine tests assert marks survive clone/reduce/save and a reroll does not duplicate or retain an undone mark. Content tests assert fact-table ids match flag ids exactly and their text lengths obey step 4's shared bound.

**Verify:** callback gate + persistence gate + fast web suite → all pass; valid version-1 saves lacking marks resume with `marks:[]`, including after reroll.

### Step 4: Attach one unused fact to a semester request and prompt

Add exported `CALLBACK_LINE_MAX = 80` in server `shared.ts`, alongside the input-limit conventions landed in plan 003. Extend shared `Brief` with `callback?: { line:string }`; server `briefShape` gets `callback: z.object({ line:z.string().min(1).max(CALLBACK_LINE_MAX) }).optional()`. Reject overlong client input; do not clip it. Keep the existing whole-brief bound, id/array limits, response shape and provider behavior.

In `summary.ts` add pure `callbackMark(state): RunState["marks"][number] | undefined`: choose the oldest recorded mark at least `BALANCE.callbacks.aiDelay` semesters old, whose table callback id is absent from `seen`, and which is not already attached to an unused cached AI scene in any semester. Break equal-semester ties by insertion order; consume no RNG. Only known table ids qualify, and derive the outgoing line from the authored table, not arbitrary stored `line` contents. Extend `brief(state, callback?: Brief["callback"])` to include that optional callback **before** its existing recent-context trimming. Existing chat/bio callers pass none and remain unchanged; never ship mark ids, flags, or extra history on the wire.

At the director's semIntro request boundary, select the mark and capture its id in the promise closure; pass `brief(run, mark ? { line: authoredLine } : undefined)`. Add optional `callbackMarkId?:string` to the `aiContent` action and AI slot type, forwarding it only alongside a successful converted scene. `aiContent` stores that local id with the scene, not with ping. Missing id means an ordinary AI scene, including old saves. A successful response or a cached scene does **not** consume the mark. Stale responses must not attach a scene if its callback has already been consumed; keep the valid ping. Preserve the director's run-id guard and no-retry behavior.

Add exactly one instruction immediately after the third SEMESTER_SYSTEM line quoted above, before “只输出一个 JSON 对象”:
> 若档案含 callback，scene 必须接着 callback.line 中已经发生的事写出后续，不要改写这件事或另起无关情境；ping 仍按原规则写。

Do not rewrite any other prompt sentence. The fact remains in the existing user JSON message (`messages[1]`), not system interpolation. In `ai.test.ts`, use its existing `setup()` fake LLM/captured requests: an 81-character line rejects before any LLM call; an 80-character line is accepted; a valid callback request produces a user message containing the exact line and a system message containing the added instruction; an absent callback preserves existing behavior. These tests verify the request/prompt contract, not an unprovable guarantee that a model follows instructions.

**Verify:** server suite + callback gate → all pass, including max/max+1 boundaries and whole-brief length; no callback is added to ordinary chat/bio inputs.

### Step 5: Consume the thread only when its AI scene is actually used

Use `seen` as the single consumed ledger; do not add consumed booleans or clear source flags. In plan 002's **daily-only substitution** branch of `pickEvent`, before selecting a marked AI scene, resolve its table entry and verify the mark still exists, is old enough, and its handwritten callback is unseen. An unknown/stale/already-consumed attachment makes that AI scene unavailable; use the normally drawn handwritten daily event instead, without extra RNG draws. Do not let this suppress its independent ping.

When a marked AI scene becomes the active event and `usedScene` becomes true, insert its corresponding callback id into `seen` once. The existing engine considers activation “used”; do not move this to HTTP response time or wait for an outcome. A handwritten callback's normal resolution also adds its own id, thereby consuming the AI opportunity. A cached AI scene invalidated by handwritten consumption can never appear later; recheck at activation even if the director/reducer checked earlier. Ordinary unmarked AI scenes retain plan 002 behavior.

Add director tests with mocked RPC/store subscriptions (use `vi` from `vite-plus/test`, no network): capture the selected request fact; resolve success/failure promises; assert callback id forwarding, no consumption on receipt/failure, run replacement ignored, and handwritten consumption before a late response drops only the stale scene. Engine tests cover receipt without consumption; AI off; no configuration/failed content fallback; ping without scene; successful activation consuming once; handwritten-first with cached/late AI; two queued semester scenes referring to one mark; re-enable AI after handwritten consumption; and old AI slots without metadata. Compare all RNG streams for paired AI-present/absent picks as in plan 002; source acquisition/brief selection/receipt add no randomness.

Extend existing simulation reporting only if needed for the landed structure; AI-off handwritten counts must still come from actual resolutions. Keep `game/bot.ts` unchanged. Format only touched files, then run the final gates once.

**Verify:** director gate + callback gate + persistence gate + fast web suite + server suite + simulation + lint/type-check + format check + build → all pass within the baseline exceptions above; report all three callback means and the unchanged existing simulation results.

## Test plan

- Content registry: eight unique source flags, recursive producer/consumer equality, exact table linkage, safe fact lengths, bounded set-up timing, default daily pool count plus eight, empty validator errors, STYLE length/budget rules for every draft.
- Engine/summary: actual source outcomes, too-late acquisition excluded, maturity, no duplicate marks, reroll restoration, pure oldest eligible selection, at most one fact, reserved/consumed marks excluded, authored wire facts, trimming within the shared brief cap.
- Persistence: ordinary and nested pre-feature runs default marks; feature runs round-trip without losing consumed `seen` entries or AI metadata.
- AI route/director/selection: accepted and rejected callback length, exact prompt payload, no consumption before activation, stale response and cached-scene races, fallback/off paths, ping independence, unchanged plan-002 random-stream contract.
- Simulations: retain 12,000 runs and all existing thresholds, log callback means for each unchanged policy, random mean 0.5–2 inclusive. No live provider is needed for tests; do not invent model-output compliance evidence.

## Done criteria

- [ ] Part A is an independent commit: eight original choices seed eight registered, mature, once-only daily callbacks without an engine feature dependency.
- [ ] All Chinese drafts have passed humanizer-zh and content validation; no new UI/art or secondary labels exist.
- [ ] Pre-feature version-1 runs and pending rerolls load; all newly required RunState fields have read-time defaults.
- [ ] Exactly one authored unused old mark can enter a semester brief; the shared line bound is enforced on server input.
- [ ] AI selection consumes its handwritten counterpart once; unused/failed/off AI never does; handwritten-first prevents stale AI duplication.
- [ ] All verification commands in step 5 pass, no baseline simulation assertion weakened, random callback mean 0.5–2 and all three means reported.
- [ ] Only in-scope implementation paths changed; executor updates its `plans/README.md` status row unless reviewer-owned.

## STOP conditions

Stop and report, without expanding scope, if:
- Plan 002 has not landed: current per-event weighting and unconditional AI priority would produce different callback behavior. Do not implement against it. Also require the landed plan-003 contract limits before Part B.
- Fewer than eight suitable existing choices remain without rewriting their prose. Report the available set; the authorized fallback is to ship only those that fit **if at least five remain**, adjusting linkage/count tests accordingly and explicitly reporting the reduced count. Fewer than five means no shipment. Do not invent replacement set-up prose.
- Source semantics/branch delivery changed, a callback can appear less than two semesters after its source, or dependency changes contradict the named integration points.
- A valid old save cannot be made safe by additive field defaults, or a fix requires out-of-scope schema/UI/bot/pacing work.
- Random callback mean is outside 0.5–2, or an existing simulation target fails. Report measured results; do not pad callbacks, alter settled weight 3, or relax assertions.
- A verification fails twice after a reasonable scoped fix, or unrelated code drift prevents applying these steps.

## Maintenance notes

Keep set-up caps, handwritten delay, AI age, costs/rewards and balance targets in BALANCE; retain only the wire text limit in shared.ts. New marks need a real producer, one counterpart, an authored fact and timing tests. Because `seen` also records AI-consumed counterparts, future analytics must distinguish scene resolutions from synthetic consumption, as this plan's simulation does. Review replay/save changes for nested reroll defaults and stale AI attachments; do not infer past marks from old logs.
