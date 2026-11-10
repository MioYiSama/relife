# Plan 016: Paint the title without loading the game bundle

> **Executor instructions**: Follow every step and its verification gate. Stop and
> report on a STOP condition; do not improvise. This is an implementation plan,
> not permission to redesign the title. Update this plan's row in
> `plans/README.md` when done unless the dispatcher owns that index.
>
> **Drift check (run first)**: `git diff --stat 20339ff..HEAD -- packages/web/src/routes/index.tsx packages/web/src/ui/ending/DailyBar.tsx packages/web/src/lib/share.ts packages/web/src/routes/__root.tsx`.
> Plans 004/005/015 must land first. Their changes are expected drift, not permission
> to overwrite them: rebase this plan's affected excerpts/instructions against their
> final code before execution, or STOP. Any other excerpt mismatch is a STOP.
> `__root.tsx` is a read-only graph guard, not an implementation edit target.

## Status

- **Priority**: P3
- **Effort**: M
- **Risk**: MED
- **Depends on**: plans/004-confirm-before-overwriting-run.md, plans/005-daily-run-parity-and-replay.md, plans/015-remove-unused-tanstack-query.md
- **Category**: perf
- **Planned at**: commit `20339ff`, 2026-11-10

## Why this matters

The existing production artifact requires about 374 KB gzip of JavaScript for the
title, plus a roughly 65 KB gzip sticker sprite and a 147 KB key image. The play
route adds about 45 KB of JavaScript, including screenshot code used only when
saving a poster. Moving game loading behind title intent improves time to the
first title paint on a slow phone connection; total bytes to the first playable
turn do not decrease. This is P3: preserve the experience rather than chasing a
smaller number by hiding content or delaying the synchronous save indicator.

## Current state

All source evidence below was opened at the planned commit. Paths are relative to
`packages/web/src/` unless prefixed otherwise.

- `routes/index.tsx:5-16` imports the game store, three collection registries,
  scene URLs, daily statistics UI, and the primitives barrel.
- `routes/index.tsx:48-52,73-77` selects a live run and start action synchronously:

```tsx
const saved = useGame((store) => store.run);
const start = useGame((store) => store.start);
// ...
const enter = (daily = false) => {
  start(daily ? dailySeed() : (seed ?? crypto.randomUUID().slice(0, 8)), daily);
  void navigate({ to: "/play" as never });
};
```

- `routes/index.tsx:115-152` shows today's ending sticker, conditionally renders
  `继续`, computes archive collection totals, and renders the existing daily
  Drawer. Preserve plan 004's confirmation and plan 005's replay path here.
- `store/persist.ts:1,34-52` imports `RunState` **as a type only**. Its synchronous
  `readRun()` uses version and minimal shape checks, removes invalid saves, and
  returns a run or null. It does not import the engine. Keep its validation;
  do not replace it with raw `localStorage.getItem` or a truthy-key check.
- `store/game.ts:1-7,16-19` is the engine boundary and already hydrates from disk:

```ts
import { newRun, reduce } from "@/game/engine";
import type { Action, RunState } from "@/game/types";
import { useMeta } from "./meta";
import { readRun, removeStored, RUN_KEY, writeRun } from "./persist";
// ...
export const useGame = create<GameStore>((set, get) => ({
  run: readRun(),
```

- `game/engine.ts:1-25` imports night-talk content and `game/events`;
  `game/events.ts:1-5` imports `../content`; `content/index.ts:9-39` imports the
  authored event modules. That is the large, avoidable title dependency.
- `store/meta.ts:3,14-16,156` imports `lastRun` from `game/summary` for recording
  completed runs. `game/summary.ts:3-14` imports small registries and helpers
  (`balance/endings/regrets`), not `game/engine` or `content/events`.
- `routes/__root.tsx:1-22` currently wraps Outlet in QueryClientProvider and
  invokes `initSfx`. Plan 015 removes the unused query wrapper; preserve that.
  `lib/sfx.ts:1-15` reads `useMeta` and unlocks audio only on a real gesture.
- `ui/ending/DailyBar.tsx:1-5` imports only ENDINGS, a type, and Sticker through
  the barrel. It does **not** import the engine. The built chunk name DailyBar
  is misleading: shared engine/content code currently lands there too.
- `lib/share.ts:1-7` eagerly imports the screenshot package:

```ts
import { createContext, destroyContext, domToPng } from "modern-screenshot";

/** Export the supplied 540×720 poster as a 1080×1440 PNG. */
export async function savePoster(node: HTMLElement, filename = "Re-LIFE.png"): Promise<void> {
  const document = node.ownerDocument;
  await document.fonts.ready;
  const context = await createContext(node, { scale: 2 });
```

### Static graph decisions (apply these, not alternative designs)

| Title/root import or path | Runtime reachability | Decision |
|---|---|---|
| index → store/game | engine → events → content/index → content/events/*; engine → nighttalk directly | **(a)** synchronous saved-run snapshot via persist.readRun; **(b)** load store/game only on start/replay intent and idle |
| index → store/meta | summary → balance/endings/regrets → titles/track/rng, plus small registries; no engine/events | **(c)** leave it, including its recording semantics |
| root → initSfx → store/meta | same helper graph as above | **(c)** leave it; do not change sound unlocking |
| index → COMBOS, ENDINGS, TITLES | each has only type imports from game/types; no runtime game/event dependency | **(c)** leave these direct narrow imports; archive totals/daily sticker must stay synchronous |
| index → KEY_ART from content/scenes | type-only game dependency; asset URLs only | **(c)** leave it and its high-priority image loading |
| index → DailyBar | ENDINGS and primitives only; no engine/events | **(c)** leave DailyBar static; narrow its Sticker import below |
| index/DailyBar → primitives barrel | Button/Drawer/Text → sfx → meta → summary helper graph; other game references are types only | **(a)** import the actual Button, Drawer, Sticker, Text modules directly; same exports and visuals |
| index → game/types StickerId | erased type import | **(c)** leave it type-only |
| index → date, rpc | date is standalone; rpc has only type imports of server; plan 015 removes query utilities | **(c)** leave the post-015 client intact |
| root → RpcContext | type-only import | **(c)** leave post-015 context intact |
| root → MotionConfig, Outlet, React | framework/runtime, no game/events | **(c)** leave it |
| play → Ending → lib/share → modern-screenshot | poster implementation loaded before a save is requested | **(b)** await import inside savePoster, not at module scope |

The remaining motion/react, React, router, useRef/useState/useEffect and Base UI
imports are deliberately retained. Primitives already implement sound and focus
behavior; do not replace them. `AGENTS.md` says “Avoid unnecessary secondary
labels and descriptions. Let the layout do the explaining.” No copy, layout,
assets, engine randomness, run persistence format, or gameplay changes belong here.

## Commands you will need

Run from the repository root. Use vite-plus; do not install packages.

| Purpose | Command | Expected on success |
|---|---|---|
| Production build | `pnpm web:build` | exit 0 |
| Lint and type-check | `pnpm exec vp lint` | exit 0; no new warnings (59 baseline at planning) |
| Fast web lane | `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` | all pass (9 files/322 tests at planning; dependencies may add tests) |
| Format touched source | `pnpm exec vp fmt packages/web/src/routes/index.tsx packages/web/src/ui/ending/DailyBar.tsx packages/web/src/lib/share.ts` | exit 0 |
| Serve built artifact | `pnpm --filter @relife/web exec vp preview --host 127.0.0.1` | production preview URL printed |
| Local API for daily stats/manual checks | `pnpm server:dev` | server starts on :8000; use development proxy if preview has no API |

Do not run full `pnpm web:test`. The production measurement below uses Node
built-ins only. The reader was exercised read-only against the existing artifact;
its historical totals were title 373940 and title+play 418911 gzip bytes. These
are context, **not** the executor's baseline after prerequisite plans land.

## Scope

**In scope** (only implementation files to modify):
- `packages/web/src/routes/index.tsx` — sync save detection, lazy game intent/idle loading, narrow primitive imports.
- `packages/web/src/ui/ending/DailyBar.tsx` — only narrow Sticker import.
- `packages/web/src/lib/share.ts` — lazy screenshot import.
- `plans/README.md` — completion row only, unless dispatcher maintains it.

**Out of scope**:
- `routes/__root.tsx` (read-only guard after plan 015), `store/game.ts`, all other
  stores, persistence validation, game/content files, dependencies and lockfile.
- `vite.config.ts`, manualChunks, generated route tree, new assets, new loading
  UI, title/ending redesign, moving screenshots into a new service/helper layer.
- New permanent measurement scripts or test infrastructure. Keep reports in /tmp.

## Git workflow

- Branch: `advisor/016-split-title-route-from-game-bundle`.
- Commit per logical unit; short lowercase messages, e.g. `defer title game loading`
  and `load poster renderer on save`. Do not commit baseline build artifacts.
- Do not push or open a PR unless the operator instructs it.

## Steps

### Step 1: Measure the executor's production baseline before source edits

Run `pnpm web:build`, then the block below with `MEASURE=before`. It records
HTML-referenced JS, index/play component preloads, recursive **static** imports,
and raw/gzip bytes per unique chunk. Title is its blocking graph, not idle game
prefetch; play is the union needed after visiting title and entering/resuming play,
before poster export. Do not sum duplicate chunks. Images/CSS are not JS totals.

```sh
MEASURE=before node --input-type=module <<'NODE'
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
const root = 'packages/web/dist';
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const htmlJS = [...html.matchAll(/(?:src|href)=["']([^"']+\.js)["']/g)].map(m => m[1].replace(/^\//, ''));
const entry = htmlJS.find(p => /assets\/index-.*\.js$/.test(p));
if (!entry) throw Error('Cannot identify entry; stop and update measurement reader');
const text = fs.readFileSync(path.join(root, entry), 'utf8');
const table = text.match(/m\.f=\[([^\]]*)\]/)?.[1] ?? '';
const deps = [...table.matchAll(/["'`]([^"'`]+)["'`]/g)].map(m => m[1]);
const routes = {};
for (const m of text.matchAll(/["'`](\/(?:play)?)["'`]\)\(\{[\s\S]*?component:[\s\S]*?import\(["'`]([^"'`]+)["'`]\)/g)) {
  const preload = text.slice(m.index + m[0].length, m.index + m[0].length + 300).match(/__vite__mapDeps\(\[([\d,]*)\]\)/);
  const files = preload ? preload[1].split(',').filter(Boolean).map(i => deps[Number(i)]) : [];
  if (files.some(p => !p)) throw Error('Unknown Vite dependency map; stop');
  routes[m[1]] = [path.posix.join(path.posix.dirname(entry), m[2]), ...files.filter(p => p.endsWith('.js'))];
}
if (!routes['/'] || !routes['/play']) throw Error('Route parser drift; stop and inspect entry imports');
function closure(seeds) {
  const seen = new Set();
  function visit(file) {
    if (seen.has(file)) return;
    seen.add(file);
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    const imports = /\b(?:import|export)\s*(?:\{[^}]*\}|\*(?:\s*as\s+[\w$]+)?|[\w$]+(?:,\s*\{[^}]*\})?)?\s*(?:from\s*)?["'`]([^"'`]+)["'`]/g;
    for (const m of source.matchAll(imports)) {
      if (m[1].startsWith('.') && m[1].endsWith('.js')) visit(path.posix.join(path.posix.dirname(file), m[1]));
    }
  }
  seeds.forEach(visit);
  return [...seen].sort();
}
const title = closure([...htmlJS, ...routes['/']]);
const play = closure([...title, ...routes['/play']]);
const rows = [...new Set([...title, ...play])].sort().map(file => {
  const data = fs.readFileSync(path.join(root, file));
  return { file, raw: data.length, gzip: gzipSync(data, { level: 9 }).length, title: title.includes(file), play: play.includes(file) };
});
const total = files => rows.filter(r => files.includes(r.file)).reduce((n, r) => n + r.gzip, 0);
const report = { htmlJS, routePreloads: routes, rows, titleGzip: total(title), playGzip: total(play) };
console.log(JSON.stringify(report, null, 2));
if (process.env.MEASURE) fs.writeFileSync('/tmp/relife-016-' + process.env.MEASURE + '.json', JSON.stringify(report, null, 2));
NODE
```

If the reader cannot recognize build output, STOP and report the emitted import/
preload shape; do not silently count all dist JS or omit a preload. Record the
JSON totals and per-chunk rows in the execution report, not a new repo file.

**Verify**: the block exits 0 and writes `/tmp/relife-016-before.json`; both route
keys exist, raw/gzip values are positive, title/play totals include HTML JS and
all their static/preload dependencies. `pnpm web:build` must have exited 0 first.

### Step 2: Move game initialization behind title intent, preserving prerequisites

In `routes/index.tsx`, remove the runtime `useGame` import and hook selectors.
Import `readRun` from `@/store/persist` and compute saved availability in a lazy
`useState(() => readRun())` initializer (never in an effect). A valid persisted
save must render `继续` on the first title render. Keep existing confirmation,
daily replay rules, seed handling, and all existing visible title content.

Add a local loader around `import("@/store/game")`; retain its resolved module
for subsequent title mounts and use that module's live run for the synchronous
initializer when already available, falling back to readRun only when unloaded.
This preserves in-session state, including failed persistence after a title start.
Use a type-only `typeof import("@/store/game")` annotation if needed; it must
not introduce a static runtime import. Do not split or restructure the store.

Convert the final confirmed start/replay action into an async handler. Await the
loader **inside that action**, then call `module.useGame.getState().start(...)`
and only then navigate to /play. Reuse one path for 入学, search-seed starts,
Enter, unfinished daily starts, and plan 005's completed-daily replay. Do not
change when a confirmation opens, clear the existing run before confirmation,
or turn 继续 into a new-run action. Preserve return types expected by useHotkeys;
use a void wrapper where an event callback expects no promise.

In a mount effect, schedule this same loader using requestIdleCallback, with a
setTimeout fallback only where requestIdleCallback is unavailable. Cancel the
scheduled callback/timer on unmount (including StrictMode's effect cleanup).
Do not invoke import during render or immediately at module evaluation. Idle
loading must not gate title rendering or save detection; click must work before
the idle callback fires. Keep the resolved module cache, not a second game store.
For warm title mounts read the cached store snapshot; after idle resolution use
its existing subscribe API to synchronize the saved snapshot if needed, with
subscription cleanup. No player-visible spinner or button-label changes.

**Verify**: `git diff --check` → exit 0. Inspect the diff: no runtime static
store/game import, no async save detection, no removal of 004 confirmation or
005 replay behavior; all start paths await import before start/navigation.

### Step 3: Narrow UI edges and defer the poster renderer

Replace index's primitives-barrel imports with the same named exports from
`@/ui/primitives/Button`, `Drawer`, `Sticker`, and `Text` (useHotkeys).
In DailyBar change only Sticker's source to `@/ui/primitives/Sticker`.
Leave its Distribution type, rendering, registries and title Drawer intact.

In `lib/share.ts`, delete the top-level modern-screenshot import. At the start
of savePoster add `const { createContext, destroyContext, domToPng } = await
import("modern-screenshot");`. Preserve fonts.ready, scale: 2, filename,
iframe workaround, download behavior and try/finally destroyContext cleanup.
Let import rejection reach the existing Ending caller's error handling; do not
add fake images, retries, or a swallowed exception. Do not idle-prefetch screenshots.

**Verify**: `git diff --check` → exit 0. The diff shows exactly one dynamic
modern-screenshot import inside savePoster and no screenshot dependency/config
changes; narrowed primitive imports preserve the same component names/props.

### Step 4: Measure again and verify the unchanged experience

Format the three touched source files, then run lint/type-check, the fast web
lane, and `pnpm web:build` using the Commands table. Rerun Step 1's exact Node
block changing only `MEASURE=before` to `MEASURE=after`. Then compare:

```sh
node --input-type=module <<'NODE'
import fs from 'node:fs';
const before = JSON.parse(fs.readFileSync('/tmp/relife-016-before.json', 'utf8'));
const after = JSON.parse(fs.readFileSync('/tmp/relife-016-after.json', 'utf8'));
const titleReduction = 1 - after.titleGzip / before.titleGzip;
const playGrowth = after.playGzip / before.playGzip - 1;
console.log({ titleReduction, playGrowth, before, after });
if (titleReduction < 0.40 || playGrowth > 0.05) process.exitCode = 1;
NODE
```

Do not move more code into artificial chunks to pass. If graph changes alone
miss either threshold, STOP and report both reports; no manualChunks or Vite
configuration change is authorized. Include post-idle JS requests separately
in the report so the title saving is not misrepresented as a first-turn saving.
Perform every manual case in the Test plan against the rebuilt production app.

**Verify**: comparison exits 0 (title gzip ≤60% of own baseline, title+play gzip
≤105% of baseline); lint/type-check, fast lane and build exit 0; all manual
cases pass. Update only the owned status row and report exact measurements.

## Test plan

No new unit-test harness is required: no reducer or content semantics change,
and existing tests have no DOM/UI harness. The executable bundle comparison is
the regression gate; use existing `game/__tests__` via the fast lane above.

Manual production checks (record pass/fail, not just “looks fine”):
- DevTools Network: disable cache, Slow 4G. Cold-load / with no save; title art,
  layout and labels match, no console error. Click 入学 immediately, before idle
  preload finishes: admission letter loads, no redirect loop or missing module.
- Reload with a valid saved run: 继续 appears on the **first** rendered title,
  without a two-column-to-three-column flash; it resumes the same run/phase.
- New run over an existing save: plan 004 cancellation preserves it; confirmation
  starts the chosen run. Enter follows that same confirmation path.
- Seeded link, today's first daily run and completed daily replay follow plan
  005's parity/replay rules; opening daily statistics preserves content/errors.
- Navigate play → title → continue, also with localStorage writes unavailable
  after starting from title: retain the loaded store's in-memory run.
- Finish a run and save its poster: first save requests a separate screenshot
  chunk and downloads the same 1080×1440 PNG; repeated save works. No screenshot
  request occurs on ordinary title/play loading or idle preload.
- Sound still unlocks on a real gesture and respects the saved sound setting.

## Done criteria

- [ ] Baseline/after JSON reports include each HTML/title-preload JS chunk's raw
  and gzip bytes, plus deduplicated title and title+play totals.
- [ ] Title-route blocking JS gzip falls at least 40%; title+play grows at most 5%.
- [ ] store/game is dynamic on title; save existence is synchronous on first render.
- [ ] modern-screenshot loads only from inside savePoster on a save request.
- [ ] All manual cases pass; no visual/copy/gameplay/confirmation/replay changes.
- [ ] Lint/type-check, fast lane and production build exit 0; no new warnings.
- [ ] Only scoped files changed; no generated artifacts, manualChunks, config,
  store restructuring, new dependencies or permanent measurement scaffolding.
- [ ] plans/README.md row updated by its owner; execution report gives both totals.

## STOP conditions

Stop and report, without improvising, if:
- Plans 004/005/015 have not landed and index.tsx differs in their touched areas;
  rebase this plan's excerpts first or stop. Even after landing, their changed
  excerpts must be reconciled before editing, never reverted to the old snippets.
- Unexpected drift changes an in-scope excerpt or the read-only root graph.
- Reaching either byte target requires splitting/restructuring store/game.ts.
- The graph-only changes miss a threshold: report measurements, do not add
  manualChunks or edit vite.config.ts, even if that seems likely to fix it.
- A newly introduced static edge keeps engine/events in the blocking title graph
  and removing it requires an out-of-scope edit.
- Synchronous 继续 or in-memory resume cannot be preserved with the narrow
  readRun/cached-store approach, including prerequisite code changes.
- The measurement reader cannot identify entry/title/play preload dependencies,
  or a verification fails twice after a reasonable in-scope correction.

## Maintenance notes

Treat the title's eager graph as a first-paint boundary: import types as types,
keep engine use inside the awaited intent loader, and measure again when adding
UI dependencies. A chunk's filename is not evidence of what it contains.
Keep screenshot cleanup in savePoster and error presentation in its existing
caller. Idle preloading intentionally restores game bytes after first paint;
reviewers must not advertise this as lower total download to the first turn.
