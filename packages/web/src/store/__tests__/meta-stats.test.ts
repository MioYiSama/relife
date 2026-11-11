import { afterEach, beforeEach, describe, expect, test, vi, type Mock } from "vite-plus/test";

import { evaluateEnding } from "@/game/endings";
import { newRun } from "@/game/engine";
import { lastRun } from "@/game/summary";
import type { PendingStats } from "@/lib/stats-queue";

import { META_VERSION, migrateMeta, useMeta } from "../meta";
import { META_KEY, readStored, writeStored } from "../persist";

const pending: PendingStats = {
  runId: "queued",
  endingId: "ordinary",
  daily: true,
  date: "20261111",
};
const run = (id = "run", daily = false, seed = "daily-20261111") =>
  newRun(
    seed,
    { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 },
    { runId: id, daily, aiEnabled: false },
  );
const snapshot = lastRun(run());
const legacyFixture = {
  v: 1,
  clientId: "existing-client",
  runs: 12,
  endings: { ordinary: 4, lottery: 1 },
  titles: ["zao8"],
  combos: ["juan"],
  deskSeen: [
    { id: "desk", templateId: 0, words: [1, 2], majorId: "cs", endingId: "ordinary", likes: 0 },
  ],
  deskLiked: ["desk"],
  regretsResolved: 8,
  legacySlots: 3,
  legacy: [
    { kind: "money", amount: 300 },
    { kind: "attr", attr: "tipo" },
  ],
  lastRun: snapshot,
  dailyDone: { "20261110": "ordinary" },
  settings: { sound: false, ai: false },
  recordedRunIds: ["old-run"],
};
const migratedFixture = {
  ...legacyFixture,
  v: META_VERSION,
  legacy: [],
  legacyRunId: null,
};
let storage: Map<string, string>;
let writes: Mock<(key: string, value: string) => unknown>;

beforeEach(() => {
  storage = new Map();
  writes = vi.fn((key: string, value: string) => storage.set(key, value));
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: writes,
    removeItem: (key: string) => storage.delete(key),
  });
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-11T04:00:00Z"));
  useMeta.setState(migrateMeta(null));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("metadata stats persistence", () => {
  test("additively migrates populated v1 data without reconstructing old submissions", () => {
    const migrated = migrateMeta(legacyFixture);
    expect(migrated).toEqual({ ...migratedFixture, pendingStats: [] });
    expect(legacyFixture).not.toHaveProperty("pendingStats");
  });

  test("pending queue survives storage and migration with all previous fields", () => {
    const migrated = migrateMeta({ ...legacyFixture, pendingStats: [pending] });
    expect(writeStored(META_KEY, migrated, META_VERSION)).toBe(true);
    expect(migrateMeta(readStored(META_KEY))).toEqual({
      ...migratedFixture,
      pendingStats: [pending],
    });
  });

  test.each([null, {}, "invalid", [{ runId: "bad" }]])(
    "malformed queue defaults to empty without losing data %j",
    (pendingStats) => {
      expect(migrateMeta({ ...legacyFixture, pendingStats })).toEqual({
        ...migratedFixture,
        pendingStats: [],
      });
    },
  );

  test("local recording and enqueue share one persisted write and are idempotent", () => {
    const state = run();
    const dossier = evaluateEnding(state);
    const meta = useMeta.getState();
    meta.recordRun(dossier, state);
    meta.recordRun(dossier, state);
    expect(writes).toHaveBeenCalledTimes(1);
    const saved = JSON.parse(storage.get(META_KEY)!);
    expect(saved.runs).toBe(1);
    expect(saved.endings[dossier.endingId]).toBe(1);
    expect(saved.recordedRunIds).toEqual([state.runId]);
    expect(saved.pendingStats).toEqual([
      { runId: state.runId, endingId: dossier.endingId, daily: false, date: "20261111" },
    ]);
    expect(useMeta.getState().pendingStats).toEqual(saved.pendingStats);
  });

  test("first daily result reserves eligibility before a second is recorded", () => {
    const first = run("first", true);
    const second = run("second", true);
    useMeta.getState().recordRun(evaluateEnding(first), first);
    useMeta.getState().recordRun(evaluateEnding(second), second);
    expect(useMeta.getState().pendingStats.map((entry) => entry.daily)).toEqual([true, false]);
    expect(useMeta.getState().dailyDone["20261111"]).toBe(evaluateEnding(first).endingId);
  });

  test("a stale daily result is queued without daily eligibility", () => {
    const state = run("stale", true, "daily-20261110");
    useMeta.getState().recordRun(evaluateEnding(state), state);
    expect(useMeta.getState().pendingStats[0]).toMatchObject({ daily: false, date: "20261111" });
  });

  test("removal reads the live queue and persists only the acknowledged ID", () => {
    const actions = useMeta.getState();
    useMeta.setState({ pendingStats: [pending, { ...pending, runId: "new" }] });
    actions.removePendingStats("queued");
    expect(useMeta.getState().pendingStats).toEqual([{ ...pending, runId: "new" }]);
    expect(migrateMeta(readStored(META_KEY)).pendingStats).toEqual([{ ...pending, runId: "new" }]);
    actions.removePendingStats("unknown");
    expect(useMeta.getState().pendingStats).toEqual([{ ...pending, runId: "new" }]);
  });
});
