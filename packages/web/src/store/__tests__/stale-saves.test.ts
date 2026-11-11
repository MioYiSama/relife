import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { newRun } from "@/game/engine";

const RUN_KEY = "relife.run.v1";
const META_KEY = "relife.meta.v1";
let items: Map<string, string>;
beforeEach(() => {
  vi.resetModules();
  items = new Map();
  vi.stubGlobal("localStorage", {
    get length() {
      return items.size;
    },
    key: (index: number) => [...items.keys()][index] ?? null,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
    removeItem: (key: string) => {
      items.delete(key);
    },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});
const fresh = () =>
  newRun(
    "persist-008",
    { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 },
    { daily: false },
  );

// Dynamic imports exercise import-time persistence after installing each storage stub.
describe("stale save boundary", () => {
  test("removes only a run containing a removed card", async () => {
    const run = fresh();
    Reflect.set(run.deck, run.deck.length, "__removed_card__");
    items.set(RUN_KEY, JSON.stringify(run));
    items.set(META_KEY, '{"archive":"untouched"}');
    items.set("other", "untouched");
    const { readRun } = await import("../persist");
    expect(readRun()).toBeNull();
    expect(items.has(RUN_KEY)).toBe(false);
    expect(items.get(META_KEY)).toBe('{"archive":"untouched"}');
    expect(items.get("other")).toBe("untouched");
  });
  test("round-trips a valid run unchanged, including its RNG", async () => {
    const run = fresh();
    const { writeRun, readRun } = await import("../persist");
    expect(writeRun(run)).toBe(true);
    const stored = items.get(RUN_KEY);
    expect(readRun()).toEqual(run);
    expect(items.get(RUN_KEY)).toBe(stored);
  });
  test("migration sanitizes and persists stale metadata while preserving picker ownership", async () => {
    items.set(
      META_KEY,
      JSON.stringify({
        v: 2,
        clientId: "keep-client",
        runs: 7,
        regretsResolved: 4,
        legacySlots: 2,
        legacyRunId: "source-run",
        legacy: [
          { kind: "talent", id: "removed" },
          { kind: "talent", id: "zuotijia" },
          { kind: "money", amount: 200 },
        ],
        lastRun: {
          name: "旧同学",
          majorId: "cs",
          endingId: "removed",
          topCardId: "lib",
          track: "none",
          attrs: { xueshi: 1, renyuan: 1, tipo: 1, linggan: 1, yueli: 1 },
          counters: {},
          flags: {},
        },
        dailyDone: { "20261111": "removed", old: "ordinary" },
        endings: { ordinary: 3, removed: 8 },
        titles: ["zao8", "removed"],
        combos: ["juan", "removed"],
        settings: { sound: false, ai: false },
        recordedRunIds: ["kept-run"],
        deskLiked: ["opaque-desk"],
      }),
    );
    items.set(RUN_KEY, JSON.stringify(fresh()));
    const { useMeta, META_VERSION } = await import("../meta");
    const meta = useMeta.getState();
    expect(meta.lastRun).toBeNull();
    expect(meta.dailyDone).toEqual({ old: "ordinary" });
    expect(meta.endings).toEqual({ ordinary: 3 });
    expect(meta.titles).toEqual(["zao8"]);
    expect(meta.combos).toEqual(["juan"]);
    expect(meta.legacy).toEqual([
      { kind: "talent", id: "zuotijia" },
      { kind: "money", amount: 200 },
    ]);
    expect(meta.legacyRunId).toBe("source-run");
    expect(meta.settings).toEqual({ sound: false, ai: false });
    expect(meta.clientId).toBe("keep-client");
    expect(meta.regretsResolved).toBe(4);
    expect(meta.runs).toBe(7);
    expect(meta.recordedRunIds).toEqual(["kept-run"]);
    expect(meta.deskLiked).toEqual(["opaque-desk"]);
    expect(items.has(RUN_KEY)).toBe(true);
    expect(JSON.parse(items.get(META_KEY)!)).toMatchObject({
      v: META_VERSION,
      dailyDone: { old: "ordinary" },
      lastRun: null,
      endings: { ordinary: 3 },
    });
  });
});
