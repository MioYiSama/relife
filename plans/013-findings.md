# Plan 013 findings: quota identity and database policies

Status: **BLOCKED — effective database permissions and gateway provenance are unavailable through the discovered read-only CLI metadata.**

Evidence date: 2026-11-11. Environment: local working tree compared with `20339ff`, plus read-only platform metadata for the owned site displayed as `relife`. No production behavior was changed.

## Evidence and limitations

- **Source-observed:** The required drift checks used `git diff 20339ff -- <scoped paths>` (including uncommitted prerequisite changes). The only changed production evidence paths were `shared.ts` and `routes/{ai,desk,stats}.ts`; their changes match plan 003. No unexplained limiter, adapter, context, database-helper, or schema drift was found in that comparison.
- **Source-observed:** Plan 003 replaced the ending regex/blanket desk constants with finite `ENDING_IDS`, `MAJOR_IDS`, `DESK_WORD_COUNTS` and ordered `DESK_TEMPLATE_SLOTS`. Desk input now checks the template's exact slots and per-kind indices. `BRIEF_LIMITS` and `BIO_LIMITS` define shared string/collection bounds (including the 2,000-unit serialized brief limit and 30 biography log entries); AI routes import extracted `briefSchema`/`bioSchema`. Chat reply output now uses `clip(80)` followed by a nonempty check. These are bounded-input/output contracts, not identity or progress authentication.
- **Source-observed:** `packages/server/src/lib/limit.ts` keys personal usage by UTC+8 day, AI kind and caller-selected `clientId`. `allowAi` accepts no run, semester, turn or request/address identity. It bumps the personal counter first, denies if that increment fails/exceeds its limit, then bumps the shared global counter. It does not roll back either increment after denial or later model failure. `AI_LIMITS.daily` remains semester 16, chat 40, bio 6, global 4,000. Rotating the caller-selected ID changes personal buckets, not the shared global bucket; this follows from source inspection, not a live abuse test.
- **Source-observed:** `lib/db.ts` derives the day using UTC+8 and uses at most four compare-and-set attempts in `bump`. Concurrency control is not authentication.
- **Source-observed:** All three AI handlers validate `clientId` and `runId` as UUIDs but pass only `clientId` to `allowAi`. The semester endpoint accepts semesters 1–7. Chat accepts history, message, and `last`, but no explicit turn. UUID shape, bounded briefs, history and `last` do not prove ownership or play progress.
- **Source-observed:** `index.ts` wires the reference adapter to `handle` with an injected database. `server.ts`/`base.ts` expose only `db`, `env`, and optional `llm` in RPC context; no request-header/address identity is plumbed into the limiter.
- **Source-observed:** `schema.sql` declares `app.runs`, `app.ending_stats`, `app.desk_messages`, and `app.ai_usage`, with primary keys, defaults/NOT NULL and two additional indexes. It contains no RLS, GRANT/REVOKE or CHECK statements. This is not evidence of deployed policies or grants.
- **Source-observed:** `qoder/README.md` documents operation discovery, not gateway/header or RLS guarantees. After explicit dispatcher authorization to use the existing local login, `sites operations`, `sites describe get_database_schema`, `sites describe get_site`, `sites describe list_sites`, and `sites list` succeeded. No login or credential-file access was performed.
- **Source-observed (platform metadata):** `get_site` with only backend/functions included reports `database_access_model` = `legacy`, an active edge function with `database_access` = `read_write`, and database/functions/storage capabilities. These are platform capability labels, not proof of the function's database role or public access rights. No secrets section was requested.
- **Source-observed (platform metadata):** Non-refreshing `get_database_schema` returned the four expected table names. Separate reads for each table returned name, columns, indexes and foreign keys, but no role/grant/RLS/policy fields. The catalog reports `status` = `ready`, `observed_at` = `2026-11-10T06:51:26.356351Z`, and `stale` = `true`. This cached structural snapshot cannot establish current effective access. No refresh or other mutation was requested.
- **Source-observed:** The discovered operation catalog exposes no dedicated gateway-header, effective-grant, RLS or arbitrary read-only SQL operation. `query_database_rows` is documented for business rows, not catalog SQL, and was not invoked. Function logs, migration retrieval/creation/application, storage, AI, direct data-API requests and write probes were not used.
- **Unknown:** Current deployed gateway trust rules; effective table/column permissions and policies; API schema exposure/tenant binding; the deployed function's actual role and a supported server-only replacement. No operator-confirmed gateway/database facts were supplied. No operator-confirmed facts are claimed in this note.
- **Source-observed (scope):** Only this findings note is authored by this investigation. Optional characterization tests were omitted; tests were **not run; findings-only investigation**. Other agents' existing/concurrent changes are preserved. The dispatcher owns `plans/README.md`; this executor does not edit its status row.

## Request header names

**Source-observed, local reference adapter only:** The following are header names referenced by `packages/server/src/adapter.mjs`, not captured header values or an observed deployed request.

| Boundary | Names | Observed source behavior | Deployed provenance / overwrite guarantee |
|---|---|---|---|
| Incoming request before adapter | `x-instance-id` | Read and UUID-checked to select the database tenant routing context | **Unknown:** the check proves shape, not gateway provenance or caller-spoof resistance |
| Incoming request copied into application | `x-instance-id`, `x-qsites-origin`, `authorization`, `cookie` | Explicitly removed from the copied application request headers | **Unknown** before adapter; source establishes only local stripping |
| Other incoming names retained by adapter | No enumerated allowlist | Other names already present are copied unchanged | **Unknown:** no actual request names were captured, and retention does not establish trust |
| Outgoing database request | `x-qsites-origin`, `cookie` | Removed | Source-observed only |
| Outgoing database request | `x-instance-id`, `apikey`, `authorization` | Set/overwritten by the adapter | Source-observed local overwrite only; the tenant input's provenance remains unknown |

**Unknown:** No trustworthy client-address header name has been established. The operation catalog and inspected site metadata supply neither a header contract nor documentation of caller-supplied-copy removal, proxy-chain selection, address normalization, or gateway enforcement. No preview observation was authorized or performed, and no logging code was added. Local source cannot prove the deployed boundary. Operator question 2 is required before choosing an address-based identity.

## Table access

**Source-observed:** Evidence for every row below is the local `schema.sql` plus the non-refreshing CLI structural catalog read on 2026-11-11 (cached observation timestamp above). No permission metadata was returned. `read_write` on a function capability must not be interpreted as an anon grant, a row policy, or a successful access test.

| Table | RLS enabled / forced | SELECT roles | INSERT / UPDATE / DELETE roles | Effective public/API access |
|---|---|---|---|---|
| `app.runs` | **Unknown / unknown** | **Unknown**, including anon/server roles | **Unknown / unknown / unknown** | **Unknown**; no deny/conditional/unrestricted conclusion |
| `app.ending_stats` | **Unknown / unknown** | **Unknown**, including anon/server roles | **Unknown / unknown / unknown** | **Unknown**; no deny/conditional/unrestricted conclusion |
| `app.desk_messages` | **Unknown / unknown** | **Unknown**, including anon/server roles | **Unknown / unknown / unknown** | **Unknown**; no deny/conditional/unrestricted conclusion |
| `app.ai_usage` | **Unknown / unknown** | **Unknown**, including anon/server roles | **Unknown / unknown / unknown** | **Unknown**; no deny/conditional/unrestricted conclusion |

**Unknown for all four tables:** Owner, owner/BYPASSRLS/superuser effects, schema USAGE, inherited/PUBLIC and column grants, policy role/command scopes and conditions, writable views/security-definer paths, public API exposure of `app`, and whether a gateway-only tenant binding is mandatory. Missing metadata is not denial. No table contents, credentials, tenant identifiers or raw logs were requested or recorded.

**Operator hand-off, NOT EXECUTED:** Run these catalog-only queries in the platform console, not in the app. Return only relevant API/server-role rows and sanitized metadata, not a full console export. Summarize policy conditions without exporting expressions that might contain sensitive literals. Assess column grants if relevant, then combine privileges with RLS, conditions, ownership/BYPASSRLS, API exposure and tenant binding; table grants alone do not prove row access.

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

## Recommendation

**Evidence-based selection:** Neither gateway yes/no row nor anon-write yes/no row is presently supported. Keep deployed behavior unchanged, preserve anonymous play, retain existing personal/global caps, and obtain operator questions 1–4 before selecting a later implementation. In particular, unknown header trust is not evidence that no trustworthy header exists, and absent policy fields are not evidence of public writes or their denial.

The settled conditional decision table is:

| Evidence | Required recommendation for a later implementation | Current selection |
|---|---|---|
| Platform-set, non-spoofable client-address header exists | Hash its normalized address on the server; enforce an address-hash quota alongside existing `clientId` and global quotas. A hash-plus-client composite alone still permits rotation: the independent address bucket must survive `clientId` changes. | **Unknown; conditional only.** Require documented overwrite/proxy-chain/normalization guarantees and deliberate request-context plumbing. |
| No trustworthy client-address header exists | Keep `clientId`; bind AI usage to progress: one `ai.semester` per `(runId, sem)`, at most three `ai.chat` rounds per `(runId, sem, turn)`, one `ai.bio` per `runId`; retain the global cap. | **Unknown; conditional only.** Absence must be established rather than inferred from this CLI. |
| Tables are writable with the public anon key | Recommend deny-anon RLS and all access through a server-only credential; use the conditional unapplied proposal below only after role/policy verification and credential cutover. | **Unknown; migration blocked.** No public write probe was made. |
| Tables are not anon-writable | Record actual read exposure and policies; do not propose an unnecessary live policy migration. | **Unknown; conditional only.** Require effective permission evidence per table. |

**Conditional design constraints:** Address buckets can penalize players sharing a network and can misidentify changing proxy/mobile addresses. Hashing is pseudonymization, not proof of a person; define normalization, server-held hashing secret, retention and privacy handling before implementation, without introducing accounts or login.

**Conditional progress branch:** Progress caps cost per fabricated run, not per person: fabricated run IDs remain possible. Enforcement needs server-persisted usage/progress and explicit chat turn context, not client history or `last` alone. As specified in plan 013, a regular run has eight semesters and three turns each; preserve the current semester API's 1–7 range unless a separate approved contract changes it. Do not silently expand it to eight.

**Source-observed prerequisite:** The local adapter reads the configured anon credential and sets it on outgoing database requests. Denying anon without a coordinated server-only credential/role cutover would disable this reference function's database access. The CLI's `legacy` / `read_write` labels do not establish a deployed replacement role. Obtain operator question 4 before any policy change.

**Source-observed residual abuse surfaces:** `desk.post` deduplicates only by `runId`, with no aggregate posting cap; its like handler accepts only a message ID and has no caller identity/dedupe. `stats.submit` still trusts the client's `daily` boolean when choosing daily buckets, and arbitrary valid run IDs remain possible. Plan 003's finite enums/slot bounds do not resolve these surfaces. This investigation adds no dedupe, caps, validation, authentication, accounts or login.

## Proposed SQL — NOT APPLIED

**Conditional proposal; BLOCKED, NOT APPLIED anywhere.** Use only if operator metadata establishes public anon-write exposure. The assumed roles `anon`, `authenticated`, and server-only `service_role`, and the latter's RLS-bypass capability, are **unknown** in this environment. The existing `deny_public_clients` policy names/collisions are also **unknown**. Verify these first; use different names/capabilities only when operator-confirmed. This is not a recommendation to migrate merely because metadata is missing.

**Prerequisite:** Design and verify the supported server-only credential cutover before denying today's anon-backed adapter access. Have the operator review owner/BYPASSRLS behavior, inherited/column grants, existing permissive policies, writable views/security-definer endpoints, API schema exposure and tenant isolation. The following statements alone do not close every alternate path.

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

**Conditional rationale:** Restrictive false policies prevent permissive policies from reopening ordinary anon/authenticated access. They do not constrain bypass roles, and owner/view/security-definer behavior needs the separate review above. None of this SQL, including the catalog hand-off queries, was executed by this investigation.

## Operator questions

**Unknown / unanswered:** The following exact questions are the operator hand-off. Provide dated, environment-specific, sanitized answers only; do not send credentials or raw data.

1. "Can you access this site's platform console and provide sanitized, read-only gateway and database metadata? Do not provide tokens, keys, URLs containing credentials, tenant IDs, header values, row data, or raw logs."
2. "Which client-address header, if any, does the gateway set, and does it remove or overwrite caller-supplied copies? Please provide the documentation URL, header name, and proxy-chain/normalization rules, never its value."
3. "For app.runs, app.ending_stats, app.desk_messages, and app.ai_usage, which database roles can SELECT/INSERT/UPDATE/DELETE, is RLS enabled/forced, and which policy commands/role scopes allow those operations? Is app exposed by the public data API, and does the API require a gateway-only tenant binding?"
4. "Does the deployed function really use anon, as this adapter does, or a platform-scoped server role? Is there a supported server-only credential/role that can access these tables after anon is denied? Return role/capability names and yes/no answers only, never a credential."

**Blocked hand-off:** The authorized read-only CLI was usable, but its available structural/capability metadata cannot answer these questions. No console access or additional sanitized operator metadata was supplied. Stop here rather than use logs, probe row access, retrieve secrets, refresh/mutate the catalog, deploy instrumentation or infer missing permissions. The dispatcher should mark plan 013 BLOCKED in the index until the required evidence is supplied.
