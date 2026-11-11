import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { CALLBACK_MARKS } from "@/content/events/callback";
import { newRun, reduce } from "@/game/engine";
import type { Action, RunState } from "@/game/types";

import type { SemesterPing, SemesterScene } from "../convert";
import { mountAiDirector } from "../director";

const mocks = vi.hoisted(() => ({
  semester: vi.fn(),
  gameState: vi.fn(),
  gameSubscribe: vi.fn(),
  metaState: vi.fn(),
  metaSubscribe: vi.fn(),
}));
vi.mock("@/lib/rpc", () => ({ api: { client: { ai: { semester: mocks.semester } } } }));
vi.mock("@/store/game", () => ({
  useGame: { getState: mocks.gameState, subscribe: mocks.gameSubscribe },
}));
vi.mock("@/store/meta", () => ({
  useMeta: { getState: mocks.metaState, subscribe: mocks.metaSubscribe },
}));

type SemesterResult =
  | { ok: true; scene: SemesterScene; ping: SemesterPing }
  | { ok: false; reason: "failed" | "not_configured" | "limited" };
type Meta = { clientId: string; settings: { ai: boolean } };
const fact = CALLBACK_MARKS.find((mark) => mark.id === "mark_window")!;
const success = {
  ok: true,
  scene: {
    title: "A remembered choice",
    scene: "dorm",
    speaker: "ziheng",
    text: ["The earlier choice has a consequence."],
    choices: [
      { label: "Help", ok: { text: "You help.", effects: [] } },
      { label: "Decline", ok: { text: "You decline.", effects: [] } },
    ],
  },
  ping: {
    speaker: "ziheng",
    lines: ["An independent message."],
    replies: [{ label: "Reply", effects: [] }],
  },
} satisfies SemesterResult;

let serial = 0;
let run: RunState | null;
let meta: Meta;
let request: PromiseWithResolvers<SemesterResult>;
let unmount: (() => void) | undefined;
const gameListeners = new Set<() => void>();
const metaListeners = new Set<(state: Meta, previous: Meta) => void>();
const notifyGame = () => {
  for (const listener of gameListeners) listener();
};
const dispatch = vi.fn((action: Action) => {
  if (!run) return;
  run = reduce(run, action);
  notifyGame();
});
const settle = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

beforeEach(() => {
  vi.clearAllMocks();
  gameListeners.clear();
  metaListeners.clear();
  run = newRun(
    `director-${++serial}`,
    { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 },
    { daily: false, aiEnabled: true },
  );
  run.phase = "semIntro";
  run.sem = 2;
  run.roommates = ["ziheng", "duoduo", "xiaoman"];
  run.flags[fact.id] = true;
  run.marks = [{ id: fact.id, sem: 0, line: "Untrusted stored prose." }];
  meta = { clientId: "director-client", settings: { ai: true } };
  request = Promise.withResolvers<SemesterResult>();
  mocks.semester.mockReset().mockReturnValue(request.promise);
  mocks.gameState.mockImplementation(() => ({ run, dispatch }));
  mocks.metaState.mockImplementation(() => meta);
  mocks.gameSubscribe.mockImplementation((listener: () => void) => {
    gameListeners.add(listener);
    return () => gameListeners.delete(listener);
  });
  mocks.metaSubscribe.mockImplementation((listener: (state: Meta, previous: Meta) => void) => {
    metaListeners.add(listener);
    return () => metaListeners.delete(listener);
  });
});

afterEach(() => {
  unmount?.();
  unmount = undefined;
});

describe("semester AI director", () => {
  test("requests one authored fact without consuming it or sending its local id", () => {
    const before = structuredClone(run);
    unmount = mountAiDirector();
    notifyGame();

    expect(mocks.semester).toHaveBeenCalledTimes(1);
    const input = mocks.semester.mock.calls[0]![0];
    expect(input).toMatchObject({
      clientId: meta.clientId,
      runId: run!.runId,
      sem: 2,
      brief: { callback: { line: fact.line } },
    });
    expect(Object.keys(input.brief.callback)).toEqual(["line"]);
    expect(JSON.stringify(input.brief)).not.toContain(fact.id);
    expect(JSON.stringify(input.brief)).not.toContain("Untrusted stored prose.");
    expect(run).toEqual(before);
    expect(dispatch).not.toHaveBeenCalled();
  });

  test("forwards the captured mark only with the converted scene; receipt does not consume it", async () => {
    unmount = mountAiDirector();
    const before = structuredClone(run);
    request.resolve(success);
    await settle();

    expect(dispatch).toHaveBeenCalledExactlyOnceWith({
      t: "aiContent",
      sem: 2,
      scene: expect.objectContaining({ id: "ai_2_scene", title: success.scene.title, ai: true }),
      callbackMarkId: fact.id,
      ping: expect.objectContaining({ id: "ai_2_ping", text: success.ping.lines, ai: true }),
    });
    expect(run!.ai[2]).toMatchObject({
      scene: { id: "ai_2_scene" },
      callbackMarkId: fact.id,
      ping: { id: "ai_2_ping" },
    });
    expect(run!.ai[2]!.ping).not.toHaveProperty("callbackMarkId");
    expect(run!.ai[2]!.usedScene).not.toBe(true);
    expect(run!.seen).toEqual(before!.seen);
    expect(run!.marks).toEqual(before!.marks);
    expect(run!.flags).toEqual(before!.flags);
    expect(run!.rng).toEqual(before!.rng);
    notifyGame();
    expect(mocks.semester).toHaveBeenCalledTimes(1);
  });

  test.each(["failed", "not_configured", "rejected"] as const)(
    "%s leaves the fact unused and does not retry the semester",
    async (failure) => {
      const before = structuredClone(run);
      unmount = mountAiDirector();
      if (failure === "rejected") request.reject(new Error("offline"));
      else request.resolve({ ok: false, reason: failure });
      await settle();
      notifyGame();
      unmount();
      unmount = mountAiDirector();

      expect(dispatch).not.toHaveBeenCalled();
      expect(run).toEqual(before);
      expect(mocks.semester).toHaveBeenCalledTimes(1);
    },
  );

  test("ignores a response after the run is replaced, even at the same semester", async () => {
    unmount = mountAiDirector();
    run = { ...run!, runId: `${run!.runId}-replacement` };
    const replacement = structuredClone(run);
    request.resolve(success);
    await settle();

    expect(dispatch).not.toHaveBeenCalled();
    expect(run).toEqual(replacement);
    expect(run.ai).toEqual({});
  });

  test("a handwritten callback consumed during the request drops only the late scene", async () => {
    unmount = mountAiDirector();
    run = { ...run!, seen: [...run!.seen, fact.callbackId] };
    const before = structuredClone(run);
    notifyGame();
    request.resolve(success);
    await settle();

    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(run!.ai[2]?.scene).toBeUndefined();
    expect(run!.ai[2]?.callbackMarkId).toBeUndefined();
    expect(run!.ai[2]?.ping).toMatchObject({ id: "ai_2_ping", text: success.ping.lines });
    expect(run!.seen).toEqual([fact.callbackId]);
    expect(run!.marks).toEqual(before.marks);
    expect(run!.flags).toEqual(before.flags);
    expect(run!.rng).toEqual(before.rng);
    expect(mocks.semester).toHaveBeenCalledTimes(1);
  });

  test("an ordinary no-fact request stores scene and ping without callback metadata", async () => {
    run!.marks = [];
    unmount = mountAiDirector();
    expect(mocks.semester.mock.calls[0]![0].brief).not.toHaveProperty("callback");
    request.resolve(success);
    await settle();

    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(dispatch.mock.calls[0]![0]).not.toHaveProperty("callbackMarkId");
    expect(run!.ai[2]?.scene?.id).toBe("ai_2_scene");
    expect(run!.ai[2]?.ping?.id).toBe("ai_2_ping");
    expect(run!.ai[2]).not.toHaveProperty("callbackMarkId");
    expect(run!.seen).toEqual([]);
    expect(run!.marks).toEqual([]);
  });

  test("waits for semIntro and unregisters both store subscriptions", () => {
    run!.phase = "plan";
    unmount = mountAiDirector();
    expect(mocks.semester).not.toHaveBeenCalled();
    run = { ...run!, phase: "semIntro" };
    notifyGame();
    expect(mocks.semester).toHaveBeenCalledTimes(1);
    unmount();
    unmount = undefined;
    expect(gameListeners.size).toBe(0);
    expect(metaListeners.size).toBe(0);
  });
});
