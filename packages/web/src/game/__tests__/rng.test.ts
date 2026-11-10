import { describe, expect, test } from "vite-plus/test";

import { choiceViews, newRun, reduce } from "../engine";
import {
  chance,
  createRng,
  int,
  pick,
  random,
  sfc32,
  shuffle,
  STREAMS,
  weighted,
  xmur3,
} from "../rng";
import type { Action, MetaSnapshot, RngState, RunState } from "../types";

const META: MetaSnapshot = { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 };

function start(seed = "deterministic-run"): RunState {
  let state = newRun(seed, META, { daily: false, runId: "test-run", aiEnabled: false });
  state = reduce(state, { t: "pickMajor", major: state.majorOptions[0]! });
  state = reduce(state, { t: "pickTalents", ids: state.talentOptions.slice(0, 2) });
  expect(state.phase).toBe("dorm");
  state = reduce(state, { t: "choose", index: 0 });
  state = reduce(state, { t: "ack" });
  expect(state.phase).toBe("semIntro");
  return reduce(state, { t: "ack" });
}

function nextAction(state: RunState): Action {
  switch (state.phase) {
    case "plan":
      return { t: "commitWeek" };
    case "event":
    case "ping":
      if (state.event?.def.special === "clubs") return { t: "joinClubs", ids: [] };
      return { t: "choose", index: choiceViews(state).find((choice) => choice.available)!.index };
    case "finals":
      return { t: "finalsStrategy", id: "zen" };
    case "break":
      return { t: "pickBreak", id: "home" };
    default:
      return { t: "ack" };
  }
}

function frozen<T>(value: T): T {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) frozen(child);
    Object.freeze(value);
  }
  return value;
}

describe("xmur3 and sfc32", () => {
  test("hash generators restart deterministically and advance independently", () => {
    const first = xmur3("seed:deck");
    const second = xmur3("seed:deck");
    const values = Array.from({ length: 8 }, () => first());
    expect(Array.from({ length: 8 }, () => second())).toEqual(values);
    expect(new Set(values).size).toBe(8);
    for (const value of values) {
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(2 ** 32);
    }
    expect(xmur3("seed:class")()).not.toBe(values[0]);
  });

  test("matches the sfc32 transition vector and mutates the supplied tuple", () => {
    const state: RngState = [1, 2, 3, 4];
    expect(sfc32(state)).toBe(7 / 2 ** 32);
    expect(state).toEqual([2, 27, 6291463, 5]);
    expect(sfc32(state)).toBe(34 / 2 ** 32);
    expect(state[3]).toBe(6);
  });

  test("wraps signed arithmetic back to uint32 and remains in [0, 1)", () => {
    const state: RngState = [0xffffffff, 0xffffffff, 0xffffffff, 0xffffffff];
    expect(sfc32(state)).toBe(0xfffffffd / 2 ** 32);
    for (let i = 0; i < 256; i++) {
      const value = sfc32(state);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
      for (const word of state) expect(word >>> 0).toBe(word);
    }
  });
});

describe("named random streams", () => {
  test("initializes all eight streams from seed + colon + stream", () => {
    const rng = createRng("daily-20261110");
    expect(Object.keys(rng)).toEqual(STREAMS);
    for (const stream of STREAMS) {
      const hash = xmur3(`daily-20261110:${stream}`);
      expect(rng[stream]).toEqual([hash(), hash(), hash(), hash()]);
    }
    expect(new Set(STREAMS.map((stream) => JSON.stringify(rng[stream]))).size).toBe(8);
    expect(createRng("another-seed")).not.toEqual(rng);
  });

  test("advancing any stream leaves every other stream untouched", () => {
    for (const stream of STREAMS) {
      const state = { rng: createRng("isolated") };
      const before = structuredClone(state.rng);
      random(state, stream);
      expect(state.rng[stream]).not.toEqual(before[stream]);
      for (const other of STREAMS.filter((name) => name !== stream)) {
        expect(state.rng[other]).toEqual(before[other]);
      }
    }
  });

  test("int includes both endpoints, pick follows the same draw, chance uses a strict boundary", () => {
    const state = { rng: createRng("helpers") };
    state.rng.misc = [0, 0, 0, 0];
    expect(int(state, "misc", -3, 3)).toBe(-3);
    state.rng.misc = [0xffffffff, 0, 0, 0];
    expect(int(state, "misc", -3, 3)).toBe(3);
    state.rng.misc = [0, 0, 0, 0];
    expect(pick(state, "misc", ["first", "last"])).toBe("first");
    expect(chance(state, "misc", 0)).toBe(false);
    expect(chance(state, "misc", 1)).toBe(true);
    state.rng.misc = [0x80000000, 0, 0, 0];
    expect(chance(state, "misc", 0.5)).toBe(false);
  });

  test("weighted sampling honors zero weights and cumulative boundaries", () => {
    const state = { rng: createRng("weighted") };
    const items = [
      { id: "zero", weight: 0 },
      { id: "one", weight: 1 },
      { id: "three", weight: 3 },
    ];
    state.rng.events = [0, 0, 0, 0];
    expect(weighted(state, "events", items, (item) => item.weight).id).toBe("one");
    state.rng.events = [0x40000000, 0, 0, 0];
    expect(weighted(state, "events", items, (item) => item.weight).id).toBe("three");
    state.rng.events = [0xffffffff, 0, 0, 0];
    expect(weighted(state, "events", items, (item) => item.weight).id).toBe("three");
  });

  test("shuffle is deterministic, copies input, preserves duplicates and consumes only deck", () => {
    const input = Object.freeze(["lib", "lib", "rest", "run", "game"]);
    const first = { rng: createRng("shuffle") };
    const second = { rng: createRng("shuffle") };
    const before = structuredClone(first.rng);
    const result = shuffle(first, "deck", input);
    expect(result).toEqual(shuffle(second, "deck", input));
    expect(result).not.toBe(input);
    expect([...result].sort()).toEqual([...input].sort());
    expect(input).toEqual(["lib", "lib", "rest", "run", "game"]);
    for (const stream of STREAMS.filter((name) => name !== "deck"))
      expect(first.rng[stream]).toEqual(before[stream]);
    expect(shuffle(first, "deck", [])).toEqual([]);
    expect(shuffle(first, "deck", ["only"])).toEqual(["only"]);
  });
});

describe("pure deterministic reducer and resume", () => {
  test("same seed, metadata and actions reproduce intake, board, rolls and subsequent semesters", () => {
    let left = start();
    let right = start();
    expect(left).toEqual(right);
    for (let i = 0; i < 140 && left.phase !== "ending"; i++) {
      const action = nextAction(left);
      left = reduce(left, action);
      right = reduce(right, action);
      expect(right).toEqual(left);
    }
    expect(left.sem).toBeGreaterThan(0);
    expect(left.history.length).toBeGreaterThanOrEqual(3);
    expect(left.gpaBySem.length).toBeGreaterThan(0);
  });

  test("valid actions do not mutate even a deeply frozen input or metadata", () => {
    const meta = frozen(structuredClone(META));
    const letter = frozen(newRun("pure", meta, { daily: false, aiEnabled: false }));
    const before = JSON.stringify(letter);
    const next = reduce(letter, { t: "pickMajor", major: letter.majorOptions[0]! });
    expect(next).not.toBe(letter);
    expect(next.phase).toBe("talents");
    expect(JSON.stringify(letter)).toBe(before);
    expect(meta).toEqual(META);
    const plan = frozen(start());
    const planBefore = JSON.stringify(plan);
    expect(reduce(plan, { t: "commitWeek" }).phase).toBe("resolve");
    expect(JSON.stringify(plan)).toBe(planBefore);
  });

  test("illegal and no-op actions return the exact original reference and consume no randomness", () => {
    const letter = newRun("illegal", META, { daily: false, aiEnabled: false });
    const illegal: Action[] = [
      { t: "ack" },
      { t: "commitWeek" },
      { t: "place", hand: 0, slot: "night" },
      { t: "skipClass", slot: "zao8" },
      { t: "unskip", slot: "zao8" },
      { t: "unplace", slot: "night" },
      { t: "redraw" },
      { t: "choose", index: 0 },
      { t: "pickTalents", ids: [] },
      { t: "joinClubs", ids: [] },
      { t: "reroll" },
      { t: "finalsStrategy", id: "cram" },
      { t: "pickBreak", id: "home" },
      { t: "nightTalkResult", npc: "ziheng", affinity: 1, stress: -1, line: "test" },
      { t: "setName", name: " " },
      { t: "setName", name: "1234567" },
      { t: "setName", name: letter.name },
      { t: "setAi", enabled: false },
      { t: "aiContent", sem: 0 },
    ];
    const before = JSON.stringify(letter);
    for (const action of illegal) expect(reduce(letter, action)).toBe(letter);
    expect(JSON.stringify(letter)).toBe(before);
    const talents = reduce(letter, { t: "pickMajor", major: letter.majorOptions[0]! });
    expect(reduce(talents, { t: "pickMajor", major: talents.majorId })).toBe(talents);
    expect(
      reduce(talents, {
        t: "pickTalents",
        ids: [talents.talentOptions[0]!, talents.talentOptions[0]!],
      }),
    ).toBe(talents);
    expect(reduce(talents, { t: "pickTalents", ids: talents.talentOptions.slice(0, 3) })).toBe(
      talents,
    );
  });

  test("JSON round-trip resumes with identical future state and all eight stream positions", () => {
    let original = start("save-resume");
    original = reduce(original, { t: "place", hand: 0, slot: "eve" });
    const restored = JSON.parse(JSON.stringify(original)) as RunState;
    expect(restored).toEqual(original);
    expect(restored.rng).not.toBe(original.rng);
    let resumed = restored;
    for (let i = 0; i < 100 && original.phase !== "ending"; i++) {
      const action = nextAction(original);
      original = reduce(original, action);
      resumed = reduce(resumed, action);
      expect(resumed).toEqual(original);
    }
    for (const stream of STREAMS) expect(resumed.rng[stream]).toEqual(original.rng[stream]);
  });

  test("toggling AI and attaching content never advances game RNG", () => {
    const state = start("ai-isolation");
    const content = state.event?.def ?? {
      id: "ai_test",
      kind: "scene" as const,
      pool: "daily" as const,
      title: "test",
      text: ["test"],
      choices: [{ label: "continue", ok: { text: ["test"], effects: [] } }],
    };
    const attached = reduce(state, { t: "aiContent", sem: 1, scene: content });
    const toggled = reduce(attached, { t: "setAi", enabled: true });
    expect(attached.rng).toEqual(state.rng);
    expect(toggled.rng).toEqual(state.rng);
    expect(state.ai).toEqual({});
    content.text.push("caller mutation");
    expect(attached.ai[1]!.scene!.text).not.toEqual(content.text);
  });
});
