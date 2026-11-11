import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import { evaluateEnding } from "@/game/endings";
import { newRun } from "@/game/engine";
import { lastRun } from "@/game/summary";

const META_KEY = "relife.meta.v1";
const RUN_KEY = "relife.run.v1";

function storage(seed: Record<string, string> = {}) {
  const data = new Map(Object.entries(seed));
  return {
    get length() {
      return data.size;
    },
    key: vi.fn((index: number) => [...data.keys()][index] ?? null),
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    removeItem: vi.fn((key: string) => {
      data.delete(key);
    }),
  };
}

// Dynamic imports exercise initialization after seeding storage and resetting the module cache.
async function load(saved?: object, extra: Record<string, string> = {}) {
  const local = storage({ ...extra, ...(saved ? { [META_KEY]: JSON.stringify(saved) } : {}) });
  vi.stubGlobal("localStorage", local);
  vi.resetModules();
  return { ...(await import("../meta")), local };
}

function finished(runId: string) {
  const run = newRun(
    "legacy-test",
    { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 },
    {
      runId,
      daily: false,
      aiEnabled: false,
    },
  );
  run.talents = ["zaoqi", "wenyi"];
  run.sem = 8;
  return { run, dossier: evaluateEnding(run) };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("owned legacy lifecycle", () => {
  test("reload restores a non-first talent and adding another pick retains it", async () => {
    const { run } = finished("reload-ending");
    const { useMeta, legacyForRun, local } = await load({ regretsResolved: 3 });
    useMeta.getState().setLegacy(run.runId, [{ kind: "talent", id: run.talents[1]! }]);
    const serialized = JSON.parse(local.getItem(META_KEY)!);
    const reloaded = await load(serialized);
    expect(reloaded.migrateMeta(serialized).legacy).toEqual([{ kind: "talent", id: "wenyi" }]);
    const selected = reloaded.legacyForRun(reloaded.useMeta.getState(), run.runId);
    expect(selected).toEqual([{ kind: "talent", id: "wenyi" }]);
    reloaded.useMeta.getState().setLegacy(run.runId, [...selected, { kind: "money", amount: 50 }]);
    expect(reloaded.legacyForRun(reloaded.useMeta.getState(), run.runId)).toEqual([
      { kind: "talent", id: "wenyi" },
      { kind: "money", amount: 50 },
    ]);
    expect(legacyForRun(useMeta.getState(), "different-ending")).toEqual([]);
    expect(legacyForRun(useMeta.getState(), "different-ending")).toBe(
      legacyForRun(useMeta.getState(), "another-ending"),
    );
  });

  test("new distinct endings expire choices; duplicate recordings preserve choices and counters", async () => {
    const { useMeta } = await load();
    const first = finished("first-ending");
    useMeta.getState().recordRun(first.dossier, first.run);
    useMeta.getState().setLegacy(first.run.runId, [{ kind: "talent", id: "wenyi" }]);
    const recorded = useMeta.getState();
    useMeta.getState().recordRun(first.dossier, first.run);
    expect(useMeta.getState()).toBe(recorded);
    expect(recorded).toMatchObject({
      legacyRunId: first.run.runId,
      legacy: [{ kind: "talent", id: "wenyi" }],
      runs: 1,
      recordedRunIds: [first.run.runId],
    });
    expect(recorded.endings[first.dossier.endingId]).toBe(1);
    expect(recorded.pendingStats).toHaveLength(1);
    const next = finished("next-ending");
    useMeta.getState().recordRun(next.dossier, next.run);
    expect(useMeta.getState()).toMatchObject({
      legacy: [],
      legacyRunId: null,
      runs: 2,
      recordedRunIds: [first.run.runId, next.run.runId],
    });
    expect(useMeta.getState().pendingStats).toHaveLength(2);
  });

  test("slot truncation and empty choices persist together with their origin", async () => {
    const { useMeta, local } = await load();
    useMeta.getState().setLegacy("ending", [
      { kind: "talent", id: "wenyi" },
      { kind: "money", amount: 100 },
    ]);
    expect(useMeta.getState().legacy).toEqual([{ kind: "talent", id: "wenyi" }]);
    expect(JSON.parse(local.getItem(META_KEY)!)).toMatchObject({
      legacyRunId: "ending",
      legacy: [{ kind: "talent", id: "wenyi" }],
    });
    useMeta.getState().setLegacy("ending", []);
    expect(JSON.parse(local.getItem(META_KEY)!)).toMatchObject({
      legacyRunId: "ending",
      legacy: [],
    });
  });
});

describe("legacy metadata migration", () => {
  test("discards unowned old picks without losing unrelated metadata or pending stats", async () => {
    const { run, dossier } = finished("recorded");
    const saved = {
      v: 1,
      clientId: "existing-client",
      runs: 4,
      regretsResolved: 3,
      legacy: [{ kind: "talent", id: "wenyi" }],
      lastRun: lastRun(run, dossier),
      endings: { [dossier.endingId]: 2 },
      titles: dossier.titles,
      combos: dossier.combos,
      deskSeen: [
        {
          id: "desk",
          templateId: 0,
          words: [0, 0],
          majorId: run.majorId,
          endingId: dossier.endingId,
          likes: 0,
        },
      ],
      deskLiked: ["desk"],
      settings: { sound: false, ai: false },
      recordedRunIds: [run.runId],
      dailyDone: { "20261110": dossier.endingId },
      pendingStats: [
        { runId: run.runId, endingId: dossier.endingId, daily: true, date: "20261110" },
      ],
    };
    const { useMeta, META_VERSION, local } = await load(saved);
    const meta = useMeta.getState();
    expect(meta).toMatchObject({
      ...saved,
      v: META_VERSION,
      legacy: [],
      legacyRunId: null,
      legacySlots: 2,
    });
    expect(JSON.parse(local.getItem(META_KEY)!)).toMatchObject({
      v: META_VERSION,
      pendingStats: saved.pendingStats,
    });
  });

  test("retains sanitized owned choices and rejects invalid origins", async () => {
    const { migrateMeta, META_VERSION } = await load();
    const legacy = [
      { kind: "talent", id: "wenyi" },
      { kind: "money", amount: 1234 },
    ];
    expect(
      migrateMeta({ v: META_VERSION, legacyRunId: "ending", regretsResolved: 3, legacy }),
    ).toMatchObject({ legacy, legacyRunId: "ending" });
    for (const legacyRunId of [undefined, null, "", "  ", 42]) {
      expect(migrateMeta({ legacyRunId, legacy })).toMatchObject({ legacy: [], legacyRunId: null });
    }
    expect(
      migrateMeta({
        legacyRunId: "ending",
        regretsResolved: 8,
        legacy: [
          ...legacy,
          { kind: "money", amount: 3001 },
          { kind: "attr", attr: "invalid" },
          { kind: "money", amount: -1 },
          { kind: "attr", attr: "tipo" },
        ],
      }).legacy,
    ).toEqual([...legacy, { kind: "attr", attr: "tipo" }]);
  });

  test("cleans only old picker keys once, including adjacent keys and missing metadata", async () => {
    const { local, META_VERSION } = await load(undefined, {
      "relife.legacy.first": "[]",
      "relife.legacy.second": "[]",
      "relife.legacy": "keep",
      [RUN_KEY]: "run",
      unrelated: "keep",
    });
    expect(local.removeItem.mock.calls.map(([key]) => key)).toEqual([
      "relife.legacy.first",
      "relife.legacy.second",
    ]);
    expect(local.getItem("relife.legacy")).toBe("keep");
    expect(local.getItem(RUN_KEY)).toBe("run");
    expect(local.getItem("unrelated")).toBe("keep");
    expect(JSON.parse(local.getItem(META_KEY)!).v).toBe(META_VERSION);
    local.setItem("relife.legacy.later", "[]");
    local.key.mockClear();
    vi.resetModules();
    await import("../meta");
    expect(local.key).not.toHaveBeenCalled();
    expect(local.getItem("relife.legacy.later")).toBe("[]");
  });

  test("upgrades old version and round-trips metadata without changing run version", async () => {
    const { META_VERSION, useMeta, local } = await load({ v: 1 });
    expect(JSON.parse(local.getItem(META_KEY)!).v).toBe(META_VERSION);
    useMeta.getState().setSettings({ ai: false });
    expect(JSON.parse(local.getItem(META_KEY)!).v).toBe(META_VERSION);
    const { writeStored, writeRun, readRun } = await import("../persist");
    expect(writeStored("default", { v: 9 })).toBe(true);
    expect(JSON.parse(local.getItem("default")!).v).toBe(1);
    expect(writeStored("explicit", {}, META_VERSION)).toBe(true);
    expect(JSON.parse(local.getItem("explicit")!).v).toBe(META_VERSION);
    const { run } = finished("run-version");
    expect(writeRun(run)).toBe(true);
    expect(JSON.parse(local.getItem(RUN_KEY)!).v).toBe(1);
    expect(readRun()).toEqual(run);
  });

  test("unavailable storage is nonfatal during initialization and updates", async () => {
    const fail = () => {
      throw new Error("storage unavailable");
    };
    vi.stubGlobal("localStorage", {
      get length() {
        return fail();
      },
      getItem: fail,
      setItem: fail,
      removeItem: fail,
    });
    vi.resetModules();
    const { useMeta, META_VERSION } = await import("../meta");
    expect(useMeta.getState()).toMatchObject({ v: META_VERSION, legacy: [], legacyRunId: null });
    expect(() => useMeta.getState().setSettings({ sound: false })).not.toThrow();
    const { writeStored } = await import("../persist");
    expect(writeStored(META_KEY, {}, META_VERSION)).toBe(false);
  });
});
