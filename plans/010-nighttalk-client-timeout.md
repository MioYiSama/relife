# Plan 010: Bound night-talk requests and keep the run moving

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report — do not improvise. When done, update the status row for this plan
> in `plans/README.md`, unless the reviewer maintains the index.
>
> **Drift check (run first)**:
> `git diff --stat 20339ff..HEAD -- packages/web/src/ui/stage/NightTalk.tsx`
> If this file changed, compare the excerpts below with the live implementation.
> A mismatch affecting this fix is a STOP condition. Also recheck the chat
> timeout and the oRPC cancellation exemplar before choosing the constant.

## Status

- **Priority**: P2
- **Effort**: S
- **Risk**: LOW
- **Depends on**: none
- **Category**: bug
- **Planned at**: commit `20339ff`, 2026-11-10

## Why this matters

A night-talk request can remain pending indefinitely if the function gateway
accepts a connection but never responds. During that wait, the text input and
send button stay disabled, and the player cannot reach the scripted choices.
Give each request a 15-second client deadline, then use the existing fallback
path so the player can finish the conversation and continue the run.

## Current state

- `packages/web/src/ui/stage/NightTalk.tsx:26-46` owns the conversation state.
  AI is allowed only when the AI setting is enabled and `run.sem > 0`.
  `waiting = busy && !fallback && !verdict` disables the composer.
- `packages/web/src/ui/stage/NightTalk.tsx:49-54` already tracks mounting:

  ```tsx
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  ```

- `packages/web/src/ui/stage/NightTalk.tsx:94-111` sets `inFlight`, clears
  the input, appends the player's text, and then waits without cancellation:

  ```tsx
  inFlight.current = true;
  setBusy(true);
  setMessage("");
  const next: ChatHistory = [...history, { role: "user", text }];
  setHistory(next);
  try {
    const result = await api.client.ai.chat({
      clientId,
      runId: run.runId,
      npcId: npc,
      brief: brief(run),
      history: [{ role: "npc", text: opener.slice(0, 80) }, ...history],
      message: text,
      last: rounds === 2,
    });
  ```

- `packages/web/src/ui/stage/NightTalk.tsx:112-129` ignores stale completion,
  changes to `fallback` on not-ok responses or exceptions, and resets `busy`
  and `inFlight` in `finally`. Preserve those guards and transitions.
- `packages/web/src/ui/stage/NightTalk.tsx:185-206` already renders the
  scripted choices in fallback mode. Selecting one produces a verdict;
  the existing `晚安` button dispatches `nightTalkResult`.
- `packages/web/src/ui/ending/Biography.tsx:18-35` is the cancellation exemplar:

  ```tsx
  const controller = new AbortController();
  let active = true;
  let received = false;
  let complete = false;
  let content = "";
  setText("");
  const timer = window.setTimeout(() => {
    if (active && !received) {
      complete = true;
      setText(fallback);
      controller.abort();
    }
  }, 6000);
  void (async () => {
    try {
      for await (const chunk of await api.client.ai.bio(
        { clientId, runId: run.runId, dossier: bioInput(run) },
        { signal: controller.signal },
      )) {
  ```

  Its `finally` and effect cleanup clear the timer; cleanup also aborts
  (`packages/web/src/ui/ending/Biography.tsx:46-55`). Its 6-second first-byte
  deadline is biography-specific: do not copy that duration into night talk.
- `packages/server/src/routes/ai.ts:223-228` sets the chat upstream deadline:

  ```ts
  const result = chatSchema.parse(
    await (context.llm ?? llm).json({
      config,
      messages,
      signal: AbortSignal.timeout(12_000),
    }),
  );
  ```

  `packages/server/src/lib/llm.ts:21-28` forwards this signal to `fetch`.
  The server chat deadline is **12,000 ms**; the client deadline must be
  **15,000 ms**, allowing **3,000 ms** for transport and gateway overhead.
  Do not change the server's separate semester or biography deadlines.
- `packages/web/src/content/cards.ts:155-164` defines the `nighttalk` card,
  displayed as `夜谈`, with `only: ["night"]` and `special: "nighttalk"`.
  It is not in `BASE_DECK` (`packages/web/src/content/cards.ts:3-14`).
  `packages/web/src/game/engine.ts:366-371` opens night talk on `ack` after
  resolving a week whose latest history contains that card. It chooses a
  roommate and topic, then sets `phase = "nighttalk"`.
- `packages/web/src/game/engine.ts:350-358` handles `nightTalkResult` and
  calls `pickEvent`, allowing normal play to continue after the verdict.
- `packages/web/src/store/game.ts:16-38` exposes `start`, `dispatch`, and the
  Zustand store; `packages/web/src/store/persist.ts:3,53-55` exposes `RUN_KEY`
  and `writeRun`. These support a disposable manual fixture below.
- `packages/web/vite.config.ts:17-20` proxies `/functions/v1/app` to port 8000.
  `packages/web/src/routes/play.tsx:74-75` renders the night-talk phase.

Relevant repo rules: use vite-plus tooling. Do not change player-facing copy,
layout, controls, assets, or styling. `AGENTS.md` requires `humanizer-zh` for
new Chinese UI copy and `design-taste-frontend` plus `DESIGN.md` for UI design;
this fix needs neither because the existing UI remains unchanged. In particular,
"Avoid unnecessary secondary labels and descriptions. Let the layout do the
explaining."

## Commands you will need

Run from the repository root. No dependency installation is needed.

| Purpose | Command | Expected on success |
|---|---|---|
| Lint and type-check | `pnpm exec vp lint` | Exit 0; no errors or new warnings (baseline: 59 warnings). |
| Fast web lane | `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'` | 9 files, 322 tests pass at the planned commit. |
| Format the changed source | `pnpm exec vp fmt packages/web/src/ui/stage/NightTalk.tsx` | Exit 0. |
| Format check | `pnpm exec vp fmt --check` | No reported file except the pre-existing `docs/RE_LIFE_PLAN_01.md` issue, if still present. |
| Manual web server | `pnpm web:dev` | Vite reports its local URL. |
| Non-answering gateway substitute | `node -e 'require("node:net").createServer(socket => { socket.on("error", () => {}); socket.resume(); }).listen(8000)'` | Process stays running, accepts TCP requests, never sends an HTTP response. |

Do not run `pnpm web:test`: its 12,000-run simulation is unrelated to this UI
request-lifecycle fix. Use the raw commands above, not scripts from other plans.

## Scope

**In scope** (the only implementation file to modify):
- `packages/web/src/ui/stage/NightTalk.tsx`.

The executor may update this plan's status row in `plans/README.md` as handoff
metadata, unless the reviewer owns that index. Do not edit other plan content.

**Out of scope**:
- Server timeouts, quotas, schemas, prompts, and LLM implementation.
- `Biography.tsx`, the RPC wrapper, AI director, game engine, and persistence.
- New UI, retry controls, new text, transcript changes, or balance changes.
- Adding a DOM test framework or extracting a general request-timeout helper.

## Git workflow

- Branch: `advisor/010-nighttalk-client-timeout`.
- Keep the implementation as one logical commit; use a short lowercase message
  such as `bound night talk requests`.
- Do not push or open a PR unless the operator explicitly instructs it.

## Steps

### Step 1: Add the deadline and component-owned cancellation lifecycle

In `NightTalk.tsx`, declare a module-local `CHAT_TIMEOUT_MS = 15_000` near the
wire types. Add a brief maintenance comment linking the value to the chat
route's 12-second upstream deadline plus 3 seconds. This is a transport deadline,
not a gameplay tuning value; do not add it to `BALANCE`.

In `NightConversation`, add refs for the active `AbortController | null` and
its timer (`number | null`). Extend the existing mount effect's cleanup:
set `mounted.current = false` first, clear any active timer with
`window.clearTimeout`, abort the active controller, and clear the refs.
Do not create controllers during render or share them across conversations.

Inside `send`, keep the existing input/in-flight/completion/round guards and
the transcript update unchanged. For each accepted send, create one controller
and one `window.setTimeout(() => controller.abort(), CHAT_TIMEOUT_MS)`, retain
both in the refs, then call:

```tsx
const result = await api.client.ai.chat(
  {
    // The existing payload, unchanged.
  },
  { signal: controller.signal },
);
```

The placeholder above describes placement only: the finished code must retain
the complete current payload. Timeout and other abort rejections must enter the
existing `catch`, whose guarded `setMode("fallback")` is the entire failure UI.
Do not append another message, remove the player's submitted text, retry,
increment rounds, or create a synthetic verdict on failure.

In `finally`, always clear this send's local timer, then clear the refs that
still belong to this controller. Preserve `inFlight.current = false` and the
mounted guard around `setBusy(false)`. Success, not-ok, throw, timeout, and
unmount must all release the timer. Keep the existing `completed` and `mounted`
guards; no state updates are allowed after unmount.

**Verify**: `pnpm exec vp fmt packages/web/src/ui/stage/NightTalk.tsx` then
`pnpm exec vp lint` → formatting exits 0; lint/type-check exits 0 with no new
warnings. In particular, the second oRPC argument must type-check.

### Step 2: Exercise a genuinely pending request and the continuation path

Use a disposable browser profile/private window so this fixture cannot overwrite
a real saved run. Stop the actual server; port 8000 must be available. In one
terminal run the non-answering listener command from the table. In a second
terminal run `pnpm web:dev` and open the URL Vite reports. Do not use only a
missing server: connection refusal rejects immediately and does not test a timer.

The natural route is to obtain `夜谈`, place it in the `night` timetable slot,
commit the week, and acknowledge resolution. Test in semester index 1 or later,
with AI enabled: semester 0 intentionally uses scripted fallback immediately.
Because `nighttalk` is not in the base deck, the quickest deterministic route is
this temporary DevTools fixture, not waiting for a rare-card draw. In the Vite
page's console run:

```js
const [{ useGame }, { useMeta }, { writeRun }] = await Promise.all([
  import("/src/store/game.ts"),
  import("/src/store/meta.ts"),
  import("/src/store/persist.ts"),
]);
useMeta.getState().setSettings({ ai: true });
useGame.getState().start("nighttalk-timeout-manual");
const fixture = structuredClone(useGame.getState().run);
fixture.sem = 1;
fixture.phase = "nighttalk";
fixture.nightTalk = {
  npc: fixture.roommates[0],
  topic: "night_ordinary_day",
};
writeRun(fixture);
location.assign("/play");
```

This only changes disposable browser storage; do not add the fixture to source.
It uses the real conversation component with a real persisted run and a real
pending HTTP request. It bypasses random card acquisition, not the behavior
under test. Do not disable AI to reach fallback during this check.

Send any short message. Start timing when submitted and inspect Network:
- The player's message appears once; the composer is disabled while pending.
- The chat request remains pending, rather than immediately failing.
- At about 15 seconds (allow normal scheduling tolerance), the request is
  aborted, typing stops, and the existing scripted choices appear.
- The original player message remains visible. No new error copy or retry
  control appears.
- Select an existing choice and click `晚安`; the night-talk screen closes and
  the game continues to the engine-selected event/next stage.

Repeat the fixture once, send a message, and navigate away before 15 seconds.
The chat request must cancel promptly on unmount, with no delayed UI mutation
or uncaught rejection. Stop both processes afterward and close the disposable
profile. Do not leave listeners or test saves in the operator's normal profile.

**Verify**: run `pnpm web:dev` alongside the listener command above and perform
these assertions → pending chat falls back at 15 seconds, scripted completion
advances the run, and leaving early cancels the request.

### Step 3: Run the fast regression gate and hand off

Run the fast web lane and repository format check. Record the observed manual
result and automated command results in the handoff; do not claim UI coverage
from the engine suite. Update only the assigned index row if instructed.

**Verify**: `pnpm --filter @relife/web exec vp test run --exclude '**/sim.test.ts'`
→ all pass (baseline: 322 tests in 9 files); `pnpm exec vp fmt --check` → no new
format failures outside the known baseline document.

## Test plan

- No new automated test file in this small change. The repo currently has no
  UI/store/RPC test harness; do not introduce one solely for this timeout.
- The deterministic non-answering-listener check is the regression test for
  the defect. A disconnected listener is not equivalent to a pending request.
- Cover timeout, retained transcript, fallback selection, `晚安` continuation,
  and unmount cancellation using Step 2.
- If a real configured server is available, also smoke-test a successful reply
  and a later send; a cleared timer must not switch a successful conversation
  to fallback after 15 seconds. Do not make external credentials a prerequisite.
- Lint/type-check validates the actual oRPC call signature; fast engine tests
  guard unrelated game behavior but do not replace the manual regression.

## Done criteria

- [ ] `CHAT_TIMEOUT_MS` is 15,000 ms, explicitly based on 12,000 + 3,000 ms.
- [ ] Each accepted send owns a controller and deadline; `ai.chat` receives its signal.
- [ ] Completion clears the timer; unmount clears it and aborts the active request.
- [ ] The pending-listener manual check shows existing choices after about 15 seconds.
- [ ] The submitted text remains and choosing fallback then `晚安` continues play.
- [ ] Unmount cancels pending chat without an uncaught rejection or late UI update.
- [ ] `pnpm exec vp lint` exits 0 with no new errors or warnings.
- [ ] The fast web lane passes; format check has no new failures.
- [ ] No new UI/copy, retries, server changes, test framework, or unrelated edits.
- [ ] The assigned index row is updated, unless maintained by the reviewer.

## STOP conditions

Stop and report rather than improvising if:
- Relevant implementation excerpts or the server chat deadline have drifted.
- The oRPC chat call does not accept `{ signal }` as the second argument the
  way `Biography.tsx` uses it. Do not cast around the type error or replace RPC.
- Aborting a genuinely pending request does not reject/settle the client call
  and reach the existing guarded fallback path.
- The fixture immediately falls back because AI is off/semester is 0, or the
  request immediately rejects: repair the manual setup before claiming success.
- Port 8000 belongs to an unrelated process; do not kill it without authority.
- A fix requires out-of-scope files or new user-facing behavior.
- A verification gate fails twice after a reasonable in-scope correction.

## Maintenance notes

- Revisit the 15-second client deadline whenever the server chat route's
  12-second upstream deadline changes; retain the 3-second margin.
- Review timer disposal on every return path and cancellation on keyed
  conversation replacement, not just successful replies.
- Keep fallback as the single error path. The submitted message is already in
  history; duplicating or clearing it would change the established behavior.
- The manual pending-connection check remains necessary until a separately
  approved UI/network test harness can exercise this lifecycle.
