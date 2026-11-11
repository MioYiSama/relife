import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { EVENTS } from "../../content";
import { mutatorFor } from "../../content/mutators";
import { readRun, RUN_KEY, STORAGE_VERSION, writeRun } from "../../store/persist";
import { playUntil } from "../bot";
import { NEUTRAL_META, newRun } from "../engine";
import type { RunState } from "../types";

let items: Map<string, string>;
beforeEach(() => {
  items = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
    removeItem: (key: string) => items.delete(key),
  });
});
afterEach(() => vi.unstubAllGlobals());

const fresh = (daily: boolean, seed = "daily-20261110") =>
  newRun(seed, NEUTRAL_META, { daily, aiEnabled: false });

function storeOld(run: RunState): string {
  const saved = structuredClone(run);
  Reflect.deleteProperty(saved, "mutator");
  const serialized = JSON.stringify(saved);
  items.set(RUN_KEY, serialized);
  return serialized;
}

describe("daily calendar persistence", () => {
  test.each([true, false])("round-trips a current run (daily=%s)", (daily) => {
    const run = fresh(daily);
    expect(writeRun(run)).toBe(true);
    expect(readRun()).toEqual(run);
    expect(STORAGE_VERSION).toBe(1);
  });

  test.each([true, false])("defaults only the missing field mid-run (daily=%s)", (daily) => {
    const run = playUntil(fresh(daily), "random", "plan");
    const serialized = storeOld(run);
    const loaded = readRun();
    expect(loaded).toEqual(run);
    expect(loaded?.mutator).toBe(daily ? mutatorFor(run.seed) : null);
    expect(loaded?.rng).toEqual(run.rng);
    expect(items.get(RUN_KEY)).toBe(serialized);
  });

  test("uses the saved old daily seed, never today's date", () => {
    const run = fresh(true, "daily-20260101");
    storeOld(run);
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2026-11-11T00:00:00Z"));
      expect(readRun()).toEqual(run);
      expect(readRun()?.mutator).toBe(mutatorFor("daily-20260101"));
    } finally {
      vi.useRealTimers();
    }
  });

  test.each([null, "weekend"] as const)("retains explicit saved selection %s", (mutator) => {
    const run = fresh(true);
    run.mutator = mutator;
    writeRun(run);
    expect(readRun()).toEqual(run);
  });

  test("defaults nested reroll snapshots so reroll cannot lose the active rule", () => {
    const run = fresh(true);
    const base = fresh(true);
    run.event = { def: EVENTS[0]!, rerollBase: base };
    const saved = structuredClone(run);
    Reflect.deleteProperty(saved, "mutator");
    Reflect.deleteProperty(saved.event!.rerollBase!, "mutator");
    items.set(RUN_KEY, JSON.stringify(saved));
    expect(readRun()).toEqual(run);
  });

  test.each(["removed_rule", "toString", 1])("rejects an unknown rule reference %s", (mutator) => {
    const run = fresh(true);
    items.set(RUN_KEY, JSON.stringify({ ...run, mutator }));
    expect(readRun()).toBeNull();
    expect(items.has(RUN_KEY)).toBe(false);
  });
});
