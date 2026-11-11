import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { EVENTS } from "@/content";
import { newRun } from "@/game/engine";
import { createShopItems } from "@/game/shop";
import type { MetaSnapshot, RunState } from "@/game/types";
import { validRun } from "@/game/validate";

import { readRun, RUN_KEY, STORAGE_VERSION, writeRun } from "../persist";

const META: MetaSnapshot = { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 };
const fresh = () =>
  newRun("persistence", META, { runId: "persist-run", daily: false, aiEnabled: false });

let items: Map<string, string>;
const storage = {
  getItem: vi.fn((key: string): string | null => items.get(key) ?? null),
  setItem: vi.fn((key: string, value: string) => {
    items.set(key, value);
  }),
  removeItem: vi.fn((key: string) => {
    items.delete(key);
  }),
};

beforeEach(() => {
  vi.resetModules();
  items = new Map();
  vi.stubGlobal("localStorage", storage);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe("run persistence", () => {
  test("round-trips a real run without changing its data", () => {
    const run = fresh();
    expect(writeRun(run)).toBe(true);
    expect(readRun()).toEqual(run);
  });

  test("retains version-1 saves missing owned items without changing the stored snapshot", () => {
    const saved = JSON.parse(JSON.stringify(fresh())) as RunState;
    Reflect.deleteProperty(saved, "items");
    const serialized = JSON.stringify(saved);
    items.set(RUN_KEY, serialized);

    expect(readRun()).toEqual({ ...saved, items: [] });
    expect(items.get(RUN_KEY)).toBe(serialized);
    expect(JSON.parse(items.get(RUN_KEY)!).v).toBe(1);
    expect(STORAGE_VERSION).toBe(1);
  });

  test("derives an old mid-break shelf after defaulting missing ownership without advancing RNG", () => {
    const run = fresh();
    run.phase = "break";
    run.sem = 3;
    run.breakState = { options: ["home"], winter: false, shopItems: [] };
    const expected = { ...run, breakState: { ...run.breakState, shopItems: createShopItems(run) } };
    const saved = JSON.parse(JSON.stringify(run)) as RunState;
    Reflect.deleteProperty(saved, "items");
    Reflect.deleteProperty(saved.breakState!, "shopItems");
    items.set(RUN_KEY, JSON.stringify(saved));

    expect(readRun()).toEqual(expected);
    expect(readRun()!.rng).toEqual(run.rng);
    expect(items.has(RUN_KEY)).toBe(true);
  });

  test("excludes existing ownership when migrating a missing shelf", () => {
    const run = fresh();
    run.phase = "break";
    run.items = ["thermos", "desk_lamp"];
    run.breakState = { options: ["home"], winter: true, shopItems: [] };
    const expectedShelf = createShopItems(run);
    Reflect.deleteProperty(run.breakState, "shopItems");
    writeRun(run);

    const loaded = readRun()!;
    expect(loaded.items).toEqual(run.items);
    expect(loaded.breakState!.shopItems).toEqual(expectedShelf);
    expect(loaded.breakState!.shopItems.some((id) => loaded.items.includes(id))).toBe(false);
  });

  test.each(["break", "breakResult"] as const)(
    "preserves a partly bought fixed shelf in %s exactly",
    (phase) => {
      const run = fresh();
      run.phase = phase;
      run.items = ["thermos"];
      run.money = 4321;
      run.counters.spent = 2500;
      run.breakState = {
        options: ["home"],
        winter: true,
        shopItems: ["thermos", "planner", "desk_lamp"],
        ...(phase === "breakResult"
          ? { result: { id: "home" as const, deltas: [], text: "" } }
          : {}),
      };
      expect(writeRun(run)).toBe(true);
      expect(readRun()).toEqual(run);
    },
  );

  test("does not refill an explicitly empty shelf", () => {
    const run = fresh();
    run.phase = "break";
    run.breakState = { options: ["home"], winter: true, shopItems: [] };
    writeRun(run);
    expect(readRun()).toEqual(run);
  });

  test("defaults items and shelves through nested reroll snapshots while preserving valid snapshots", () => {
    const run = fresh();
    const base = fresh();
    const nestedBase = fresh();
    base.sem = 2;
    nestedBase.sem = 5;
    nestedBase.items = ["bed_curtain"];
    for (const node of [run, base, nestedBase]) {
      node.breakState = { options: ["home"], winter: true, shopItems: createShopItems(node) };
    }
    base.event = { def: EVENTS[0]!, rerollBase: nestedBase };
    run.event = { def: EVENTS[0]!, rerollBase: base };
    const expected = structuredClone(run);
    const saved = JSON.parse(JSON.stringify(run)) as RunState;
    const savedBase = saved.event!.rerollBase!;
    Reflect.deleteProperty(saved, "items");
    Reflect.deleteProperty(saved.breakState!, "shopItems");
    Reflect.deleteProperty(savedBase, "items");
    Reflect.deleteProperty(savedBase.breakState!, "shopItems");
    // Keep plan 018's migration active when both compatibility defaults are needed.
    for (const node of [saved, savedBase]) {
      Reflect.deleteProperty(node, "promise");
      node.flags.promise_active = true;
    }
    items.set(RUN_KEY, JSON.stringify(saved));

    expect(readRun()).toEqual(expected);
    expect(items.has(RUN_KEY)).toBe(true);
    expect(JSON.parse(items.get(RUN_KEY)!).v).toBe(1);
  });

  test.each([
    ["items", ["removed"]],
    ["breakState.shopItems", ["toString"]],
  ] as const)("discards unknown references in %s instead of normalizing them", (path, value) => {
    const run = fresh();
    run.breakState = { options: ["home"], winter: true, shopItems: [] };
    const saved = JSON.parse(JSON.stringify(run));
    if (path === "items") saved.items = value;
    else saved.breakState.shopItems = value;
    items.set(RUN_KEY, JSON.stringify(saved));
    expect(readRun()).toBeNull();
    expect(items.has(RUN_KEY)).toBe(false);
  });

  test("retains version-1 saves missing a promise and repairs the inactive flag", () => {
    const saved = JSON.parse(JSON.stringify(fresh())) as RunState;
    Reflect.deleteProperty(saved, "promise");
    saved.flags.promise_active = true;
    items.set(RUN_KEY, JSON.stringify(saved));

    expect(readRun()).toEqual({
      ...saved,
      promise: null,
      flags: { ...saved.flags, promise_active: false },
    });
    expect(items.has(RUN_KEY)).toBe(true);
    expect(JSON.parse(items.get(RUN_KEY)!).v).toBe(1);
    expect(STORAGE_VERSION).toBe(1);
  });

  test("defaults missing promises and repairs flags throughout nested reroll snapshots", () => {
    const run = fresh();
    const base = fresh();
    const nestedBase = fresh();
    base.event = { def: EVENTS[0]!, rerollBase: nestedBase };
    run.event = { def: EVENTS[0]!, rerollBase: base };
    const saved = JSON.parse(JSON.stringify(run)) as RunState;
    const savedBase = saved.event!.rerollBase!;
    const savedNestedBase = savedBase.event!.rerollBase!;
    for (const node of [saved, savedBase, savedNestedBase]) {
      Reflect.deleteProperty(node, "promise");
      node.flags.promise_active = true;
    }
    items.set(RUN_KEY, JSON.stringify(saved));

    const loaded = readRun();
    expect(loaded).not.toBeNull();
    const loadedBase = loaded!.event!.rerollBase!;
    const loadedNestedBase = loadedBase.event!.rerollBase!;
    for (const node of [loaded!, loadedBase, loadedNestedBase]) {
      expect(node.promise).toBeNull();
      expect(node.flags.promise_active).toBe(false);
    }
    expect(items.has(RUN_KEY)).toBe(true);
  });

  test.each([
    ["study", "ziheng"],
    ["rest", "shenmo"],
    ["club", "yiwei"],
  ] as const)("round-trips an active %s promise to %s and derives its flag", (tag, npc) => {
    const run = fresh();
    run.promise = { tag, npc };
    run.flags.promise_active = false;
    expect(writeRun(run)).toBe(true);

    expect(readRun()).toEqual({
      ...run,
      flags: { ...run.flags, promise_active: true },
    });
    expect(JSON.parse(items.get(RUN_KEY)!).v).toBe(1);
  });

  test("preserves active promises and derives flags in every reroll snapshot", () => {
    const run = fresh();
    const base = fresh();
    const nestedBase = fresh();
    run.promise = { tag: "sport", npc: "ziheng" };
    base.promise = { tag: "game", npc: "duoduo" };
    nestedBase.promise = { tag: "rest", npc: "shenmo" };
    base.event = { def: EVENTS[0]!, rerollBase: nestedBase };
    run.event = { def: EVENTS[0]!, rerollBase: base };
    Reflect.deleteProperty(base.flags, "promise_active");
    expect(writeRun(run)).toBe(true);

    const loaded = readRun();
    expect(loaded).not.toBeNull();
    const loadedBase = loaded!.event!.rerollBase!;
    const loadedNestedBase = loadedBase.event!.rerollBase!;
    for (const [actual, original] of [
      [loaded!, run],
      [loadedBase, base],
      [loadedNestedBase, nestedBase],
    ] as const) {
      expect(actual.promise).toEqual(original.promise);
      expect(actual.flags.promise_active).toBe(true);
    }
    expect(items.has(RUN_KEY)).toBe(true);
  });

  test("still removes unsupported versions even when the promise field is missing", () => {
    const saved = JSON.parse(JSON.stringify(fresh())) as RunState;
    Reflect.deleteProperty(saved, "promise");
    items.set(RUN_KEY, JSON.stringify({ ...saved, v: STORAGE_VERSION + 1 }));

    expect(readRun()).toBeNull();
    expect(items.has(RUN_KEY)).toBe(false);
  });

  test("corrupt JSON returns null", () => {
    items.set(RUN_KEY, "{broken");
    expect(readRun()).toBeNull();
  });

  test.each([[], {}, { v: STORAGE_VERSION }, { ...fresh(), v: STORAGE_VERSION + 1 }])(
    "rejects an unsupported version or incomplete shape: %j",
    (value) => {
      items.set(RUN_KEY, JSON.stringify(value));
      expect(readRun()).toBeNull();
    },
  );

  test("a failed storage write is optional", () => {
    storage.setItem.mockImplementationOnce(() => {
      throw new Error("storage full");
    });
    expect(writeRun(fresh())).toBe(false);
  });

  test("a failed storage read returns null", () => {
    storage.getItem.mockImplementationOnce(() => {
      throw new Error("storage unavailable");
    });
    expect(readRun()).toBeNull();
  });

  test.each(["majorOptions", "attrs", "npcs", "board", "meta"] as const)(
    "the live validator rejects missing required %s",
    (field) => {
      const run = fresh();
      expect(validRun(run)).toBe(true);
      Reflect.deleteProperty(run, field);
      expect(validRun(run)).toBe(false);
      items.set(RUN_KEY, JSON.stringify(run));
      expect(readRun()).toBeNull();
      expect(items.has(RUN_KEY)).toBe(false);
    },
  );
});

// Dynamic imports initialize the singleton only after each storage stub is installed.
describe("game store lifecycle", () => {
  test("restores the persisted run on import", async () => {
    const run = fresh();
    writeRun(run);
    const { useGame } = await import("../game");
    expect(useGame.getState().run).toEqual(run);
  });

  test("start, legal dispatch and abandon persist each state", async () => {
    const { useGame } = await import("../game");
    useGame.getState().start("daily-20261111", true);
    const started = useGame.getState().run!;
    expect(started).toMatchObject({ seed: "daily-20261111", daily: true, phase: "letter" });
    expect(started.runId).toEqual(expect.any(String));
    expect(readRun()).toEqual(started);

    useGame.getState().dispatch({ t: "pickMajor", major: started.majorOptions[0]! });
    const advanced = useGame.getState().run!;
    expect(advanced.phase).toBe("talents");
    expect(advanced.runId).toBe(started.runId);
    expect(readRun()).toEqual(advanced);

    useGame.getState().abandon();
    expect(useGame.getState().run).toBeNull();
    expect(readRun()).toBeNull();
    expect(items.has(RUN_KEY)).toBe(false);
  });
});
