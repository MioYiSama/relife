# Plan 013: Establish quota identity and database-policy facts

> **Executor instructions**: Follow this plan in order and run each verification
> command before proceeding. This is an INVESTIGATION, not a hardening change.
> Write `plans/013-findings.md`; change no production behaviour. Stop and report
> under the conditions below rather than guessing. Update this plan's row in
> `plans/README.md` when finished or blocked, unless the dispatcher maintains it.
>
> **Drift check (run first)**: `git diff --stat 20339ff..HEAD -- plans/013-findings.md packages/server/src/__tests__/limit.test.ts plans/README.md`
> Also run `git diff --stat 20339ff..HEAD -- packages/server/src/lib/limit.ts packages/server/src/shared.ts packages/server/src/adapter.mjs packages/server/src/index.ts packages/server/src/server.ts packages/server/src/base.ts packages/server/src/routes packages/server/src/lib/db.ts packages/server/schema.sql qoder/README.md`.
> Compare changed files with Current state. Plan 003 is an expected prerequisite:
> record its new contract/constants, but STOP on unexplained behavioural drift.

## Status

- **Priority**: P2
- **Effort**: M
- **Risk**: MED
- **Depends on**: plans/003-tighten-server-input-contracts.md
- **Category**: security
- **Planned at**: commit `20339ff`, 2026-11-10

## Why this matters

A caller can rotate its chosen `clientId` to bypass personal AI limits, leaving
only the shared daily budget; exhausting that budget disables AI for everyone.
The deployed gateway's trustworthy headers and the database's actual access
policies are not established by the source. This investigation supplies facts
and a bounded follow-up recommendation without putting production at risk.
The game stays anonymous: introducing accounts or login is not an option.

## Current state

- `packages/server/src/lib/limit.ts:6-20` keys daily usage by caller ID and kind,
  then checks a global bucket. There is no address or run-progress check:

  ```ts
  export function usageKey(clientId: string, kind: AiKind, day = dayAt()): string {
    return `${day}:${kind}:${clientId}`;
  }
  // ... globalUsageKey returns `${day}:global`
  export async function allowAi(db: Db, clientId: string, kind: AiKind): Promise<boolean> {
    const day = dayAt();
    const personal = await bump(db, "ai_usage", usageKey(clientId, kind, day));
    if (personal === null || personal > AI_LIMITS.daily[kind]) return false;
    const global = await bump(db, "ai_usage", globalUsageKey(day));
    return global !== null && global <= AI_LIMITS.daily.global;
  }
  ```

- `packages/server/src/shared.ts:63-71` defines `AI_LIMITS`, including
  `daily: { semester: 16, chat: 40, bio: 6, global: 4000 }`.
  `packages/server/src/lib/db.ts:45-47` defines the day using UTC+8;
  `bump` below it uses bounded compare-and-set retries, not an authentication check.
- `packages/server/src/routes/ai.ts:47` accepts both IDs as UUIDs. Its semester
  input at lines 159-160 accepts `sem` 1–7; chat at lines 187-200 has history and
  `last` but no explicit turn; all three handlers pass only `clientId` to
  `allowAi` (lines 165, 204, 247). UUID validation is not proof of identity or play.
- `packages/server/src/routes/desk.ts:34-66` deduplicates posts by `runId` only;
  it has no aggregate posting cap. Its like handler at lines 67-86 has no caller
  identity/dedupe. `packages/server/src/routes/stats.ts:17-44` accepts `daily`
  from the client and uses it to choose daily-stat buckets. Record these as
  residual abuse surfaces; do not fix them in this investigation.
- `packages/server/schema.sql:1-30` declares exactly four tables in `app`:
  `runs`, `ending_stats`, `desk_messages`, `ai_usage`. It has primary keys,
  NOT NULL/defaults and two indexes, but no RLS, GRANT/REVOKE, or CHECK statements.
  That absence does **not** establish the live database's grants or policies.
- `packages/server/src/adapter.mjs:13-17` reads `x-instance-id` and the environment
  variable names `SUPABASE_URL` / `SUPABASE_ANON_KEY`. Lines 41-46 use the **anon**
  credential for outgoing database requests:

  ```js
  const headers = new Headers(outgoing.headers);
  headers.delete("x-qsites-origin");
  headers.delete("cookie");
  headers.set("x-instance-id", tenant);
  headers.set("apikey", anonKey);
  headers.set("authorization", `Bearer ${anonKey}`);
  ```

  Lines 60-63 copy incoming headers and strip `x-instance-id`, `x-qsites-origin`,
  `authorization`, and `cookie` before calling the application. Neither a header
  name in this adapter nor its presence in a request proves trustworthy provenance.
  The function does **not** currently use a privileged server credential: an
  anon-denying policy could break it unless a separate credential cutover is designed.
- `packages/server/src/index.ts:9-15` wires `serveSite` to `handle` with an injected
  database. `packages/server/src/server.ts:20-23` passes `db`, `env`, `llm` into
  oRPC context; `packages/server/src/base.ts:6-10` has no request/header identity.
  A later address-based implementation would need deliberate context plumbing.
- `qoder/README.md:1-26` documents login and operation discovery, **not** gateway
  headers or RLS guarantees. It provides these non-mutating discovery commands:

  ```text
  sites operations               List the available operations catalog
  sites describe <operation>     Show one operation's input JSON Schema
  ```

- Test convention: `packages/server/src/__tests__/ai.test.ts:1-9` imports
  `describe`, `expect`, `test` from `vite-plus/test` and uses `createMemoryDb`.
  Lines 154-166 already check personal/global blocking with seeded counters.
  `packages/server/src/lib/db.memory.ts` is in-memory only; it cannot prove RLS.
  `AGENTS.md` requires vite-plus tooling. No UI or player-facing Chinese changes
  are needed, so frontend/copy skills are not relevant to this task.

## Commands you will need

Run from the repository root. Do not install dependencies or invoke deployment.

| Purpose | Command | Expected on success |
|---|---|---|
| Read evidence | `cat <explicit non-secret source path>` | Source matches the excerpts or documented plan-003 drift |
| Gateway operation discovery | `./qoder/qoderclicn sites operations` | Operation names/docs only; no mutation |
| Inspect a discovered operation | `./qoder/qoderclicn sites describe <operation>` | Input schema only; never invoke credential/secret retrieval |
| Existing server tests | `pnpm server:test` | Baseline at planning: 4 files, 37 tests pass |
| Optional new tests | `pnpm --filter @relife/server exec vp test run src/__tests__/limit.test.ts` | Three characterization tests pass; no network/model calls |
| Check output scope | `git diff --name-only; git ls-files --others --exclude-standard` | No newly changed files outside Scope; preserve pre-existing work |

The optional focused command uses the same vite-plus runner as the verified
`pnpm server:test` command. Do not run builds, formatters, full web tests, or
unrelated lint suites for this findings-only task.

## Scope

**In scope** (only these may be modified by the executor):
- `plans/013-findings.md` — required new findings note, including SQL proposals.
- `packages/server/src/__tests__/limit.test.ts` — optional new characterization tests.
- `plans/README.md` — this row's status only, unless dispatcher-owned.

**Read-only evidence**: the exact source/schema/Qoder paths in the drift check,
`packages/server/src/lib/db.memory.ts`, and existing server tests.

**Out of scope**: all production source, schema/policies, credentials, deployment
settings, account design, client behavior, and unrelated documentation. Do not
commit temporary logging code. Do not deploy, run load tests, call production AI,
probe direct writes with an anon key, or print/read environment or credential files.

## Git workflow

- Branch: `advisor/013-investigate-quota-key-and-db-policies`.
- Preserve unrelated work; no reset, stash, cleanup, or secrets in commits.
- Commit the findings and optional tests by logical unit; short lowercase message,
  for example `document quota and policy findings`.
- Do not push or open a PR unless the operator instructs it.

## Steps

### Step 1: Record the safe evidence and operator hand-off

Read the named source files and confirm plan 003 has landed. Create the findings
note with headings: `Evidence and limitations`, `Request header names`, `Table
access`, `Recommendation`, `Proposed SQL — NOT APPLIED`, `Operator questions`.
Label every fact as source-observed, operator-confirmed (with date/environment),
or unknown. Do not mistake the local reference adapter for deployed proof.

Ask the operator these exact questions without requesting credential values:
1. "Can you access this site's platform console and provide sanitized, read-only
   gateway and database metadata? Do not provide tokens, keys, URLs containing
   credentials, tenant IDs, header values, row data, or raw logs."
2. "Which client-address header, if any, does the gateway set, and does it remove
   or overwrite caller-supplied copies? Please provide the documentation URL,
   header name, and proxy-chain/normalization rules, never its value."
3. "For app.runs, app.ending_stats, app.desk_messages, and app.ai_usage, which
   database roles can SELECT/INSERT/UPDATE/DELETE, is RLS enabled/forced, and
   which policy commands/role scopes allow those operations? Is app exposed by
   the public data API, and does the API require a gateway-only tenant binding?"
4. "Does the deployed function really use anon, as this adapter does, or a
   platform-scoped server role? Is there a supported server-only credential/role
   that can access these tables after anon is denied? Return role/capability
   names and yes/no answers only, never a credential."

If console access is unavailable to the executor, finish the local evidence and
question list, mark the findings blocked, and STOP. Do not try saved sessions,
credential files, login, or alternative credential acquisition.

**Verify**: `git diff --name-only; git ls-files --others --exclude-standard` → only
allowed investigation outputs are newly changed; the findings contain all four questions.

### Step 2: Establish gateway header provenance without collecting values

Start from `qoder/README.md` and the operations/describe commands above; follow
only documented, read-only metadata links. The README itself supplies no header
contract. Never infer that `x-forwarded-for`, `forwarded`, or any guessed header
is available/trustworthy. Record names seen before the adapter and names retained
by it separately, with docs source and whether spoofed copies are overwritten.

Only if the operator explicitly allows a disposable local/preview observation,
ask them to log `JSON.stringify([...request.headers.keys()].sort())` at the adapter
boundary. Use one harmless preview request with no AI/DB route. Log names only:
no values, request object, URL, body, environment, or raw error. No production
logging, deployment by the executor, or committed instrumentation. Local evidence
cannot establish deployed gateway behavior; mark that limitation explicitly.
If preview needs deployment/credentials, hand it off; do not perform it yourself.

**Verify**: `cat plans/013-findings.md` → the header section contains names only,
source/environment, overwrite guarantees or unknown, and no address/header values.

### Step 3: Obtain read-only database permission facts from the operator

Give the following query to the operator to run in the console, not in the app.
It reads catalog metadata only. Never request table contents, `pg_authid`, secret
settings, connection strings, or full console exports. Ask for relevant API/server
role rows and sanitized metadata only. Missing roles/tables are unknown, not deny.

```sql
SELECT n.nspname AS schema_name, c.relname AS table_name,
       c.relrowsecurity AS rls_enabled, c.relforcerowsecurity AS rls_forced,
       pg_get_userbyid(c.relowner) AS owner_role,
       r.rolname AS role_name, r.rolsuper, r.rolbypassrls,
       has_schema_privilege(r.oid, n.oid, 'USAGE') AS schema_usage,
       has_table_privilege(r.oid, c.oid, 'SELECT') AS can_select,
       has_table_privilege(r.oid, c.oid, 'INSERT') AS can_insert,
       has_table_privilege(r.oid, c.oid, 'UPDATE') AS can_update,
       has_table_privilege(r.oid, c.oid, 'DELETE') AS can_delete
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
CROSS JOIN pg_roles r
WHERE n.nspname = 'app' AND c.relkind IN ('r', 'p')
  AND c.relname IN ('runs', 'ending_stats', 'desk_messages', 'ai_usage')
ORDER BY c.relname, r.rolname;

SELECT schemaname, tablename, policyname, permissive, roles, cmd
FROM pg_policies
WHERE schemaname = 'app'
  AND tablename IN ('runs', 'ending_stats', 'desk_messages', 'ai_usage')
ORDER BY tablename, policyname;
```

Ask the operator to summarize policy conditions without exporting expressions
that might contain sensitive literals. Table privileges include inherited/PUBLIC
grants but do not prove row access: combine them with RLS, policy conditions,
column-level grants if relevant, owner/BYPASSRLS, API schema exposure and tenant
binding. Record each table separately, with role operation lists and whether
access is denied, conditional, unrestricted, or unknown. Do not claim no public
access merely because a grant row is absent. No write/probe requests are allowed.

**Verify**: `cat plans/013-findings.md` → `Table access` has all four table names,
RLS enabled/forced, read/write roles, evidence date/source, and any unknowns;
no secret/row values or unperformed access claims appear.

### Step 4: Select the recommendation and write unapplied SQL

Include this settled decision table and explicitly select its supported rows.
Unknown is not "no": if evidence is unavailable, list the operator question and
conditional recommendation without inventing a result.

| Evidence | Required recommendation for a later implementation |
|---|---|
| Platform-set, non-spoofable client-address header exists | Hash its normalized address on the server; enforce an address-hash quota alongside the existing `clientId` quota and global cap. A hash-plus-client composite alone still permits rotation, so the address bucket must survive `clientId` changes. Document shared-network/privacy tradeoffs. |
| No trustworthy client-address header exists | Keep `clientId`; bind AI usage to progress: one `ai.semester` per `(runId, sem)`, at most three `ai.chat` rounds per `(runId, sem, turn)`, one `ai.bio` per `runId`; retain the global cap. |
| Tables are writable with the public anon key | Recommend deny-anon RLS and all access through a server-only credential; include the proposal below but apply nothing. |
| Tables are not anon-writable | Record actual read exposure and policies; do not propose an unnecessary live policy migration. |

The progress branch caps cost per fabricated run, not per person: attackers can
still fabricate run IDs. It needs server-persisted usage/progress and explicit
chat turn context (currently missing), not trust in client history/`last` alone.
The regular run has eight semesters and three turns each; keep the current
semester API's 1–7 range unless a separate approved contract changes it.

For anon-write exposure include these **proposed, NOT APPLIED** statements.
They assume verified `anon`, `authenticated`, and server-only `service_role`
roles exist and that `service_role` bypasses RLS. If names/capabilities differ,
replace them only with operator-confirmed names, or mark the proposal blocked.

```sql
ALTER TABLE app.runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.ending_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.desk_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.ai_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.runs FORCE ROW LEVEL SECURITY;
ALTER TABLE app.ending_stats FORCE ROW LEVEL SECURITY;
ALTER TABLE app.desk_messages FORCE ROW LEVEL SECURITY;
ALTER TABLE app.ai_usage FORCE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE app.runs, app.ending_stats,
  app.desk_messages, app.ai_usage FROM PUBLIC, anon, authenticated;
CREATE POLICY deny_public_clients ON app.runs AS RESTRICTIVE
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY deny_public_clients ON app.ending_stats AS RESTRICTIVE
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY deny_public_clients ON app.desk_messages AS RESTRICTIVE
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY deny_public_clients ON app.ai_usage AS RESTRICTIVE
  FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
GRANT USAGE ON SCHEMA app TO service_role;
GRANT SELECT, INSERT, UPDATE ON TABLE app.runs, app.ending_stats,
  app.desk_messages, app.ai_usage TO service_role;
```

Restrictive policies prevent permissive policies from reopening ordinary anon
access. A bypass/owner role or writable views/security-definer endpoints require
separate operator review; do not claim these statements close every alternate
path. Check existing policy-name collisions in the metadata before proposing
names. Crucially, list a server-credential cutover as a prerequisite: applying
these policies to today's anon-backed adapter would disable function DB access.
Never execute even part of this SQL, including in preview, under this plan.

**Verify**: `cat plans/013-findings.md` → recommendation cites evidence, preserves
anonymous play, includes both decision branches, marks SQL NOT APPLIED, and names
the current anon-adapter prerequisite and remaining abuse surfaces.

### Step 5: Optionally characterize the limiter and finalize the note

Tests are optional; omit them rather than changing production code to enable them.
If added, use `createMemoryDb`, `allowAi`, `usageKey`, `globalUsageKey`, `AI_LIMITS`
and vite-plus assertions in `packages/server/src/__tests__/limit.test.ts`.
Seed counters instead of issuing thousands of calls. Use a fixed test clock and
restore it after each test so UTC+8 midnight cannot make keys inconsistent.
Document that passing tests describe a weakness, not the desired future policy.
Finish any blocked findings with exact unanswered operator questions. Update the
index row to BLOCKED if console evidence is unavailable, otherwise DONE only when
the required evidence and recommendation are present.

**Verify**: if tests were added, run the focused command then `pnpm server:test`
→ all pass without network access. In either case run the output-scope command
→ only Scope outputs changed; no temporary logging remains in the working tree.

## Test plan

No tests or requests against production. Existing server tests are sufficient
patterns; memory DB tests cannot validate gateway provenance or deployed RLS.
Optional characterization tests (three, seeded in a fresh DB each time):
- At `AI_LIMITS.daily.semester`, the same client is denied; a second client is
  allowed while the global bucket is below its cap.
- Several different client IDs each pass with the same otherwise unused run
  context; personal keys differ, but they increment one shared global counter.
- At `AI_LIMITS.daily.global`, even a fresh client is denied.
Use constants, not copied `16`/`4000` literals. No real LLM configuration is needed.
If no tests are written, report "not run; findings-only investigation" honestly.

## Done criteria

- [ ] `plans/013-findings.md` exists with all six required headings.
- [ ] Header evidence lists names only, provenance, and any unresolved trust gap.
- [ ] Every schema table has an RLS and role/read/write entry, with metadata evidence.
- [ ] A decision-table recommendation is selected from evidence; no guessed facts.
- [ ] Anon-write findings include exact unapplied SQL and server-role prerequisites.
- [ ] If access is unavailable, mark BLOCKED with exact operator questions instead
      of claiming the above platform-evidence criteria are complete.
- [ ] Optional tests, if added, pass the focused command and `pnpm server:test`.
- [ ] Output-scope command reports no new production/schema/logging changes.
- [ ] Index row is updated, or dispatcher ownership is explicitly recorded.

## STOP conditions

Stop and report; first save safe local findings/questions when possible:
- Any step would require reading or printing a secret value, including a public
  anon key, JWT, tenant identifier, credential URL, environment dump or header value.
- The platform console is inaccessible to the executor: deliver questions and stop.
- A proposed observation requires production logging, deployment, live AI traffic,
  write probes, load, policy application or undocumented credential acquisition.
- Source behavior differs beyond the documented plan-003 input-contract changes.
- Metadata/documentation is insufficient to establish trust or permissions; leave
  those facts unknown and hand off exact questions rather than probing production.
- A verification fails twice, or completing it requires an out-of-scope change.

## Maintenance notes

Keep the findings dated and environment-specific; gateway headers and database
policies can drift independently of this schema file. A reviewer should insist
on overwrite/proxy guarantees, not merely an address-like header name, and should
check anon grants and effective RLS together. Later hardening must coordinate the
server credential cutover before deny-anon policies, preserve anonymous play,
and replace characterization tests only when their documented behavior changes.
Desk abuse and client-asserted daily stats remain known follow-up concerns; this
investigation does not silently add dedupe, caps, validation or authentication.
