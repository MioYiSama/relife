import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { EVENTS } from "@/content";
import { newRun, reduce } from "@/game/engine";
import { goalBase } from "@/game/goals";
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
  test("defaults missing marks throughout version-1 pending reroll snapshots", () => {
    const run = fresh();
    const base = fresh();
    const nested = fresh();
    const def = EVENTS.find((event) => event.id === "daily_money_month_end")!;
    run.phase = "outcome";
    run.event = { def, picked: 0, rerollBase: base };
    base.event = { def, rerollBase: nested };
    for (const state of [run, base, nested]) Reflect.deleteProperty(state, "marks");
    const serialized = JSON.stringify(run);
    items.set(RUN_KEY, serialized);
    const loaded = readRun()!;
    expect(loaded.marks).toEqual([]);
    expect(loaded.event!.rerollBase!.marks).toEqual([]);
    expect(loaded.event!.rerollBase!.event!.rerollBase!.marks).toEqual([]);
    expect(items.get(RUN_KEY)).toBe(serialized);
    expect(loaded.v).toBe(1);
  });

  test("an old pending reroll cannot restore undefined marks", () => {
    const run = fresh();
    run.phase = "event";
    run.sem = 2;
    run.talents = ["dierci"];
    run.event = { def: EVENTS.find((event) => event.id === "ms_cet")! };
    run.rng.checks = [4294967295, 4294967295, 0, 0];
    const failed = reduce(run, { t: "choose", index: 0 });
    Reflect.deleteProperty(failed, "marks");
    Reflect.deleteProperty(failed.event!.rerollBase!, "marks");
    writeRun(failed);
    const loaded = readRun()!;
    loaded.rng.checks = [0, 0, 0, 0];
    const rerolled = reduce(loaded, { t: "reroll" });
    expect(rerolled.event?.result?.ok).toBe(true);
    expect(rerolled.marks.map((mark) => mark.id)).toEqual(["mark_cet_notes"]);
  });

  test("round-trips recorded marks, consumed counterparts and cached AI metadata", () => {
    const run = fresh();
    run.marks = [
      { id: "mark_window", sem: 0, line: "玩家入学时挑了靠窗的床，也接下了关窗的任务。" },
    ];
    run.seen.push("callback_window");
    run.ai[2] = {
      scene: EVENTS.find((event) => event.id === "callback_window")!,
      callbackMarkId: "mark_window",
      usedScene: true,
    };
    expect(writeRun(run)).toBe(true);
    expect(readRun()).toEqual(run);
  });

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

describe("semester goal save compatibility", () => {
  const keys = ["goal_night_cards", "goal_card_spent", "goals_kept", "goals_missed"] as const;

  function oldGoalFields(run: RunState): void {
    Reflect.deleteProperty(run, "goal");
    for (const key of keys) Reflect.deleteProperty(run.counters, key);
    if (run.finals?.result) Reflect.deleteProperty(run.finals.result, "goal");
  }

  test.each(["semIntro", "plan", "finals", "finalsResult"] as const)(
    "defaults old %s saves without adding a retroactive goal or changing stored data",
    (phase) => {
      const run = fresh();
      run.phase = phase;
      run.sem = 3;
      run.money = 4321;
      run.counters.spent = 987;
      run.scoresBySem = [71, 82, 66];
      run.gpaBySem = [2.7, 3.3, 2.3];
      if (phase === "finals" || phase === "finalsResult") {
        run.finals = {
          options: ["cram", "zen"],
          ...(phase === "finalsResult"
            ? { result: { strategy: "zen" as const, score: 88, gp: 3.7, goal: null } }
            : {}),
        };
      }
      const expected = structuredClone(run);
      oldGoalFields(run);
      const serialized = JSON.stringify(run);
      items.set(RUN_KEY, serialized);
      const loaded = readRun();
      expect(loaded).toEqual(expected);
      expect(loaded!.goal).toBeNull();
      for (const key of keys) expect(loaded!.counters[key]).toBe(0);
      expect(loaded!.rng).toEqual(run.rng);
      expect(items.get(RUN_KEY)).toBe(serialized);
      expect(loaded!.v).toBe(1);
      expect(STORAGE_VERSION).toBe(1);
    },
  );

  test("defaults goals, counters and result receipts through outcome reroll snapshots", () => {
    const run = fresh();
    const base = fresh();
    const nestedBase = fresh();
    run.phase = "outcome";
    base.phase = "event";
    nestedBase.sem = 2;
    nestedBase.finals = {
      options: ["zen"],
      result: { strategy: "zen", score: 77, gp: 3, goal: null },
    };
    base.event = { def: EVENTS[0]!, rerollBase: nestedBase };
    run.event = {
      def: EVENTS[0]!,
      picked: 0,
      result: { ok: false, text: [], deltas: [], canReroll: true },
      rerollBase: base,
    };
    const expected = structuredClone(run);
    for (const node of [run, base, nestedBase]) oldGoalFields(node);
    const serialized = JSON.stringify(run);
    items.set(RUN_KEY, serialized);
    const loaded = readRun();
    expect(loaded).toEqual(expected);
    for (const node of [
      loaded!,
      loaded!.event!.rerollBase!,
      loaded!.event!.rerollBase!.event!.rerollBase!,
    ]) {
      expect(node.goal).toBeNull();
      for (const key of keys) expect(node.counters[key]).toBe(0);
    }
    expect(loaded!.event!.rerollBase!.event!.rerollBase!.finals!.result!.goal).toBeNull();
    expect(items.get(RUN_KEY)).toBe(serialized);
  });

  test("defaults only missing counters and preserves accumulated values", () => {
    const run = fresh();
    run.counters.goal_night_cards = 13;
    run.counters.goals_kept = 4;
    Reflect.deleteProperty(run.counters, "goal_card_spent");
    Reflect.deleteProperty(run.counters, "goals_missed");
    writeRun(run);
    expect(readRun()!.counters).toEqual({ ...run.counters, goal_card_spent: 0, goals_missed: 0 });
  });

  test("round-trips a detached active goal baseline and cumulative counters unchanged", () => {
    const run = fresh();
    run.phase = "plan";
    run.sem = 4;
    run.counters = {
      goal_night_cards: 11,
      goal_card_spent: 7200,
      goals_kept: 2,
      goals_missed: 1,
      combo_juan: 5,
      tag_track: 8,
      breakdowns: 3,
    };
    run.goal = { id: "combos", base: goalBase(run) };
    run.money += 500;
    run.npcs[run.roommates[0]].affinity += 7;
    run.counters.combo_juan = (run.counters.combo_juan ?? 0) + 1;
    expect(writeRun(run)).toBe(true);
    const loaded = readRun();
    expect(loaded).toEqual(run);
    expect(loaded!.goal).toEqual(run.goal);
    expect(loaded!.goal!.base.combos.juan).toBe(5);
    expect(loaded!.goal!.base.money).toBe(run.money - 500);
  });

  test.each([true, false])(
    "round-trips the kept=%s receipt while the active goal stays cleared",
    (kept) => {
      const run = fresh();
      run.phase = "finalsResult";
      run.goal = null;
      run.finals = {
        options: ["zen"],
        result: { strategy: "zen", score: 86, gp: 3.7, goal: { id: "finals_score", kept } },
      };
      run.counters[kept ? "goals_kept" : "goals_missed"] = 1;
      expect(writeRun(run)).toBe(true);
      expect(readRun()).toEqual(run);
      expect(readRun()!.finals!.result!.goal).toEqual({ id: "finals_score", kept });
    },
  );

  test("preserves active goals and receipts within nested reroll snapshots", () => {
    const run = fresh();
    const base = fresh();
    const nestedBase = fresh();
    run.goal = { id: "empty_nights", base: goalBase(run) };
    base.goal = { id: "save_money", base: goalBase(base) };
    base.counters.goal_card_spent = 321;
    nestedBase.finals = {
      options: ["zen"],
      result: { strategy: "zen", score: 90, gp: 4, goal: { id: "no_skips", kept: true } },
    };
    nestedBase.counters.goals_kept = 1;
    base.event = { def: EVENTS[0]!, rerollBase: nestedBase };
    run.event = { def: EVENTS[0]!, rerollBase: base };
    expect(writeRun(run)).toBe(true);
    expect(readRun()).toEqual(run);
  });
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
