# Plan 006: Retry ending-stat submissions after offline play

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving on. If a STOP condition occurs, stop and report; do not improvise. When done, update only this plan's status row in `plans/README.md`, unless the dispatcher says they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 20339ff..HEAD -- packages/web/src/store/meta.ts packages/web/src/lib/stats-queue.ts packages/web/src/lib/stats.ts packages/web/src/lib/__tests__/stats-queue.test.ts packages/web/src/lib/__tests__/stats.test.ts packages/web/src/store/__tests__/meta-stats.test.ts packages/web/src/ui/ending/Ending.tsx packages/web/src/routes/__root.tsx packages/server/src/routes/stats.ts packages/server/src/__tests__/routes.test.ts packages/web/src/store/persist.ts`
> Compare changed files against the Current state excerpts before proceeding. A mismatch requires stopping and reconciling this plan, not overwriting another change. Server and persistence paths in this check are read-only contract guards, not permission to modify them.

## Status

- **Priority**: P1
- **Effort**: S
- **Risk**: LOW
- **Depends on**: none
- **Category**: bug
- **Planned at**: commit `20339ff`, 2026-11-10

## Why this matters

Finishing a run updates local achievements before submitting global statistics. A transient network failure currently leaves the run permanently absent from global totals, and can consume the player's first daily result without counting it. Persist the pending submission together with the local result, then retry on the ending screen and app startup without blocking offline play.

## Current state

- `packages/web/src/ui/ending/Ending.tsx:19-47` caches submissions, including rejected promises, for the browser session. Already-recorded runs only fetch counts:

  ```tsx
  const submissions = new Map<string, Promise<{ all: Distribution; daily: Distribution | null }>>();
  function record(run: RunState) {
    let request = submissions.get(run.runId);
    if (request) return request;
    const meta = useMeta.getState();
    const date = run.seed.slice(6);
    const firstDaily = run.daily && date === shanghaiDate() && !meta.dailyDone[date];
    const recorded = meta.recordedRunIds.includes(run.runId);
    meta.recordRun(run.dossier!, run);
  ```

  The rest of `record` chooses `stats.get` for `recorded`, otherwise `stats.submit`, then stores the promise. The effect at `Ending.tsx:65-78` catches failure without displaying an error; retain this offline behavior.

- `packages/web/src/store/meta.ts:18-38,56-123,145-169` defines `MetaData`, additive `migrateMeta`, and `recordRun`. There is no pending queue. The existing local idempotency guard and one persisted update are important:

  ```ts
  recordRun: (dossier, state) => {
    const meta = get();
    if (meta.recordedRunIds.includes(state.runId)) return;
    const regretsResolved =
      meta.regretsResolved + dossier.regrets.filter((regret) => regret.done).length;
    const dailyDate =
      dossier.daily && /^daily-\d{8}$/.test(dossier.seed) ? dossier.seed.slice(6) : null;
    update({
  ```

  That update increments local collections, sets `dailyDone` only for an unrecorded daily date, and appends `recordedRunIds`. `update` calls `set(patch)` and then `writeStored(META_KEY, get())`; enqueue must be part of that same patch.

- `packages/web/src/store/persist.ts:3-5,16-23` uses `relife.meta.v1`, `relife.run.v1`, and `STORAGE_VERSION = 1`. `writeStored` always serializes `v: STORAGE_VERSION`. Keep this additive metadata extension at version 1; do not bump the shared run-storage version or change keys. `migrateMeta` already normalizes missing fields and preserves existing collections/settings. If another plan has introduced a newer metadata version, reconcile before editing and preserve it.
- `packages/web/src/lib/date.ts:1-11` exports `shanghaiDate()` as `YYYYMMDD` in UTC+8 and `dailySeed()`. Capture this date when `recordRun` first records the ending, not on a later retry.
- `packages/server/src/routes/stats.ts:17-51` accepts **no client date**. It assigns the receipt day using `dayAt()` and ignores duplicate run inserts:

  ```ts
  z.object({
    runId: z.uuid(),
    clientId: z.uuid(),
    endingId: z.string().regex(ENDING_ID_RE),
    daily: z.boolean(),
  }),
  ```

  ```ts
  { onConflict: "id" },
  ```

  Only a nonempty inserted-row result increments ending and `_total` counts. Consequently, a stale pending daily entry must submit `daily: false`; do not add a date field or change the server contract.
- `packages/server/src/__tests__/routes.test.ts:16-31` already tests `"duplicate run submission only counts once, including daily"`: two identical submissions return counts of 1, `stats.get` still returns 1 for both scopes, and there is one `runs` row. Reuse this coverage; do not add a duplicate test or modify the server.
- `packages/server/src/lib/db.ts:28-36` adapts `insertIfAbsent` to Supabase `upsert(..., ignoreDuplicates: true)`. This supports the route's duplicate-run guard. Database transaction/partial-write recovery is not part of this client retry fix.
- `packages/web/src/routes/__root.tsx:15-24` mounts `Root`, calls `useEffect(initSfx, [])`, and renders the existing providers. Add one separate startup-flush effect without restructuring providers.
- `packages/web/src/lib/rpc.tsx` exports the singleton `api`; requests use `api.client.stats.submit/get`. Do not add another RPC client or depend on TanStack Query hooks.
- `packages/web/src/ui/ending/Dossier.tsx:146-153` renders the rarity percentage only when `all._total >= 30`, and daily runs render `DailyBar`. Keep their props and display rules unchanged.
- `packages/server/src/dev.ts:1-3` starts the dev server with an in-memory database. Restarting that server resets its counts; account for that in the manual check.
- Test convention: `packages/web/src/game/__tests__/endings.test.ts:1-25` imports `describe`, `expect`, `test` from `"vite-plus/test"` and builds fixtures with `newRun`. Use that runner and fixture style, not a new test framework or DOM dependency.
- Relevant `AGENTS.md` rules: use vite-plus tooling; avoid unnecessary secondary labels/descriptions. This work adds no UI or player-facing copy. If copy becomes necessary, stop rather than expanding scope; Chinese copy would require `humanizer-zh`, and UI design would require `design-taste-frontend` plus `DESIGN.md`.

## Commands you will need

Run from the repository root. Existing-command baselines were established at the planned commit; new-file commands become runnable after their files exist.

| Purpose | Command | Expected on success |
|---|---|---|
| Queue helper tests | `pnpm --filter @relife/web exec vp test run src/lib/__tests__/stats-queue.test.ts` | all new tests pass |
| Queue + metadata tests | `pnpm --filter @relife/web exec vp test run src/lib/__tests__/stats-queue.test.ts src/store/__tests__/meta-stats.test.ts` | all tests pass, no DOM environment required |
| Retry tests | `pnpm --filter @relife/web exec vp test run src/lib/__tests__/stats.test.ts` | all new tests pass |
| Fast web regression lane | `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` | existing 322 tests plus new tests pass |
| Server contract tests | `pnpm server:test` | existing 4 files / 37 tests pass |
| Lint + type-check | `pnpm exec vp lint` | exit 0, no errors or new warnings; baseline 59 warnings |
| Format changed files | `pnpm exec vp fmt <explicit touched paths>` | exit 0 |
| Format check | `pnpm exec vp fmt --check` | no reported file except the existing `docs/RE_LIFE_PLAN_01.md` failure, unless plan 001 fixed it |
| Build | `pnpm web:build` | exit 0 |
| Web dev server | `pnpm web:dev` | Vite serves the app and proxies `/functions/v1/app` to port 8000 |
| Server dev server | `pnpm server:dev` | Deno listens on port 8000 |

Do not install packages or run the slow `pnpm web:test` simulation for this change.

## Scope

**In scope** — implementation files only:
- `packages/web/src/store/meta.ts`
- `packages/web/src/lib/stats-queue.ts` (create: pure queue helpers and queue-entry type)
- `packages/web/src/lib/stats.ts` (create: single-flight flush)
- `packages/web/src/lib/__tests__/stats-queue.test.ts` (create)
- `packages/web/src/lib/__tests__/stats.test.ts` (create)
- `packages/web/src/store/__tests__/meta-stats.test.ts` (create)
- `packages/web/src/ui/ending/Ending.tsx`
- `packages/web/src/routes/__root.tsx`
- `plans/README.md` — only this plan's execution-status row when instructed above.

**Out of scope**:
- All server code/tests: duplicate-run coverage already exists.
- `store/persist.ts`, storage keys/shared version, game engine, run save format, balancing and RNG.
- `Dossier.tsx`, `DailyBar.tsx`, other UI, Query provider removal (plan 015), daily replay policy (plan 005), and legacy migration work (plan 007).
- Timers, service workers, online-event listeners, backoff frameworks, telemetry, failure banners, historical backfills, and backend transaction redesign.

## Git workflow

- Branch: `advisor/006-retry-ending-stats-submission`.
- Commit per step or logical unit with a short lowercase message, such as `persist pending stats` or `retry ending stats`.
- Do not push or open a PR unless the operator explicitly instructs it.

## Steps

### Step 1: Define the pure queue decisions

Create `lib/stats-queue.ts` without runtime imports from stores, RPC, React, or the DOM. Keeping this small module separate prevents a `meta.ts` ↔ `stats.ts` import cycle.

1. Export `PendingStats` with exactly `{ runId: string; endingId: EndingId; daily: boolean; date: string }` and a named queue cap of 20.
2. Export pure helpers to normalize saved queue data, enqueue without duplicate `runId`s, remove an acknowledged `runId`, and construct a submit payload from `(entry, clientId, today)`.
3. Normalize missing/non-array saved data to `[]`; accept correctly shaped entries, deduplicate by `runId`, preserve chronological insertion order, and keep the newest 20. Validate primitive shapes/date format without rewriting other metadata.
4. Enqueue appends a new entry and drops the oldest on overflow. Re-enqueueing the same run must not change its original `date` or `daily` eligibility or consume another slot.
5. Payload is `{ runId, clientId, endingId, daily: entry.daily && entry.date === today }`. Do not send `date`; preserve the original entry rather than mutating it during stale-date downgrade.
6. Add helper tests for empty input, enqueue, duplicate stability, 20/21-entry boundary, successful-ID removal, unknown-ID removal, today's daily entry, stale daily entry, and a non-daily entry. Assert inputs remain unchanged.

**Verify**: `pnpm --filter @relife/web exec vp test run src/lib/__tests__/stats-queue.test.ts` → every helper test passes in the default non-DOM environment.

### Step 2: Persist the queue with local run recording

1. Add `pendingStats: PendingStats[]` to `MetaData`. In `migrateMeta`, normalize `saved.pendingStats` through the helper; retain every existing field and the current additive version/key behavior. Do not reconstruct submissions for old `recordedRunIds`: their ending/date/eligibility are not recoverable reliably.
2. In `recordRun`, after the duplicate guard and before the single `update`, capture `const date = shanghaiDate()` once. Keep the existing `dailyDate` calculation and all existing local collection updates.
3. Compute submission eligibility from the **pre-update** metadata: `dailyDate === date && !meta.dailyDone[dailyDate]`, guarded for null. A second daily result on that date must queue `daily: false`, even if the first result is still pending.
4. Add `pendingStats: enqueuePendingStats(meta.pendingStats, { runId: state.runId, endingId: dossier.endingId, daily: firstDaily, date })` to the same patch that adds `recordedRunIds`. Do not split recording and enqueue into separate persistence writes.
5. Add `removePendingStats(runId: string): void` to `MetaStore`. Compute removal from `get().pendingStats` at acknowledgement time and persist through `update`; never replace the queue with an old network-start snapshot.
6. Add `store/__tests__/meta-stats.test.ts`. Use a minimal in-memory localStorage stub and controlled dates where needed; no jsdom install. Test migration of a populated v1 fixture with no queue, round-trip of a populated queue, malformed queue defaults, one-time local recording, first/second daily eligibility, and queue removal. Assert the legacy fixture's client ID, settings, collections, `dailyDone`, `recordedRunIds`, legacy data and last-run data survive unchanged. Observe that a recording write contains both the run ID and queue entry.

**Verify**: `pnpm --filter @relife/web exec vp test run src/lib/__tests__/stats-queue.test.ts src/store/__tests__/meta-stats.test.ts` → all tests pass, including unchanged existing-player data and atomic recording/enqueue assertions.

### Step 3: Add a retryable single-flight flush

Create `lib/stats.ts` using the existing `api`, `useMeta`, `shanghaiDate`, and pure helpers.

1. Export `flushStats()` returning a promise of successful submit results keyed by `runId` (a `Map` is sufficient). Derive the response type from the RPC client; do not import distribution types from a UI component.
2. Keep only one module-local active flight. Overlapping callers share that promise and its results; they must not issue concurrent duplicate submissions. Start asynchronous draining after assigning the flight so an empty startup flush and an ending effect in the same turn can coalesce.
3. Process entries sequentially. Keep a per-flight set of attempted IDs; each entry is attempted at most once in a flight. Read the live queue between requests so an ending queued while an earlier request is pending is included. Do not spin on a failed entry.
4. Build each payload using the current client ID and `shanghaiDate()` **at that attempt**; a flush that crosses midnight must not reuse yesterday's date for subsequent payloads.
5. On resolved submit, store its result and invoke `removePendingStats(entry.runId)` against live state. On rejected submit, leave the entry unchanged and continue with other entries. Catch failures per entry; the expected offline path must not produce an unhandled rejection.
6. Clear the active flight in `finally` on both success and failure. Do not retain rejected promises or a permanent result cache. A later call must retry retained entries.
7. Add `lib/__tests__/stats.test.ts` with mocked RPC and store boundaries. Cover shared promise/single submit with deferred RPC resolution, failure retention followed by successful retry, continuing past a failed entry, stale daily payloads, success-only acknowledgement, an entry appended during an active request, preservation of unrelated live queue entries, and a fresh later flight. Keep these tests non-DOM.

**Verify**: `pnpm --filter @relife/web exec vp test run src/lib/__tests__/stats.test.ts` → all orchestration tests pass; overlapping calls submit each attempted run once and later calls retry failures.

### Step 4: Wire startup and ending statistics, then verify the regression

1. In `Ending.tsx`, replace the existing cached `record` implementation. Call `useMeta.getState().recordRun(run.dossier!, run)` synchronously, then call `flushStats()` immediately. Delete the `submissions` map and now-unused `shanghaiDate` import/eligibility logic.
2. After flushing, use the result for `run.runId` when present. For `all`, otherwise fetch `stats.get({ scope: "all" })`. For daily runs, use that result's non-null `daily`, otherwise fetch `stats.get({ scope: "daily" })`; non-daily runs keep `daily: null`. A flush consumed by an earlier startup call may have no result for this run, so fetching counts is intentional.
3. Do not make a failed daily fallback GET discard a successful all-time submit result. Set available counts independently, retaining the existing effect's active/unmount guard and silent failure handling. Leave unknown counts null and keep the dossier playable offline.
4. In `__root.tsx`, add an independent mount effect that calls `void flushStats()` and handles any unexpected rejection silently. Keep `initSfx`, providers and routing unchanged. Do not add per-render calls or retry UI.
5. Format only the explicit touched files, run the commands below, and execute the manual script in Test plan. Record results in the handoff; update the plan index row only after completion.

**Verify**: `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` and `pnpm server:test` → all web tests and existing 37 server tests pass. `pnpm exec vp lint` → no errors/new warnings. `pnpm web:build` → exit 0. `pnpm exec vp fmt --check` → only the documented pre-existing spec formatting failure, or exit 0 after plan 001. Manual-script commands below → one submitted run contributes once after reconnect/reload.

## Test plan

- Pure helper tests: enqueue, duplicate stability, cap at 20/drop oldest, normalization, stale-daily downgrade without mutation, and removal on successful acknowledgement.
- Metadata tests: additive migration preserves populated existing-player data; pending entries survive serialization/reload; duplicate `recordRun` neither increments local totals nor queues twice; queue and recorded ID appear in the same persisted write; first daily result reserves eligibility before network success.
- Orchestration tests: successful removal only, failed retention and later retry, single-flight joining, one failed entry not blocking others, and queue additions/removals during in-flight requests. Use the existing `vite-plus/test` import style; mock network/store boundaries rather than rendering React.
- Server regression: run the existing `duplicate run submission only counts once, including daily` test through `pnpm server:test`. Add no redundant server test.

Manual offline/reload script (isolated development browser profile; keep Vite running):

1. Stop the server, leave `pnpm web:dev` running, and finish a normal run through the game. In browser DevTools save `JSON.parse(localStorage.getItem("relife.run.v1")).runId` and the matching entry from `JSON.parse(localStorage.getItem("relife.meta.v1")).pendingStats`. Expect a full dossier, no failure banner, and one matching pending entry.
2. Reload while the server remains stopped. Repeat the localStorage inspection: expect that same queued run, with unchanged date/eligibility and no duplicate local recording.
3. Start `pnpm server:dev` in another terminal. This starts a fresh in-memory statistics database. Reload the app. In the Vite page's DevTools console run `const { api } = await import("/src/lib/rpc.tsx"); await api.client.stats.get({ scope: "all" })`. In an isolated session with one pending run, expect `_total: 1` and the saved entry's ending count of 1. If other entries were queued, compare the total to the number of successfully drained entries instead.
4. Inspect persisted `pendingStats`: the saved run must be absent. Reload again and repeat `api.client.stats.get({ scope: "all" })`; expect no increase for this run. The server stays running throughout these two checks.
5. Optionally repeat with the first daily run today: `stats.get({ scope: "daily" })` must count it once when replayed on the same Shanghai day. The date-boundary behavior is covered deterministically by unit tests, not by waiting overnight.
6. Do not rely on the on-screen rarity percentage to observe a single test run: it is intentionally hidden below 30 global runs. Observe RPC results and the persisted queue instead. Do not restart the memory server between count comparisons.

## Done criteria

- [ ] All new helper, metadata and flush tests pass in the default non-DOM runner.
- [ ] Fast web regression lane and existing server tests pass; no full simulation is required.
- [ ] Lint/type-check and web build exit 0; no new warnings or formatting failures.
- [ ] Offline finish → offline reload → server start → reload drains the same saved entry and increments its ending/global total once; another reload does not increment it again.
- [ ] `pendingStats` defaults to `[]`, survives persistence, never exceeds 20 entries, and removes only acknowledged IDs.
- [ ] Stale daily payloads use `daily: false`; existing daily eligibility and local achievements remain intact.
- [ ] No cached `submissions` map remains; no new UI, timers, providers, dependencies or server changes exist.
- [ ] `git diff --name-only` shows only in-scope implementation files and the allowed index row change, excluding pre-existing operator changes.
- [ ] Update this plan's index status as instructed by the dispatcher.

## STOP conditions

Stop and report; do not improvise if:

- Current state excerpts or protected contracts have drifted and cannot be reconciled without changing this plan. In particular, plan 005/007 may touch `meta.ts`, and plan 015 may touch the root/RPC wiring; none is a prerequisite.
- The server is not idempotent on `runId` after all: duplicate submits create duplicate run rows or increment statistics twice, or production conflict-ignore semantics differ from the adapter contract. Do not ship client retries around that failure.
- Metadata cannot be migrated without losing existing players' data. Do not reset localStorage, change storage keys, or overwrite collections to make tests pass.
- You need a server date parameter, a run-storage version bump, an out-of-scope file, or a new dependency to complete the described fix.
- A step's verification fails twice after a reasonable focused correction, or the existing server duplicate-count test fails.

## Maintenance notes

- The date belongs to the original ending record; calculate today's date again for every retry payload. The server currently chooses receipt day and cannot credit a past daily leaderboard.
- The queue deliberately drops its oldest entry after 20 pending runs. This is bounded best-effort delivery, not an unlimited offline event log; local achievements remain independent.
- Keep queue decisions pure and the dependency direction `stats-queue` → no runtime dependencies, `meta` → `stats-queue`, `stats` → `meta`/RPC. Review live-state removal and new entries during an active flush carefully.
- Successful server inserts and counter bumps are not a transaction today. This plan addresses disconnected/request-delivery retries, not server partial-write repair or historical missing runs; do not claim exactly-once transactional delivery.
- Persistence can be unavailable or full; preserve the existing best-effort behavior rather than blocking the game. Once the queue is durable, startup and ending mounts are the only automatic retry triggers in this plan.
