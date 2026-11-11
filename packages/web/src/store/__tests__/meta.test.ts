import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { playUntil } from "@/game/bot";
import { newRun } from "@/game/engine";
import { lastRun } from "@/game/summary";
import type { MetaSnapshot } from "@/game/types";

import type * as MetaModule from "../meta";
import { META_KEY, readStored } from "../persist";

const META: MetaSnapshot = { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 };
let metadata: typeof MetaModule;
let items: Map<string, string>;

beforeEach(async () => {
  vi.resetModules();
  items = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (key: string): string | null => items.get(key) ?? null,
    setItem: vi.fn((key: string, value: string) => {
      items.set(key, value);
    }),
    removeItem: (key: string) => {
      items.delete(key);
    },
  });
  // A static import would initialize the singleton before storage is installed.
  metadata = await import("../meta");
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("metadata migration", () => {
  test.each([undefined, null, false, 7, "broken", []])("normalizes invalid input %j", (value) => {
    const migrated = metadata.migrateMeta(value);
    expect(migrated).toMatchObject({ v: metadata.META_VERSION, runs: 0, lastRun: null });
    expect(migrated.clientId).toEqual(expect.any(String));
    expect(Array.isArray(migrated.titles)).toBe(true);
    expect(Array.isArray(migrated.combos)).toBe(true);
    expect(Array.isArray(migrated.legacy)).toBe(true);
    expect(Array.isArray(migrated.pendingStats)).toBe(true);
    expect(migrated.dailyDone).toEqual({});
  });

  test("preserves older partial user data while adding current collections", () => {
    const migrated = metadata.migrateMeta({
      v: 1,
      clientId: "older-client",
      runs: 4.9,
      endings: { ordinary: 2.8, unemployed: -2, lottery: Number.POSITIVE_INFINITY },
      settings: { sound: false, ai: false },
      extraField: "not metadata",
    });
    expect(migrated).toMatchObject({
      v: metadata.META_VERSION,
      clientId: "older-client",
      runs: 4,
      endings: { ordinary: 2, unemployed: 0, lottery: 0 },
      settings: { sound: false, ai: false },
      titles: [],
      combos: [],
      recordedRunIds: [],
      pendingStats: [],
      dailyDone: {},
    });
    expect(migrated).not.toHaveProperty("extraField");
  });

  test.each([
    { resolved: 0, slots: 1 },
    { resolved: 3, slots: 2 },
    { resolved: 8, slots: 3 },
  ])("retains earned legacy picks at $resolved resolved regrets", ({ resolved, slots }) => {
    const picks = [
      { kind: "talent", id: "zuotijia" },
      { kind: "attr", attr: "xueshi" },
      { kind: "money", amount: 100 },
    ];
    const migrated = metadata.migrateMeta({
      v: 1,
      clientId: "legacy-client",
      regretsResolved: resolved,
      legacyRunId: "earned-run",
      legacySlots: 99,
      legacy: [...picks, { kind: "money", amount: -1 }, { kind: "unknown" }],
    });
    expect(migrated.legacySlots).toBe(slots);
    expect(migrated.legacyRunId).toBe("earned-run");
    expect(migrated.legacy).toEqual(picks.slice(0, slots));
  });

  test("normalizes invalid counts and collections in current populated metadata", () => {
    const migrated = metadata.migrateMeta({
      v: metadata.META_VERSION,
      clientId: "current-client",
      runs: -5,
      regretsResolved: Number.NaN,
      endings: { ordinary: 3 },
      titles: ["zao8", "zao8", 9],
      combos: ["juan", "juan", null],
      deskLiked: ["desk-1", "desk-1", false],
      recordedRunIds: ["run-1", "run-1", 2],
      dailyDone: { "20261110": "ordinary" },
      settings: { sound: false, ai: true },
      unknownTopLevel: true,
    });
    expect(migrated).toMatchObject({
      v: metadata.META_VERSION,
      clientId: "current-client",
      runs: 0,
      regretsResolved: 0,
      endings: { ordinary: 3 },
      titles: ["zao8"],
      combos: ["juan"],
      deskLiked: ["desk-1"],
      recordedRunIds: ["run-1"],
      dailyDone: { "20261110": "ordinary" },
      settings: { sound: false, ai: true },
    });
    expect(migrated).not.toHaveProperty("unknownTopLevel");
  });
});

describe("run recording", () => {
  test("records a real ending once per run id, including persisted rewards and summary", () => {
    const { useMeta, migrateMeta } = metadata;
    const state = playUntil(
      newRun("recording", META, { runId: "record-1", daily: false, aiEnabled: false }),
      "grinder",
      "ending",
    );
    expect(state.dossier).not.toBeNull();
    const dossier = state.dossier!;
    useMeta.getState().recordRun(dossier, state);
    const once = migrateMeta(useMeta.getState());
    const persistedOnce = readStored(META_KEY);
    expect(once).toMatchObject({
      runs: 1,
      endings: { [dossier.endingId]: 1 },
      titles: dossier.titles,
      combos: dossier.combos,
      regretsResolved: dossier.regrets.filter((regret) => regret.done).length,
      lastRun: lastRun(state, dossier),
      recordedRunIds: [state.runId],
    });
    expect(persistedOnce).toEqual(once);

    useMeta.getState().recordRun(dossier, state);
    expect(migrateMeta(useMeta.getState())).toEqual(once);
    expect(readStored(META_KEY)).toEqual(persistedOnce);

    const second = playUntil(
      newRun("recording", META, { runId: "record-2", daily: false, aiEnabled: false }),
      "grinder",
      "ending",
    );
    expect(second.dossier).not.toBeNull();
    useMeta.getState().recordRun(second.dossier!, second);
    useMeta.getState().recordRun(second.dossier!, second);
    const twice = migrateMeta(useMeta.getState());
    expect(twice.runs).toBe(2);
    expect(twice.endings[dossier.endingId]).toBe(2);
    expect(twice.recordedRunIds).toEqual(["record-1", "record-2"]);
    expect(twice.regretsResolved).toBe(once.regretsResolved * 2);
    expect(twice.titles).toEqual(once.titles);
    expect(twice.combos).toEqual(once.combos);
    expect(readStored(META_KEY)).toEqual(twice);
  });

  test("daily replay preserves the first completion and enqueues its reward only once", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-11T04:00:00Z"));
    const { useMeta, migrateMeta } = metadata;
    const state = playUntil(
      newRun("daily-20261111", META, { runId: "daily-first", daily: true, aiEnabled: false }),
      "grinder",
      "ending",
    );
    expect(state.dossier).not.toBeNull();
    const dossier = state.dossier!;
    useMeta.getState().recordRun(dossier, state);
    const once = migrateMeta(useMeta.getState());
    const persistedOnce = readStored(META_KEY);
    expect(once.dailyDone).toEqual({ "20261111": dossier.endingId });
    expect(once.pendingStats).toEqual([
      { runId: state.runId, endingId: dossier.endingId, daily: true, date: "20261111" },
    ]);
    useMeta.getState().recordRun(dossier, state);
    expect(migrateMeta(useMeta.getState())).toEqual(once);
    expect(readStored(META_KEY)).toEqual(persistedOnce);

    const replay = playUntil(
      newRun("daily-20261111", META, { runId: "daily-replay", daily: true, aiEnabled: false }),
      "slacker",
      "ending",
    );
    expect(replay.dossier).not.toBeNull();
    useMeta.getState().recordRun(replay.dossier!, replay);
    const recorded = migrateMeta(useMeta.getState());
    expect(recorded.dailyDone).toEqual(once.dailyDone);
    expect(recorded.pendingStats.filter((entry) => entry.daily)).toEqual(once.pendingStats);
    expect(recorded.pendingStats.find((entry) => entry.runId === replay.runId)?.daily).toBe(false);
  });
});
