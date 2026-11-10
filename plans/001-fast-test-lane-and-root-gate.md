# Plan 001: Make routine tests fast and expose root verification gates

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in "STOP conditions" occurs, stop and report; do not
> improvise. When done, update the status row for this plan in
> `plans/README.md` — unless a reviewer dispatched you and told you they
> maintain the index. Read this plan completely before editing.
>
> **Drift check (run first)**:
> `git diff --stat 20339ff..HEAD -- package.json packages/web/package.json packages/web/src/game/__tests__/sim.test.ts vite.config.ts`
> If any in-scope file changed, compare the excerpts below with live code.
> A mismatch is a STOP condition. Also inspect `git status --short` and preserve
> unrelated working-tree changes; do not reset or overwrite them.

## Status

- **Priority**: P1
- **Effort**: S
- **Risk**: LOW
- **Depends on**: none
- **Category**: dx
- **Planned at**: commit `20339ff`, 2026-11-10

## Why this matters

The web suite currently pays for 12,000 complete simulated lives on every run:
328 tests take about 214–215 seconds, while the other 322 tests take about
0.33 seconds in the measured baseline. Make that expensive balance check
explicitly opt-in without weakening its coverage. Add predictable root test
and check commands, and repair the stale formatter exclusion so the check
gate works without reformatting the intentionally excluded product spec.

## Current state

- `packages/web/src/game/__tests__/sim.test.ts` is the existing balance
  regression suite. It imports `beforeAll`, `describe`, `expect`, and `test`
  from `"vite-plus/test"` at line 1. Its six tests share the expensive hook.
- The run count and policy list are at
  `packages/web/src/game/__tests__/sim.test.ts:9–11`:

  ```ts
  const RUNS = 4000;
  const POLICIES: Policy[] = ["random", "grinder", "slacker"];
  const META: MetaSnapshot = { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 };
  ```

- The suite is unconditional at
  `packages/web/src/game/__tests__/sim.test.ts:23–28`:

  ```ts
  const simulations = {} as Record<Policy, Simulation>;

  describe("M3.4: real-action policy simulations", () => {
    beforeAll(() => {
      for (const policy of POLICIES) {
        const result: Simulation = {
  ```

  The nested loop runs `RUNS` complete lives per policy. The hook calls
  `playUntil(newRun(seed, META, { daily: false, aiEnabled: false }), policy,
  "ending")`, records outcomes, and feeds the existing six assertions.
  Skipping the entire suite prevents the hook from running; guarding only
  individual assertions would not accomplish the intended fast lane.
- `packages/web/package.json:6–12` defines package-local commands:

  ```json
  "scripts": {
    "dev": "vp dev",
    "build": "vp build",
    "test": "vp test run",
    "stickers": "node scripts/stickers.ts",
    "art": "node scripts/art.ts"
  }
  ```

- `package.json:4–11` forwards commands with the existing `vpr -C` convention.
  There is no root `test`, `test:all`, `check`, or `web:test:sim`:

  ```json
  "scripts": {
    "server:dev": "vpr -C packages/server dev",
    "server:build": "vpr -C packages/server build",
    "web:dev": "vpr -C packages/web dev",
    "web:build": "vpr -C packages/web build",
    "web:test": "vpr -C packages/web test",
    "server:test": "vpr -C packages/server test"
  }
  ```

- `vite.config.ts:3–10` contains the stale shared ignore entry:

  ```ts
  const ignorePatterns = [
    ".agents",
    "packages/web/src/routeTree.gen.ts",
    "packages/web/src/assets/stickers.svg",
    "packages/web/src/content/stickers.gen.ts",
    "DESIGN.md",
    "RE_LIFE_PLAN.md",
  ];
  ```

  Both `lint.ignorePatterns` and `fmt.ignorePatterns` use this array.
  Lint has `typeAware: true` and `typeCheck: true`; formatting enables import,
  package-JSON, and Tailwind sorting. The spec now exists at
  `docs/RE_LIFE_PLAN_01.md`, and the verified format-check baseline reports
  only that file. Lint's verified baseline is exit 0 with 59 warnings and
  zero errors.
- `AGENTS.md` says, "Use [vite-plus](https://viteplus.dev/llms-full.txt)
  whenever possible." Keep `vp`/`vpr`; do not add a second test tool.
- API availability was confirmed by reading installed dependencies:
  `node_modules/vite-plus/dist/test/index.d.ts` and `index.js` re-export
  `vitest`; installed Vitest 5.1.0 declares `describe: SuiteAPI` and
  `SuiteAPI.runIf(condition)`. Its suite implementation returns the ordinary
  suite for a truthy condition and the skipped suite otherwise. Keep imports
  from `"vite-plus/test"`; no new dependency or direct Vitest import is needed.

## Commands you will need

Run from the repository root. Existing commands and baseline counts below
were verified during recon; commands marked "new" become available in step 2.
Do not install dependencies or change the lockfile for this task.

| Purpose | Command | Expected on success |
|---------|---------|---------------------|
| Check gated suite only | `env -u RELIFE_SIM pnpm --filter @relife/web exec vp test run src/game/__tests__/sim.test.ts` | 6 skipped; no simulation tables; exit 0 |
| Routine web suite | `env -u RELIFE_SIM pnpm web:test` | 322 passed, 6 skipped; under approximately 5 s |
| Simulation only (new) | `pnpm web:test:sim` | 6 passed; approximately 215 s |
| Root test gate (new) | `env -u RELIFE_SIM pnpm test` | exit 0; fast web suite and 37 server tests pass |
| Full test gate (new) | `env -u RELIFE_SIM pnpm test:all` | root test gate, then all 6 simulation tests pass |
| Type-aware lint | `pnpm exec vp lint` | exit 0; no errors; existing warnings allowed |
| Root quality gate (new) | `pnpm check` | exit 0; warnings allowed, no failures |
| Standalone format gate | `pnpm exec vp fmt --check` | exit 0 after the ignore fix |
| Format only changed files | `pnpm exec vp fmt package.json packages/web/package.json packages/web/src/game/__tests__/sim.test.ts vite.config.ts` | exit 0; no unrelated files formatted |

`env -u RELIFE_SIM` makes default-lane checks reliable even if the shell already
exports `RELIFE_SIM=1`. The new simulation script explicitly sets the variable
inside the package command. Timing is approximate and machine-dependent;
counts, exit codes, and whether the simulation hook executes are mandatory.

## Scope

**In scope** (the only implementation files to modify):

- `packages/web/src/game/__tests__/sim.test.ts` — gate its outer suite only.
- `packages/web/package.json` — add `test:sim` only.
- `package.json` — add four root scripts only.
- `vite.config.ts` — replace the stale ignore path only.

**Out of scope**:

- `AGENTS.md` and the root `README.md`; plan 009 owns onboarding docs. (The one
  allowed exception outside the four files is this plan's status row in
  `plans/README.md`.)
- `docs/RE_LIFE_PLAN_01.md`; it remains intentionally unformatted.
- Any simulation hook, policy, seed, timeout, run count, assertion, or threshold.
- Engine, bot, balance, content, server implementation, dependencies, lockfile,
  package manager configuration, new test files, and CI workflows.
- Unrelated lint warnings or formatting findings; report rather than fix them.

## Git workflow

- Create branch `advisor/001-fast-test-lane-and-root-gate`.
- Commit per step or logical unit. Use short lowercase messages, matching
  existing messages such as `complete the plan` and `refine`; for example,
  `make balance simulations opt in` and `add root verification gates`.
- Do not push or open a PR unless the operator explicitly instructs it.
- Preserve unrelated user changes and stage only the four in-scope files.

## Steps

### Step 1: Gate the complete simulation suite

In `packages/web/src/game/__tests__/sim.test.ts`, replace only the outer call:

```ts
describe.runIf(process.env.RELIFE_SIM === "1")("M3.4: real-action policy simulations", () => {
```

Allow the existing formatter to wrap the call later. Keep its name, callback,
`beforeAll` hook, hook timeout, all six test bodies, `RUNS = 4000`, and the three
policies unchanged. Do not add an exclusion to the normal test script: the
skipped tests must remain visible in its results. Only the exact string
`"1"` opts in; do not introduce additional accepted values.

**Verify**: `env -u RELIFE_SIM pnpm --filter @relife/web exec vp test run src/game/__tests__/sim.test.ts`
→ exit 0, six skipped tests, no simulation tables or long-running hook.
Then `pnpm exec vp lint` → exit 0 with no type errors, including no
`describe.runIf` or `process.env` errors. STOP on either API/type failure.

### Step 2: Add explicit package and root entry points

Add to `packages/web/package.json`'s `scripts` object:

```json
"test:sim": "RELIFE_SIM=1 vp test run src/game/__tests__/sim.test.ts"
```

Add to root `package.json`'s `scripts` object:

```json
"web:test:sim": "vpr -C packages/web test:sim",
"test": "pnpm web:test && pnpm server:test",
"test:all": "pnpm test && pnpm web:test:sim",
"check": "vp check"
```

Keep every existing script and its command string unchanged. Use `&&`, not
`;` or concurrent execution: a failing prerequisite must fail the gate.
Do not add cross-platform env helpers or any other dependencies.

**Verify**: `env -u RELIFE_SIM pnpm test` → exit 0; the web leg reports
322 passed and 6 skipped, and the server leg reports 37 passed. The root
command must actually run both packages, not silently skip either one.

### Step 3: Repair the shared ignore and enable the quality gate

In `vite.config.ts`, replace `"RE_LIFE_PLAN.md"` with
`"docs/RE_LIFE_PLAN_01.md"`. Leave all other ignore entries and all lint/fmt
settings unchanged. Do not format or edit the excluded spec itself.

Run the scoped formatting command from the command table on the four changed
files only. Package script order may change under the existing sorter; command
strings must not change.

**Verify**: `pnpm exec vp fmt --check` → exit 0, followed by `pnpm check`
→ exit 0. Existing warnings are acceptable. If either reports another file or
any failure beyond the stale ignore entry, STOP and report it; do not broaden
scope, disable checks, or fix unrelated findings.

### Step 4: Exercise fast and explicit slow lanes

With the final edits in place, run `time env -u RELIFE_SIM pnpm web:test` and
record counts and elapsed time. Then run `time pnpm web:test:sim` once and
record its counts and elapsed time. Let the slow command finish; approximately
215 seconds is expected, not a hung test. It still executes 3 × 4000 lives.

The aggregate `test:all` command composes the already exercised root `test`
and simulation entry points. Confirm its exact script string in the manifest;
do not spend another simulation run just to duplicate the same acceptance
checks. Operators who want the single-command full gate can use `pnpm test:all`.

**Verify**: `time env -u RELIFE_SIM pnpm web:test` → exit 0, 322 passed,
6 skipped, under approximately 5 s; `time pnpm web:test:sim` → exit 0,
6 passed in approximately 215 s, with simulation tables present.

## Test plan

- Add no new test files or assertions. The existing six simulation tests are
  the regression suite; preserve their statistical coverage and thresholds.
- Default lane: the suite is discovered, all six tests are skipped, and its
  `beforeAll` does not run. The other 322 web tests still execute and pass.
- Opt-in lane: `test:sim` overrides the environment with `RELIFE_SIM=1`, selects
  only `src/game/__tests__/sim.test.ts`, and all six existing tests execute.
- Root lane: `pnpm test` runs web and server tests sequentially, propagating
  failure via `&&`. `test:all` appends the explicit simulation command.
- Static gate: type-aware lint accepts `describe.runIf`; the unchanged
  formatter rules accept the four changed files and ignore the moved spec.
- Save the actual output and elapsed times for handoff. Do not report
  `pnpm test:all` as executed unless you actually chose to run it.

## Done criteria

- [ ] `pnpm web:test` with `RELIFE_SIM` unset exits 0, reports 322 passed and
      6 skipped, and finishes in under approximately 5 s.
- [ ] `pnpm web:test:sim` exits 0, reports 6 passed, and takes about 215 s.
- [ ] `pnpm test` with `RELIFE_SIM` unset exits 0; all 37 server tests pass.
- [ ] `pnpm check` and `pnpm exec vp fmt --check` exit 0; no errors are hidden.
- [ ] The four new root scripts and package `test:sim` match the exact command
      strings specified above; all previous script command strings are intact.
- [ ] `RUNS`, all three policies, seeds, hook timeout, six assertions, and
      their thresholds are unchanged.
- [ ] The stale ignore entry is replaced, not supplemented by broader ignores.
- [ ] Only the four in-scope implementation files were modified; the product
      spec, AGENTS, READMEs, CI, and lockfile are untouched.
- [ ] `plans/README.md` status row for plan 001 updated (or completion reported
      to the reviewer who maintains the index), with actual verification results.

## STOP conditions

Stop and report; do not improvise if:

- Drift changes the relevant excerpts or another edit conflicts with this work.
- `describe.runIf` is unavailable from `vite-plus/test`, the suite cannot be
  skipped as specified, or type-checking fails. Do not substitute another API,
  remove types, switch imports, or upgrade packages.
- `vp check` surfaces failures other than the stale ignore entry, or the
  standalone format check names any other file. Warnings alone are allowed;
  do not turn off type checking or formatting to obtain exit 0.
- The fast lane still performs the simulation, test counts differ from the
  expected baseline without an explained concurrent change, or any existing
  assertion fails. Do not reduce run counts or relax assertions.
- A required command needs dependency installation, a new helper package,
  changes outside scope, or access/configuration not already available.
- Any verification fails twice after a reasonable in-scope fix attempt.
  The immediate API/type/check failures above do not require two attempts.

## Maintenance notes

- Any change to `game/balance.ts`, `game/bot.ts`, `game/*.ts` rules, or
  `content/**` must run `pnpm web:test:sim` before it is called done. These paths
  are relative to `packages/web/src/`. A fast green suite is not a balance
  check; preserve this distinction in reviews and future documentation.
- Ordinary work should use `pnpm test` and `pnpm check`. Use `pnpm test:all`
  for an explicit full pass, including the unchanged expensive simulation.
- `RELIFE_SIM=1` is the only opt-in value. An inherited value can make an
  otherwise ordinary `pnpm web:test` slow; unset it for routine verification.
- Keep the moved spec excluded intentionally; revisit the exact path if the
  document moves again rather than excluding the whole docs directory.
- CI is deferred: the repo has a GitHub remote and no workflow today. A future
  CI plan can run the fast gates routinely and schedule or explicitly select
  the simulation lane; do not add that workflow in this plan.
- Plan 009 owns README/AGENTS documentation. This plan changes no player text,
  UI, game rules, content, or deployment behavior.
