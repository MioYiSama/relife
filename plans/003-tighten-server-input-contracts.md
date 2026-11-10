# Plan 003: Bound server inputs to the authored client contract

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm its expected result before moving on. On a STOP condition, stop and report; do not improvise. When done, update this plan's status in `plans/README.md`, unless the dispatcher maintains the index.
>
> **Drift check (run first)**: `git diff --stat 20339ff..HEAD -- packages/server/src/shared.ts packages/server/src/lib/ai-input.ts packages/server/src/lib/llm.ts packages/server/src/routes/ai.ts packages/server/src/routes/stats.ts packages/server/src/routes/desk.ts packages/server/src/__tests__/routes.test.ts packages/server/src/__tests__/ai.test.ts packages/server/src/__tests__/llm.test.ts packages/web/src/content/desk.ts packages/web/src/game/summary.ts packages/web/src/game/__tests__/content.test.ts packages/web/src/game/__tests__/endings.test.ts packages/web/src/ui/stage/Resolve.tsx packages/web/src/ui/ending/DailyBar.tsx packages/web/src/routes/archive.tsx docs/RE_LIFE_PLAN_01.md`
> Compare changed files with Current state before proceeding; a substantive mismatch is a STOP condition. Also compare the read-only content registries named below: their counts and maxima determine the limits.

## Status

- **Priority**: P1
- **Effort**: M
- **Risk**: LOW
- **Depends on**: none
- **Category**: security
- **Planned at**: commit `20339ff`, 2026-11-10

## Why this matters

Public routes currently accept identifiers and text that the game cannot produce. Arbitrary ending IDs pollute the bounded statistics query, `_total` submissions increment the total twice, and oversized biography fields allow arbitrary long completion requests on the project's model account. Template-specific desk validation prevents new broken notes; a defensive renderer hides already-stored invalid notes. These are bounded-input protections, not authentication, prompt-injection prevention, or a quota redesign.

## Current state

- `packages/server/src/shared.ts:35-73` defines `Brief`, `BioInput`, the blanket desk bounds and an ending-ID regex. It is a pure runtime-constant/type module shared through `@relife/server/shared`; keep it free of zod and server route imports.
- `packages/server/src/routes/ai.ts:11-46` has these input definitions:

  ```ts
  const briefShape = {
    name: z.string().min(1),
    major: z.string().min(1),
    sem: z.int().min(0).max(8),
    talents: z.array(z.string()),
  // ... numeric fields ...
    track: z.string().nullable(),
    clubs: z.array(z.string()),
    npcs: z.array(z.object({ id: npcId, name: z.string(), affinity: z.number() })),
    recent: z.array(z.string().max(40)).max(8),
    regrets: z.array(z.string()),
  };
  ```

  `briefSchema` checks serialized length <=2000; `bioSchema` applies that check only to the brief portion. `ending.name/subtitle`, title strings, NPC lines and log strings have no maximum. Note that `log` already has `.max(30)` on its entry count, and `recent` already bounds both entries and count.
- `packages/server/src/routes/ai.ts:92-93,155-165` already has `clip(max)` (`trim().slice(0,max)`) for semester output, but chat uses `reply: z.string().min(1).max(80)`. Preserve verdict validation and last-turn requirements.
- `packages/server/src/routes/ai.ts:214-220` interpolates `input.brief.name` and serialized `input.brief` into `CHAT_SYSTEM` via `PLAYER` / `BRIEF`. Semester sends serialized brief in a user message (lines 193-196); bio sends serialized dossier in a user message (lines 271-274). Do not change prompts or message roles.
- `packages/server/src/lib/llm.ts:14-19` tests `.trim()` for configuration presence but returns the original strings.
- `packages/server/src/routes/stats.ts:7-11,20,43-45` validates `endingId` with the regex, reads at most 200 rows per scope, and increments `[input.endingId, "_total"]`. The regex accepts `_total`, `__proto__`, `constructor`, and arbitrary unknown IDs.
- `packages/server/src/routes/desk.ts:36-45` accepts:

  ```ts
  templateId: z
    .int()
    .min(0)
    .max(DESK_TEMPLATE_COUNT - 1),
  words: z.array(z.int().min(0).max(DESK_WORD_MAX)).min(1).max(2),
  majorId: z.string().min(1).max(40),
  endingId: z.string().regex(ENDING_ID_RE),
  ```

- `packages/web/src/content/desk.ts:3-90` has 12 templates and N/V/T word counts 30/30/8. Ordered template slots are `NN, VV, NN, V, V, TV, NN, V, V, N, NN, N`. `DESK_BUILTIN` contains 30 notes (starts at line 93).
- `packages/web/src/ui/stage/Resolve.tsx:18-24` assumes every slot lookup exists:

  ```ts
  function deskText(message: DeskMessage): string {
    let word = 0;
    return DESK_TEMPLATES[message.templateId]!.replace(
      /\{([NVT])\}/g,
      (_, kind: "N" | "V" | "T") => DESK_WORDS[kind][message.words[word++]!]!,
    );
  }
  ```

  `DeskNote` uses it at line 97; Resolve renders the note at line 223. `packages/web/src/routes/archive.tsx:33-39` duplicates the formatter with empty-string fallbacks, and renders stored notes at lines 258-278. Replace both copies with one pure formatter in the existing content module.
- `packages/web/src/ui/ending/DailyBar.tsx:9-11` filters server statistics using `id in ENDINGS`. Its subsequent index lookups depend on that filter. The other `ENDINGS[...]` uses found in `game/{endings,events,summary}.ts`, ending Dossier/Poster and `routes/index.tsx` use local game/meta values, not server-supplied ending IDs; do not broaden this into save validation.
- `packages/web/src/game/summary.ts:94-132` builds briefs, discards oldest recent entries until <=2000 serialized characters, and builds the dossier:

  ```ts
  const ending = ENDINGS[dossier.endingId];
  return {
    ...brief(state),
    ending: { name: ending.name, subtitle: ending.subtitle },
    titles: dossier.titles.map((id) => TITLES[id].name),
    npcLines: dossier.npcLines.map(({ npc, tier }) => fill(NPCS[npc].endLines[tier], state)),
    log: state.log.slice(-BALANCE.outcomes.summary.log).map((entry) => fill(entry.text, state)),
  };
  ```

- Measured at this commit by loading the authored registries with jiti, filesystem cache disabled: 53 endings (name max 11, subtitle max 11); 12 majors (name max 5); 32 titles (name max 6); 36 talents (name max 5); 10 clubs (name max 5); 16 regrets (text max 9); 10 NPCs (name max 3, end-line max 28). Lengths here are JS UTF-16 `.length`, matching zod `.max()` and `.slice()`.
- `packages/web/src/game/engine.ts:190-195` allows six Unicode code points in a player name: up to 12 UTF-16 units for six astral characters, not merely six units. `game/balance.ts:43-50,119-128` allows three chosen talents plus up to three inherited talents (`game/legacy.ts:32-37`); titles max 3, regrets count 2. Clubs are unique (`game/effects.ts:102-105`), so at most the ten authored clubs; met NPCs max 10.
- `packages/web/src/game/events.ts:325-330` logs `active.def.title`, not full narrative paragraphs or a date-prefixed string. Measured authored `EVENTS` title maximum is 10; AI scene title is clipped to 14 (`routes/ai.ts:119`). Thus the real log-line bound is 14 today. Recent entries are already clipped to 40.
- Three read-only finished bot runs, seeds `contracts-random`, `contracts-grinder`, `contracts-slacker` under their matching policies, produced brief sizes 473/541/492, 30 log entries each, max log length 10. This is sampled evidence, not a proof of every run.
- Existing test patterns: `packages/server/src/__tests__/routes.test.ts:10-13,41-76` uses `createRouterClient`, memory DB and `BAD_REQUEST` assertions; its happy-path note wrongly uses `[0,63]`. `ai.test.ts:65-90,199-237` injects a fake LLM and consumes bio's event iterator. `llm.test.ts:64-70` tests missing configuration. Web tests import from `vite-plus/test`; `game/__tests__/endings.test.ts:299-320` already tests summaries and oversized synthetic logs, while `content.test.ts:44-57` tests registry invariants.
- `docs/RE_LIFE_PLAN_01.md:792,860-873` documents the obsolete regex/desk constants and route input shapes. Update only those contract descriptions, not the original product design or unrelated known drift.
- Use vite-plus tooling. No player-facing copy or visual redesign is required. If Chinese prose is edited, use `humanizer-zh`; follow `content/STYLE.md` for event copy (none should change). Keep existing UI components/styles; add no labels, art, dependencies or RNG calls.

## Commands you will need

Run from the repository root. No install is needed.

| Purpose | Command | Expected on success |
|---|---|---|
| Server tests | `pnpm server:test` | all pass; baseline 4 files / 37 tests |
| Fast web tests | `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` | all pass; baseline 9 files / 322 tests |
| Content tests | `pnpm --filter @relife/web exec vp test run src/game/__tests__/content.test.ts` | all pass |
| Summary tests | `pnpm --filter @relife/web exec vp test run src/game/__tests__/endings.test.ts` | all pass |
| Lint/types | `pnpm exec vp lint` | exit 0, no errors; baseline 59 warnings, add none |
| Format touched files | `pnpm exec vp fmt <explicit touched paths>` | exit 0 |
| Format check | `pnpm exec vp fmt --check` | no reported file except baseline `docs/RE_LIFE_PLAN_01.md`; if 001 landed, no failures |

Do not run `pnpm web:test`: it includes the ~215-second balance simulation, unrelated to this contract change.

## Scope

**In scope** (only these implementation files, plus this plan's index status):
- `packages/server/src/shared.ts`
- `packages/server/src/lib/ai-input.ts` (create: pure zod schemas, no route/DB/LLM imports)
- `packages/server/src/lib/llm.ts`
- `packages/server/src/routes/{ai,stats,desk}.ts`
- `packages/server/src/__tests__/{routes,ai,llm}.test.ts`
- `packages/web/src/content/desk.ts` (formatter only; authored data unchanged)
- `packages/web/src/game/summary.ts`
- `packages/web/src/game/__tests__/{content,endings}.test.ts`
- `packages/web/src/ui/stage/Resolve.tsx`
- `packages/web/src/ui/ending/DailyBar.tsx`
- `packages/web/src/routes/archive.tsx` (reuse formatter and omit invalid notes only)
- `docs/RE_LIFE_PLAN_01.md` (A5 contract descriptions only)

**Out of scope**: quota/rate limits (`lib/limit.ts`, plan 013), auth, logging, DB schema/data cleanup, prompts, response shapes, content copy, saves, `EndingId`/`MajorId` type definitions, balance tuning, stats retries (006), title-route splitting (016), general UI work and package manifests.

## Git workflow

- Branch: `advisor/003-tighten-server-input-contracts`.
- Commit per step or logical unit; use short lowercase messages, e.g. `tighten server inputs`.
- Do not push or open a PR without operator instructions.

## Steps

### Step 1: Establish finite IDs and template-specific desk inputs

1. Add `ENDING_IDS` and `MAJOR_IDS` as const tuples in `shared.ts`, preserving exactly the key order below. Keep web `EndingId` / `MajorId` types unchanged.

   ```ts
   // ENDING_IDS, in order (53):
   ["loop_awake", "lottery", "dropout_founder", "dropout_fail", "expelled", "delayed",
    "paper_star", "canteen_partner", "band_debut", "esports_pro", "influencer", "novelist",
    "standup", "indie_dev", "cat_guardian", "soldier", "teach_west", "follow_love", "inherit",
    "milk_tea", "counselor", "phd_direct", "baoyan_top", "baoyan_home", "baoyan_edge",
    "kaoyan_top", "kaoyan_ok", "kaoyan_adjust", "kaoyan_again", "med_plus_one", "bio_to_code",
    "offer_bigtech", "freelance", "soe", "offer_good", "civil_run", "offer_small", "unemployed",
    "gongwu_xuandiao", "gongwu_ok", "shiye", "gongwu_again", "abroad_top", "abroad_ok",
    "abroad_water", "abroad_scam", "gap_year", "startup_funded", "startup_alive", "startup_debt",
    "lying_flat", "late_bloomer", "ordinary"]
   // MAJOR_IDS, in order (12):
   ["cs", "med", "chinese", "finance", "civil", "design", "law", "math", "journalism", "bio", "edu", "philosophy"]
   ```

2. Replace `DESK_WORD_MAX` / `DESK_TEMPLATE_COUNT` with `DESK_WORD_COUNTS = { N: 30, V: 30, T: 8 } as const` and `DESK_TEMPLATE_SLOTS = [["N","N"],["V","V"],["N","N"],["V"],["V"],["T","V"],["N","N"],["V"],["V"],["N"],["N","N"],["N"]] as const`. Derive template bounds from `.length`; do not retain aliases. Remove `ENDING_ID_RE` after both callers migrate.
3. `stats.submit.endingId` and `desk.post.endingId` become `z.enum(ENDING_IDS)`; `desk.post.majorId` becomes `z.enum(MAJOR_IDS)`. Preserve responses, insertion idempotency, totals and query behavior.
4. Validate desk template integer/range, nonnegative integer words (array cap 2), then object refinement: slots exist, `words.length === slots.length`, each index `< DESK_WORD_COUNTS[kind]` in slot order. Avoid non-null assertions on unchecked input.
5. In `routes.test.ts`, replace both `[0,63]` fixture/expectation occurrences with `[0,29]`. Add rejection cases listed in Test plan. Add registry equality tests to existing `content.test.ts` (including exact order) so the shared tuples and desk shape cannot drift silently.

**Verify**: `pnpm server:test` and the Content tests command above → all pass, including new ID/template regressions.

### Step 2: Reject malformed stored notes at render boundaries

1. Export `deskText(message: DeskMessage): string | null` from existing `content/desk.ts`. Check integer template range, exact slot count, and each integer/nonnegative index against both shared slot limits and the actual word array before replacement. Invalid notes return `null`, never partial strings or `"undefined"`.
2. Delete Resolve's private formatter and import the shared formatter. Compute note text before rendering `DeskNote`; render only if it is non-null. Pass validated text as a required prop, keeping hooks unconditional. Invalid notes must not mount `DeskNote` or call `seeDesk`.
3. Delete archive's duplicate formatter. Derive valid note/text pairs for display; use that list for count, empty state and rows. Keep stored data untouched and existing likes behavior unchanged.
4. Change DailyBar to `Object.hasOwn(ENDINGS, id)`. Search `in ENDINGS` and `ENDINGS[` again; guard any newly found server-fed lookup the same way, but do not change local engine/meta paths.
5. Add formatter regressions in existing `content.test.ts`; import the pure formatter, not the React Resolve module. Add a pure DailyBar regression using `react-dom/server`'s `renderToStaticMarkup`: counts with own `_total`, `ordinary`, `__proto__`, `constructor` and `unknown` keys must render only the valid ending. Use `Object.fromEntries` for `__proto__`, not a special object-literal initializer.

**Verify**: `pnpm --filter @relife/web exec vp test run src/game/__tests__/content.test.ts` → all pass, invalid stored notes return null and prototype statistics do not render/crash.

### Step 3: Bound every brief/dossier field and normalize client output

1. Define named `BRIEF_LIMITS` and `BIO_LIMITS` const objects in `shared.ts`. Use precisely this table (string maxima are UTF-16 units; array maxima are counts):

   | Constant | Values | Basis |
   |---|---|---|
   | `BRIEF_LIMITS` string fields | `name:16, major:12, talent:12, track:12, club:12, npcName:8, recent:40, regret:24` | measured maxima 12/5/5/3/5/3/40/9 respectively; track includes `再看看` |
   | `BRIEF_LIMITS` array counts | `talents:8, clubs:10, npcs:10, recentCount:8, regrets:4` | current reachable/content maxima 6/10/10/8/2 |
   | `BRIEF_LIMITS.chars` | `2000` | existing serialized brief contract |
   | `BIO_LIMITS` string fields | `endingName:24, endingSubtitle:32, title:16, npcLine:64, logLine:48` | measured authored maxima 11/11/6/28/10; generated log title max 14 |
   | `BIO_LIMITS` array counts | `titles:4, npcLines:10, log:30` | current maxima 3/10/30 |

2. Move `briefShape`, `briefSchema`, `bioSchema` unchanged in meaning except these bounds into new `lib/ai-input.ts`; export the two schemas. Define its finite NPC enum there. Every free-text string gets `.max(...)`, every array gets `.max(...)`, including nested NPC names and nullable track. The NPC `id` enum is already finite; do not replace it with free text. Keep existing minimums, numeric validation, and both brief-only JSON length refinements. Import schemas into `routes/ai.ts`; keep its output-schema NPC enum and `clip` local. Do not put zod in `shared.ts` or add a second web schema.
3. Update `summary.ts` to use the same constants. Bound brief strings/arrays inside `brief`, not only inside `bioInput`, since semester/chat use brief too. Slice named arrays to their maxima, retain newest recent/log entries, and clip filled strings after placeholder expansion. Preserve `null` track and NPC IDs; do not mutate state/dossier or consume RNG. Retain the recent-dropping serialized-size loop using `BRIEF_LIMITS.chars`; retain balance values as gameplay summary selection limits, applying shared caps as wire limits.
4. In `bioInput`, clip ending name/subtitle, title strings, filled NPC lines and filled log lines and cap every added array. Keep values below the limits byte-for-byte unchanged. Do not truncate the final JSON string or silently remove required fields.
5. Add exhaustive server oversize cases and web actual-schema parsing tests described below. Web tests can import `briefSchema` / `bioSchema` via `../../../../server/src/lib/ai-input.ts` from `game/__tests__/endings.test.ts`; this is a test-only relative import, not a new public export or production dependency on routes.

**Verify**: `pnpm server:test` and the Summary tests command above → all pass; real finished bot payloads parse without clipping any legitimate content beyond existing selection limits.

### Step 4: Normalize model output/configuration and document the contract

1. Change chat reply to `clip(80).pipe(z.string().min(1))`, reusing the semester helper. Whitespace-only replies still fail. Leave verdict bounds and missing-last-verdict failure intact.
2. In `llmConfig`, trim each optional env value once when reading it, then check nonempty values and return those normalized strings. Missing/empty/whitespace-only values still yield null. Never log env values.
3. Add chat/config tests below. Update only A5 in `docs/RE_LIFE_PLAN_01.md`: replace obsolete constants/regex, describe enums, slot-specific index bounds, shared text/count limits and client clipping, chat clipping, and trimmed configuration. Reference the shared constants instead of copying every numeric limit into prose. Use `humanizer-zh` if changing Chinese text; do not rewrite prompts.
4. Format only touched files, then run the final checks. Do not run the full simulation or live provider requests.

**Verify**: `pnpm server:test`, the Fast web tests command, and `pnpm exec vp lint` → all pass, no new lint warnings. Format check has only the documented pre-existing exception (or none if 001 fixed it).

## Test plan

- `routes.test.ts`: table-driven stats rejection of `_total`, `__proto__`, `constructor`, and `unknown_ending`; assert `BAD_REQUEST` and no `runs` / `ending_stats` writes. Retain duplicate/daily tests with `ordinary`. Enum types will reject deliberately invalid test values at compile time: use a localized `as never` at that RPC argument only; never weaken production types or cast the entire client.
- Desk rejection: template 0 with one word; template 3 with two; template 5 (`T,V`) with `[8,0]` (8 valid for N, invalid for T); N/V index 30; negative/fractional/template overflow; unknown major/ending and prototype identifiers. Assert no insert. Accept `[0,29]` for NN and `[7,29]` for TV, plus index zero for every template's slots. Keep post/sample/like/idempotency coverage.
- `ai.test.ts`: test every free-text field at max+1 separately, every array at max+1 separately, and nested NPC name, nullable track, ending name/subtitle, title/NPC/log entries. Keep the base brief small enough that each oversize failure targets its field, not just the 2000-character aggregate. Test bio's stripped brief limit remains enforced and a valid boundary dossier streams. Assert `BAD_REQUEST`, no fake LLM calls and no usage writes. Consume/await the event iterator as needed for oRPC validation. Also exercise oversize brief on semester/chat, not just bio.
- Chat: 81+ non-whitespace characters with surrounding spaces succeeds with exact `trim().slice(0,80)`; whitespace-only fails; last-turn verdict semantics unchanged. Model after existing semester-clipping/chat cases.
- `llm.test.ts`: padded URL/key/model return trimmed objects; each missing, empty and whitespace-only variable yields null. Keep request transport tests; use fake values only.
- `content.test.ts`: `Object.keys(ENDINGS)` equals `ENDING_IDS`, `Object.keys(MAJORS)` equals `MAJOR_IDS` (also confirms cardinality/order); derive slot kinds from every template regex and compare to `DESK_TEMPLATE_SLOTS`; compare word lengths to `DESK_WORD_COUNTS`. All 30 built-ins render non-null. Test `deskText` unknown/negative/fractional template, wrong word count, negative/fractional/nonfinite/overflow indices and TV-specific overflow; valid boundary text contains neither `undefined` nor placeholders. Add the DailyBar static-render regression.
- `endings.test.ts`: extend existing synthetic long-log test to compare output against shared caps and parse via actual server schemas. Exercise every authored ending name/subtitle and all title/NPC line tiers, longest strings, six astral-character name, all ten NPCs/clubs, six talents including legacy, and oversized synthetic collections. Assert serialization/state purity, non-null track handling, and cap+1 clipping; no duplicate test-side schema.
- Add a small bot matrix to `endings.test.ts` using `playUntil(newRun(seed, meta, { daily:false, aiEnabled:false }), policy, "ending")` for the three `contracts-*` seeds/policies above. Check raw selected facts against chosen limits before normalization (so clipping cannot hide a legitimate-limit mismatch), then `bioSchema.parse(bioInput(finished))`. Include a max-three-inherited-talents meta fixture. This is a handful of runs, not the 12,000-run simulation.

## Done criteria

- [ ] Server tests, fast web lane and `pnpm exec vp lint` exit 0; no added warnings.
- [ ] Every specified enum, desk, oversize, chat/config and web drift/parsing regression exists and passes.
- [ ] Searching runtime source for `DESK_WORD_MAX`, `DESK_TEMPLATE_COUNT`, `ENDING_ID_RE`, and `in ENDINGS` returns no obsolete references.
- [ ] Shared module remains constants/types only; `lib/ai-input.ts` is the only brief/dossier schema definition.
- [ ] Existing malformed notes are omitted in Resolve/archive; stored data, valid content and public responses stay unchanged.
- [ ] Only Scope files changed, documentation matches the new contracts, and the index status is updated unless dispatcher-owned.

## STOP conditions

Stop and report instead of widening limits or changing content if:
- Live code substantively differs from Current state after the initial drift comparison.
- Content has more/fewer than 53 endings, 12 majors, 12 desk templates, N/V/T words 30/30/8 (or the listed template slot order differs). Re-measure and have the plan revised, do not silently update expectations.
- A legitimate `bioInput` from a finished bot run has selected raw strings/counts exceeding a chosen limit; clipping must not mask that mismatch.
- Legitimate brief fixed fields alone exceed 2000 serialized units after recent context is removed.
- Validation requires a schema change, auth/rate-limit redesign, prompt edits, new dependency or another out-of-scope file.
- A verification command fails twice after a reasonable local fix attempt; report exact command/output without suppressing checks.

## Maintenance notes

- New endings/majors or desk words/templates must update shared constants and pass the web drift tests in the same change. Web ID types remain authored separately by decision.
- New summary content or name rules must recheck UTF-16 maxima and real finished runs before adjusting limits. Shared caps are network contracts, not balance tuning.
- Existing polluted statistics rows are not repaired here; 200-row reads and DB policy are unchanged. No claim that bounded text makes prompts injection-proof or authenticates runs.
- Plans 006/013 own stats retry and quota/DB policy; 016 owns the title-route split. Do not implement those while touching nearby code.
