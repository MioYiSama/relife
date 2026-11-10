# Plan 015: Remove the unused TanStack Query integration

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm its expected result before moving on.
> If a STOP condition occurs, stop and report; do not improvise. When done,
> update this plan's row in `plans/README.md`, unless a reviewer dispatched
> you and explicitly maintains the index. Read the entire plan first.
>
> **Drift check (run first)**:
> `git diff --stat 20339ff..HEAD -- packages/web/package.json packages/web/src/lib/rpc.tsx packages/web/src/lib/rpc.ts packages/web/src/routes/__root.tsx pnpm-workspace.yaml pnpm-lock.yaml plans/README.md`
> If an implementation file changed, compare the Current state excerpts
> against live code before proceeding; a mismatch is a STOP condition.
> An index-only change is expected as other plans land; preserve other rows.
> Also repeat the caller/usage searches below: changes to inspected callers
> can invalidate the no-runtime-consumer assumption even outside this diff.

## Status

- **Priority**: P3
- **Effort**: S
- **Risk**: LOW
- **Depends on**: none
- **Category**: tech-debt
- **Planned at**: commit `20339ff`, 2026-11-10

## Why this matters

The web app initializes query utilities and mounts a query-cache provider even
though every server call uses the ordinary oRPC client. Removing that unused
layer reduces dependency and startup work without changing request behavior.
Measure the actual title-route JavaScript rather than promising an unmeasured
bundle saving. Keep TanStack Router; it is a separate, actively used package.

## Current state

### Dependency and query-integration inventory

The complete production-source query integration found by searching
`packages/web/src`, excluding `routeTree.gen.ts`, is:

| File and lines | Reference |
|---|---|
| `packages/web/src/lib/rpc.tsx:3` | Imports `createTanstackQueryUtils` and type `RouterUtils` from `@orpc/tanstack-query`. |
| `packages/web/src/lib/rpc.tsx:7` | Defines exported `Rpc = RouterUtils<Client>`. |
| `packages/web/src/lib/rpc.tsx:9-11` | `RpcContext` contains `rpc: Rpc` and `client: Client`. |
| `packages/web/src/lib/rpc.tsx:21` | Constructs `{ rpc: createTanstackQueryUtils(client), client }`. |
| `packages/web/src/routes/__root.tsx:1` | Imports `QueryClient` and `QueryClientProvider` from `@tanstack/react-query`. |
| `packages/web/src/routes/__root.tsx:13` | Constructs the module-level `queryClient`. |
| `packages/web/src/routes/__root.tsx:19-21` | Wraps `Outlet` in `QueryClientProvider`, passing that client. |

There are no calls to `useQuery`, `useMutation`, `queryOptions`,
`useSuspenseQuery`, `useQueryClient`, or `api.rpc`, and no route loader or
`useRouteContext` consumer of a query client in this source tree.

`packages/web/package.json:17,19` declares both packages as `catalog:`.
`pnpm-workspace.yaml:5,10,12` enables strict catalog mode and defines both
versions. Searches across the repository found no other package consumer;
`package.json` and `packages/server/package.json` do not depend on either.
Remove both catalog entries, not the unrelated Router entries.

`pnpm-lock.yaml:213-221,321-329` contains the corresponding catalog and web
importer entries. Package/snapshot records also exist for both packages and
`@tanstack/query-core`; let the single install prune unreachable records.
Do not manually rewrite the lockfile or delete similarly named Router packages.

### Existing RPC shape and every importer

`packages/web/src/lib/rpc.tsx:6-24` currently contains no JSX:

```ts
export type Client = RouterClient<typeof router>;
export type Rpc = RouterUtils<Client>;

export interface RpcContext {
  rpc: Rpc;
  client: Client;
}

export function createRpc(): RpcContext {
  const link = new RPCLink({
    url: "/functions/v1/app",
  });

  const client: Client = createORPCClient(link);

  return { rpc: createTanstackQueryUtils(client), client };
}

export const api = createRpc();
```

Every `@/lib/rpc` importer, plus the relative-path bootstrap importer:

| Import location | Import and use |
|---|---|
| `packages/web/src/ai/director.ts:2,24-25` | `api`; `api.client.ai.semester`. |
| `packages/web/src/routes/__root.tsx:6,9` | Type `RpcContext`; root route context generic. |
| `packages/web/src/routes/index.tsx:11,68-69` | `api`; `api.client.stats.get` for daily distribution. |
| `packages/web/src/routes/play.tsx:7,36-37` | `api`; `api.client.desk.sample`. |
| `packages/web/src/ui/ending/Biography.tsx:5,33-35` | `api`; streaming `api.client.ai.bio`, preserving its abort signal. |
| `packages/web/src/ui/ending/DeskComposer.tsx:5,36-42` | `api`; `api.client.desk.post`. |
| `packages/web/src/ui/ending/Ending.tsx:7,30-43` | `api`; `stats.get` and `stats.submit`, including daily counts. |
| `packages/web/src/ui/stage/NightTalk.tsx:10,98-106` | `api`; `api.client.ai.chat`. |
| `packages/web/src/ui/stage/Resolve.tsx:8,88-90` | `api`; `api.client.desk.like`. |
| `packages/web/src/index.tsx:5,8-11` | Relative `./lib/rpc` import of `api`; supplies `context: api` to `createRouter`. |

There is no RPC React hook or RPC JSX provider to preserve. No importer uses
`Client`, `Rpc`, or `createRpc`; retain the used `api` and `RpcContext` exports.
All imports are extensionless, so renaming to `rpc.ts` needs no import-string
changes. Confirm this again during execution; do not churn unrelated callers.

`packages/web/src/routes/__root.tsx:15-23` is the wrapper to simplify:

```tsx
function Root() {
  useEffect(initSfx, []);
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <Outlet />
      </QueryClientProvider>
    </MotionConfig>
  );
}
```

Keep the sound initialization, reduced-motion configuration, and typed Router
context. `packages/web/vite.config.ts:8-12` enables route code splitting;
title-route JS therefore means all unique JS resources loaded by a cold `/`
navigation, not just one arbitrarily named `index-*.js` asset.

The stats-dependent ending line has an existing population threshold in
`packages/web/src/ui/ending/Dossier.tsx:146-150`:

```tsx
{(all?._total ?? 0) >= 30 && (
  <p className="text-ink-3 text-center text-sm">
    全服 {(((all?.[dossier.endingId] ?? 0) / all!._total!) * 100).toFixed(1)}% 的人走到这里
  </p>
)}
```

The line may therefore be absent locally; keep this threshold untouched.
`packages/server/src/dev.ts:1-3` starts `serve({ db: createMemoryDb() })`.
`packages/server/src/lib/db.memory.ts:7-8` creates a fresh in-process Map, so
local stats start empty and reset when the dev server restarts; no Supabase
credentials or populated production database are required.
`packages/server/src/lib/db.ts` defines the separately injected deployment adapter. The smoke gate is a real
HTTP 200 stats response, not collecting 30 runs just to display the line.
`packages/web/src/routes/play.tsx:84-96` already offers the dev-only
`自动毕业` button, which advances a run to `wrapped` for a shorter smoke check.

Repo conventions: `AGENTS.md:3-7` says to use vite-plus, use `humanizer-zh`
for UI text, and use the frontend design skill plus `DESIGN.md` for UI design.
This plan changes neither UI copy nor design, so no copy/design work is needed.
Match the existing typed direct-client calls and extensionless imports above.

## Commands you will need

Run from the repository root. Use these commands even if plan 001 has landed.

| Purpose | Command | Expected on success |
|---|---|---|
| Inspect consumers | `rg -n --glob '!routeTree.gen.ts' 'lib/rpc|api\.client|api\.rpc|queryClient|QueryClient|RouterUtils|createTanstackQueryUtils|useQuery|useMutation|queryOptions|useSuspenseQuery|useQueryClient|useRouteContext|beforeLoad|loader:' packages/web/src` | Only the inventory above before edits; no query consumers. |
| Inspect dependency declarations | `rg -n --glob package.json '@tanstack/react-query|@orpc/tanstack-query' package.json packages` | Exactly two web declarations before edits; none afterward. |
| Update dependency graph | `pnpm install` | Exit 0; run exactly once after manifest/catalog edits. |
| Lint and type-check | `pnpm exec vp lint` | Exit 0, no errors; baseline 59 warnings, no added warnings. |
| Fast web lane | `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` | All pass; baseline 9 files, 322 tests. |
| Production build | `pnpm web:build` | Exit 0, once before and once after the change. |
| Preview built assets | `pnpm --filter @relife/web exec vp preview --host 127.0.0.1 --port 4173 --strictPort` | Production preview serves `http://127.0.0.1:4173/`. |
| Absence check | `rg -n '@tanstack/react-query|@orpc/tanstack-query' packages/web pnpm-workspace.yaml pnpm-lock.yaml` | No matches; ripgrep exit 1 is success here, exit 2 is an error. |
| Format touched text files | `pnpm exec vp fmt packages/web/package.json packages/web/src/lib/rpc.ts packages/web/src/routes/__root.tsx pnpm-workspace.yaml` | Exit 0. |
| Format check | `pnpm exec vp fmt --check` | No reported file other than the known baseline `docs/RE_LIFE_PLAN_01.md`; all clean if plan 001 fixed it. |
| Manual smoke servers | `pnpm web:dev` and `pnpm server:dev` in separate terminals | Web app opens; `/functions/v1/app` proxies to backend on port 8000. |

Do not run the full `pnpm web:test` balance simulation for this removal.

## Scope

**In scope** (only these implementation/index files may change):
- `packages/web/package.json`
- `packages/web/src/lib/rpc.tsx` → `packages/web/src/lib/rpc.ts` (rename; no old-file shim)
- `packages/web/src/routes/__root.tsx`
- `pnpm-workspace.yaml`
- `pnpm-lock.yaml` (generated by the one install)
- `plans/README.md` (this plan's status only, unless the dispatcher owns it)

**Out of scope**:
- Every direct RPC caller listed above, including `packages/web/src/index.tsx`;
  inspect them but preserve their request and router-context behavior.
- Server routes, database contents, query retry behavior, statistics logic,
  game engine/content, title-route splitting, UI styling, and new tests.
- `routeTree.gen.ts`, build output, node_modules, compatibility exports,
  dependency upgrades, unrelated lockfile cleanup, and new documentation files.

## Git workflow

- Create branch `advisor/015-remove-unused-tanstack-query` from the intended base.
- Keep this small cutover and generated lockfile in one logical commit after
  all verification. Use a short lowercase subject, e.g. `remove unused query integration`.
- The commit body must contain both measured title-route JS byte totals and
  the measurement definition from step 1. Do not invent a baseline number.
- Do not push or open a PR unless the operator instructs it.

## Steps

### Step 1: Confirm no runtime consumer and measure the baseline

Run the drift check and both inventory commands. Inspect any unexpected match;
STOP if it is a query utility/client consumer, including router context or a
loader requiring `rpc`/`queryClient`. The existing `context: api` is intentional
and must remain; its used type will narrow to `{ client }`.

Run `pnpm web:build` before edits, then start the preview command. In a fresh
browser tab with DevTools cache disabled, open `/` without a seed or interaction.
Wait for the title to settle. Do not hover/click links or open drawers. In the
browser console, run this measurement (not against the Vite dev server):

```js
const js = performance.getEntriesByType("resource").filter(
  (r) => new URL(r.name).origin === location.origin && new URL(r.name).pathname.endsWith(".js"),
);
const unique = [...new Map(js.map((r) => [r.name, r])).values()];
if (!unique.length || unique.some((r) => r.decodedBodySize <= 0)) {
  throw new Error("Invalid measurement: repeat a cache-disabled cold navigation");
}
console.table(unique.map((r) => ({ url: r.name, bytes: r.decodedBodySize })));
console.log("title-route JS bytes:", unique.reduce((n, r) => n + r.decodedBodySize, 0));
```

Record this integer as `BEFORE`: unique same-origin production JS response-body
bytes loaded on a cold title-route navigation, uncompressed, including shared
chunks. Keep the resource table as review evidence. Stop the preview before
rebuilding later; do not write measurement scripts or commit build artifacts.

**Verify**: `pnpm web:build` → exit 0; the browser-console command → a positive
integer and a nonempty resource table with no zero-size entries. Inventory
searches match Current state with no runtime query consumer.

### Step 2: Replace the query wrapper with the direct client and remove the provider

Rename `packages/web/src/lib/rpc.tsx` to `rpc.ts`. Replace its contents with
this target shape; keep the endpoint and exact client type:

```ts
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { router, RouterClient } from "@relife/server";

type Client = RouterClient<typeof router>;

export interface RpcContext {
  client: Client;
}

const link = new RPCLink({ url: "/functions/v1/app" });
const client: Client = createORPCClient(link);

export const api: RpcContext = { client };
```

Delete `Rpc`, the unused exported `createRpc` factory, query-utils construction,
and the `rpc` context field. Keep the singleton behavior and `api.client` API.
No React hook exists here; do not introduce one. Existing extensionless imports
already resolve the new filename and require no textual changes.

In `__root.tsx`, delete the react-query import and `queryClient` declaration.
Return `<MotionConfig reducedMotion="user"><Outlet /></MotionConfig>` while
retaining `useEffect(initSfx, [])`, `RpcContext`, and the root-route declaration.

**Verify**: `rg -n --glob '!routeTree.gen.ts' '@tanstack/react-query|@orpc/tanstack-query|queryClient|QueryClient|RouterUtils|createTanstackQueryUtils|api\.rpc' packages/web/src`
→ no matches, exit 1. `test -f packages/web/src/lib/rpc.ts && test ! -e packages/web/src/lib/rpc.tsx`
→ exit 0. The direct-client importer inventory remains otherwise unchanged.

### Step 3: Remove declarations and regenerate the lockfile once

Delete only `@tanstack/react-query` and `@orpc/tanstack-query` from
`packages/web/package.json` dependencies and `pnpm-workspace.yaml` catalog.
Keep `@orpc/client`, the server workspace dependency, React, and all Router
packages. Run `pnpm install` exactly once now; commit its `pnpm-lock.yaml` update
with the removal. Do not manually prune lock entries or perform upgrades.

Run the formatting command, lint/type-check, fast web lane, and format check.
Do not add a mock query layer or a test dependency to preserve removed APIs.

**Verify**: `pnpm install` → exit 0; absence check → no matches, exit 1;
`pnpm exec vp lint` → exit 0, no new warnings;
`pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` → all pass;
format check → only the documented baseline failure, or fully clean.

### Step 4: Measure the new build, smoke-test direct RPC, and commit

Run `pnpm web:build`, restart the same production preview, and repeat step 1's
cold `/` measurement with identical cache/settings/interaction conditions.
Record `AFTER`, the resource table, and the difference; do not compare a single
chunk filename because build hashes and chunk boundaries change. Stop preview.

Start the two dev servers for the functional smoke; the production preview is
for bundle measurement and does not inherit the dev server's RPC proxy.
Use a disposable browser profile so the smoke does not overwrite a real save.
Open `/`, start a run, and confirm `/play` renders the intake. Use the existing
dev `自动毕业` button when it is available after intake and advance from
`wrapped` to the ending, or resume an existing ending in that disposable profile.
In the browser Network panel, confirm the stats request under
`/functions/v1/app` is sent and answered HTTP 200; inspect its response to confirm
it is the stats procedure rather than the desk/AI request. Record the request
URL/procedure and status. The local memory database normally has `_total < 30`,
so the `全服 …% 的人走到这里` line may not appear; this is expected, not a failure.
If the threshold is naturally met, check the line too. Do not create 30 runs,
seed production statistics, bypass the threshold, or fake responses.

Record the manual observations and both numbers in the commit body, e.g.
`title-route js (cold /, unique uncompressed response bytes): before N; after M`.
Use actual integers, not those placeholders. Update only this index row if
responsible for it; review the diff, stage only scoped files, and commit.

**Verify**: `pnpm web:build` → exit 0; step 1's browser-console command → valid
`AFTER` integer; manual title/start/ending checks → all pass, with the real
stats request under `/functions/v1/app` answered HTTP 200. `git diff --name-status` → only scoped files; after committing,
`git log -1 --format=%B` → short lowercase subject plus both measured integers.

## Test plan

- Add no tests: no game or request behavior changes, and there is no existing
  RPC/UI test harness to reuse. Do not introduce one for this deletion.
- Use type-aware lint to verify the narrowed `RpcContext` remains compatible
  with bootstrap `context: api` and every extensionless import.
- Run the fast lane specified above, not the slow simulation.
- Run both production builds and preserve comparable title-route measurements.
- Manually verify title, new-run entry, and the ending's actual stats request
  receives HTTP 200 against the in-memory dev server. Low local population
  explains a hidden stats rarity line and does not block the smoke.

## Done criteria

- [ ] Only `api` and `RpcContext` remain exported by `rpc.ts`; `api.client` works.
- [ ] `rpc.tsx`, query utilities, the query context field, and provider are gone.
- [ ] The absence command finds neither removed dependency in web/catalog/lock.
- [ ] No other package required either removed catalog entry.
- [ ] Exactly one `pnpm install` updated the committed lockfile.
- [ ] Lint/type-check and fast web lane pass, with no added lint warnings.
- [ ] Formatting introduces no failure beyond the documented baseline.
- [ ] Baseline and final `pnpm web:build` both exit 0; both real byte totals
      appear in the commit body using the same cold-title measurement method.
- [ ] Manual title/start/ending smoke passes; the stats request under
      `/functions/v1/app` is sent and answered HTTP 200.
- [ ] No implementation file outside Scope changed; no artifacts are committed.
- [ ] This index row is updated, or the dispatcher explicitly owns the update.

## STOP conditions

Stop and report; do not improvise if:
- Current state or importer/usage inventory has drifted materially.
- Any runtime use of query utilities/client appears, especially a router
  context, `beforeLoad`, or loader expecting `queryClient` or `rpc`.
- Another package consumes either dependency/catalog entry.
- An explicit `.tsx` RPC import or other caller change would require modifying
  a file outside Scope; report the exact caller instead of expanding scope.
- Install fails, would require a second install to repair, or the generated
  lockfile includes unexplained unrelated upgrades. Do not manually edit it.
- A step's verification fails twice after a reasonable local fix attempt.
- The baseline/final measurement cannot be made comparable, produces invalid
  sizes, or unexpectedly grows; report evidence before changing bundling rules.
- The local dev server cannot serve the real stats request with HTTP 200 after
  a reasonable setup fix; do not substitute a mock or change client behavior.
  An in-memory stats population below 30 is explicitly not a STOP condition.
- The fix needs changes to API behavior, retry handling, UI, or any other
  out-of-scope file.

## Maintenance notes

- TanStack Router is intentionally retained; do not remove packages by a
  broad `@tanstack/*` name match.
- Future query caching needs an explicit design and a fresh dependency decision,
  not restoration of an unused context member or compatibility shim.
- Plans 006 and 016 concern stats retry and title splitting independently.
  They are not prerequisites; rerun consumer searches and measure the actual
  execution base if either has landed rather than reusing historical sizes.
- Review the singleton client, endpoint, typed router context, generated
  lockfile, and measurement definition. Request inputs, cancellation signals,
  streaming behavior, stats population threshold, and game copy must not change.
