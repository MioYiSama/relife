import { describe, expect, test } from "vite-plus/test";

import { EVENTS, ITEMS, NIGHT_TOPICS } from "@/content";
import { DESK_BUILTIN } from "@/content/desk";
import { MUTATORS } from "@/content/mutators";
import {
  EVENT_IDS,
  GOAL_IDS,
  ITEM_IDS,
  MUTATOR_IDS,
  NIGHT_TOPIC_IDS,
} from "@/content/reference-ids";

import { playUntil } from "../bot";
import { newRun } from "../engine";
import { GOALS, goalBase } from "../goals";
import { lastRun } from "../summary";
import type { EventDef, RunState } from "../types";
import { sanitizeMeta, validRun } from "../validate";

test("save-validation IDs match authored content without importing its bodies", () => {
  expect(Object.keys(EVENT_IDS).sort()).toEqual(EVENTS.map((event) => event.id).sort());
  expect(Object.keys(ITEM_IDS).sort()).toEqual(Object.keys(ITEMS).sort());
  expect(Object.keys(MUTATOR_IDS).sort()).toEqual(Object.keys(MUTATORS).sort());
  expect(Object.keys(GOAL_IDS).sort()).toEqual(GOALS.map((goal) => goal.id).sort());
  expect(Object.keys(NIGHT_TOPIC_IDS).sort()).toEqual(NIGHT_TOPICS.map((topic) => topic.id).sort());
});

const fresh = () =>
  newRun(
    "stale-save-008",
    { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 },
    { daily: false },
  );
test("saved goals validate their active and receipt IDs and snapshot references", () => {
  const state = fresh();
  state.goal = { id: "no_skips", base: goalBase(state) };
  expect(validRun(state)).toBe(true);
  const invalid = JSON.parse(JSON.stringify(state));
  invalid.goal.id = "removed_goal";
  expect(validRun(invalid)).toBe(false);
  invalid.goal.id = "no_skips";
  invalid.goal.base.combos.removed_combo = 1;
  expect(validRun(invalid)).toBe(false);
  invalid.goal.base.combos = {};
  invalid.goal.base.roommates[0].id = "removed_roommate";
  expect(validRun(invalid)).toBe(false);
  state.goal = null;
  state.finals = {
    options: ["zen"],
    result: { strategy: "zen", score: 80, gp: 3, goal: { id: "no_skips", kept: true } },
  };
  expect(validRun(state)).toBe(true);
  const invalidReceipt = JSON.parse(JSON.stringify(state));
  invalidReceipt.finals.result.goal.id = "removed_goal";
  expect(validRun(invalidReceipt)).toBe(false);
});

const plan = playUntil(fresh(), "grinder", "plan");
const ended = playUntil(fresh(), "grinder", "ending");
const scene: EventDef = {
  id: "ai_generated_opaque",
  kind: "scene",
  pool: "daily",
  scene: "dorm",
  speaker: "duoduo",
  title: "测试",
  text: ["测试"],
  choices: [{ label: "好", ok: { text: [], effects: [] } }],
};
const complete = () => {
  const state = structuredClone(plan);
  state.meta = {
    ...state.meta,
    lastRun: lastRun(ended),
    legacy: [{ kind: "talent", id: "zuotijia" }],
  };
  state.event = {
    def: structuredClone(scene),
    rerollBase: structuredClone(plan),
    result: { ok: true, text: [], deltas: [{ npc: "duoduo", value: 1 }] },
  };
  state.ai = { 0: { scene: structuredClone(scene), ping: structuredClone(scene) } };
  state.finals = {
    options: ["ask"],
    askNpc: "duoduo",
    result: { strategy: "ask", score: 1, gp: 1, goal: null },
  };
  state.items = ["thermos"];
  state.breakState = {
    options: ["home"],
    shopItems: ["thermos", "desk_lamp", "planner"],
    winter: true,
    result: { id: "home", deltas: [{ key: "money", value: 1 }], text: "" },
  };
  state.nightTalk = { npc: "duoduo", topic: NIGHT_TOPICS[0]!.id };
  state.desk = [structuredClone(DESK_BUILTIN[0]!)];
  state.deskNote = structuredClone(state.desk[0]!);
  state.dossier = structuredClone(ended.dossier);
  state.resolve = [
    {
      slot: "am",
      kind: "combo",
      label: "",
      sticker: "books",
      combo: "juan",
      deltas: [{ key: "xueshi", value: 1 }],
    },
  ];
  state.forcedQueue = [{ id: EVENTS[0]!.id, due: { sem: 1, turn: 1 } }];
  state.history = [{ sem: 0, turn: 0, stress: 0, full: false, cards: ["lib"] }];
  return state;
};

// Corrupt JSON, not engine types: each test owns a fresh serialized fixture.
const corrupt = (state: RunState, path: string, value: unknown): RunState => {
  const saved = JSON.parse(JSON.stringify(state));
  const keys = path.split(".");
  let target = saved;
  for (const key of keys.slice(0, -1)) target = target[key];
  target[keys.at(-1)!] = value;
  return saved;
};

describe("saved run references", () => {
  test("accepts absent item fields in old runs and nested snapshots without repairing them", () => {
    const run = complete();
    const base = run.event!.rerollBase!;
    base.breakState = structuredClone(run.breakState);
    for (const node of [run, base]) {
      Reflect.deleteProperty(node, "items");
      Reflect.deleteProperty(node.breakState!, "shopItems");
    }
    const before = structuredClone(run);
    expect(validRun(run)).toBe(true);
    expect(run).toEqual(before);
  });

  test("validates shelf references inside nested reroll snapshots", () => {
    const run = complete();
    run.event!.rerollBase!.breakState = structuredClone(run.breakState);
    expect(validRun(run)).toBe(true);
    for (const id of ["removed", "toString"]) {
      expect(validRun(corrupt(run, "event.rerollBase.breakState.shopItems", [id]))).toBe(false);
    }
  });
  test("accepts intake, real mid-run and ending states unchanged", () => {
    for (const state of [fresh(), plan, ended, complete()]) {
      const before = structuredClone(state);
      expect(validRun(state)).toBe(true);
      expect(validRun(JSON.parse(JSON.stringify(state)))).toBe(true);
      expect(state).toEqual(before);
    }
  });

  test.each([
    ["deck", ["__removed__"]],
    ["hand", ["__removed__"]],
    ["discard", ["__removed__"]],
    ["board.am.card", "__removed__"],
    ["majorId", "toString"],
    ["majorOptions", ["removed"]],
    ["adjustMajor", "removed"],
    ["talents", ["removed"]],
    ["talentOptions", ["removed"]],
    ["items", ["removed"]],
    ["items", ["toString"]],
    ["items", null],
    ["items", {}],
    ["items", [1]],
    ["family", "toString"],
    ["track", "removed"],
    ["trackTier", "C"],
    ["roommates", ["xinghe"]],
    ["npcs.removed", {}],
    ["npcs.duoduo", null],
    ["npcs", null],
    ["crush", "duoduo"],
    ["clubs", [{ id: "removed" }]],
    ["board", {}],
    ["board.removed", {}],
    ["board.am.block", "removed"],
    ["placedFrom", { removed: 0 }],
    ["resolve.0.slot", "removed"],
    ["resolve.0.combo", "removed"],
    ["resolve.0.deltas", [{ npc: "removed", value: 1 }]],
    ["resolve.0.deltas", [{ key: "removed", value: 1 }]],
    ["regrets", ["removed"]],
    ["finals.options", ["removed"]],
    ["finals.askNpc", "removed"],
    ["finals.result.strategy", "removed"],
    ["breakState.options", ["removed"]],
    ["breakState.shopItems", ["removed"]],
    ["breakState.shopItems", ["constructor"]],
    ["breakState.shopItems", null],
    ["breakState.shopItems", "thermos"],
    ["breakState.result.id", "removed"],
    ["breakState.result.deltas", [{ key: "removed" }]],
    ["nightTalk.npc", "removed"],
    ["nightTalk.topic", "removed"],
    ["forcedQueue.0.id", "toString"],
    ["history.0.cards", ["removed"]],
    ["history", null],
    ["dossier.endingId", "removed"],
    ["dossier.majorId", "removed"],
    ["dossier.titles", ["removed"]],
    ["dossier.combos", ["removed"]],
    ["dossier.regrets", [{ id: "removed" }]],
    ["dossier.npcLines", [{ npc: "removed", tier: 0 }]],
    ["dossier.npcLines", [{ npc: "duoduo", tier: 4 }]],
    ["dossier.track", "removed"],
    ["dossier.tier", "C"],
    ["dossier.rarity", "toString"],
    ["meta.lastRun.majorId", "removed"],
    ["meta.lastRun.endingId", "removed"],
    ["meta.lastRun.topCardId", "removed"],
    ["meta.lastRun.track", "removed"],
    ["meta.lastRun.attrs", {}],
    ["meta.lastRun.counters", { card_removed: 1 }],
    ["meta.legacy", [{ kind: "talent", id: "removed" }]],
    ["meta.legacy", [{ kind: "attr", attr: "removed" }]],
    ["meta.legacy", [{ kind: "money", amount: 3001 }]],
    ["attrs", {}],
    ["attrs.removed", 1],
    ["counters", { combo_removed: 1 }],
    ["counters", { card_toString: 1 }],
    ["event.rerollBase.deck", ["removed"]],
    ["event.rerollBase.items", ["removed"]],
    ["event.def.pool", "removed"],
    ["event.def.speaker", "removed"],
    ["event.def.scene", "removed"],
    ["event.def.arc", "removed"],
    ["event.def.choices.0.check", { attr: "removed" }],
    ["event.result.deltas", [{ npc: "removed" }]],
    ["ai.0.scene.speaker", "removed"],
    ["ai.0.ping.scene", "removed"],
    ["desk.0.majorId", "removed"],
    ["desk.0.endingId", "removed"],
    ["desk.0.templateId", -1],
    ["desk.0.templateId", 0.5],
    ["desk.0.words", [9999]],
    ["deskNote.templateId", 999],
    ["desk.0.words", null],
    ["deck", null],
    ["ai", null],
    ["resolve", null],
  ])("rejects stale or malformed %s (%j)", (path, value) => {
    expect(validRun(corrupt(complete(), path, value))).toBe(false);
  });

  test.each([
    { attr: "removed" },
    { major: ["removed"] },
    { club: "removed" },
    { track: ["removed"] },
    { talent: "removed" },
    { family: ["removed"] },
    { npc: "removed" },
    { beat: "removed" },
    { clubBeat: "removed" },
    { all: [{ any: [{ not: { attr: "removed" } }] }] },
  ])("walks embedded conditions %j", (condition) => {
    expect(validRun(corrupt(complete(), "event.def.when", condition))).toBe(false);
    expect(validRun(corrupt(complete(), "event.def.choices.0.when", condition))).toBe(false);
  });
  test.each([
    { attr: "removed" },
    { npc: "removed" },
    { promise: "removed", npc: "ziheng" },
    { promise: "study", npc: "removed" },
    { promise: "study", npc: "crush" },
    { promise: "study", npc: "roommates" },
    { meet: "removed" },
    { addCard: "removed" },
    { removeCard: "removed" },
    { joinClub: "removed" },
    { setTrack: "removed" },
    { setMajor: "removed" },
    { beat: "removed" },
    { queue: "removed" },
    { when: { npc: "removed" }, then: [] },
    { chance: 0.5, then: [], else: [{ addCard: "removed" }] },
  ])("walks both outcome branches and nested effects %j", (effect) => {
    for (const branch of ["ok", "fail"]) {
      expect(
        validRun(
          corrupt(complete(), `event.def.choices.0.${branch}`, {
            effects: [{ chance: 1, then: [effect] }],
          }),
        ),
      ).toBe(false);
    }
  });
  test("validates saved promises while accepting old missing fields", () => {
    const state = complete();
    for (const promise of [null, { tag: "study", npc: "ziheng" }, { tag: "club", npc: "shenmo" }])
      expect(validRun(corrupt(state, "promise", promise))).toBe(true);
    const old = structuredClone(state);
    Reflect.deleteProperty(old, "promise");
    expect(validRun(old)).toBe(true);
    for (const promise of [
      "study",
      {},
      { tag: "removed", npc: "ziheng" },
      { tag: "rest", npc: "roommate_random" },
      { tag: "rest", npc: "removed" },
    ])
      expect(validRun(corrupt(state, "promise", promise))).toBe(false);
    state.event!.def.choices[0]!.ok.effects = [
      { promise: "study", npc: "ziheng" },
      { promise: "rest", npc: "roommate_random" },
    ];
    expect(validRun(state)).toBe(true);
  });

  test("preserves generated ids, selector sentinels, null holes and opaque history", () => {
    const state = complete();
    state.hand.push(null);
    state.track = null;
    state.crush = null;
    state.seen = ["removed", "toString"];
    state.counters.opaque = 1;
    state.event!.def.id = "rare_senior";
    state.event!.def.when = { all: [{ npc: "crush" }, { beat: "crush" }] };
    state.event!.def.choices[0]!.ok.effects = [
      { npc: "crush", add: 1 },
      { npc: "roommate_random", add: 1 },
      { npc: "roommates", add: 1 },
      { when: { family: "normal" }, then: [{ beat: "duoduo" }], else: [{ beat: "band" }] },
    ];
    expect(validRun(state)).toBe(true);
    const missingNpc = structuredClone(state);
    Reflect.deleteProperty(missingNpc.npcs, "duoduo");
    expect(validRun(missingNpc)).toBe(false);
  });
});

const metaFixture = () => ({
  runs: 7,
  lastRun: lastRun(ended),
  legacy: [{ kind: "talent" as const, id: "zuotijia" as const }],
  regretsResolved: 4,
  endings: { ordinary: 3 },
  titles: ["zao8"],
  combos: ["juan"],
  dailyDone: { "20261111": "ordinary" },
  deskSeen: [structuredClone(DESK_BUILTIN[0]!)],
  legacySlots: 1,
  settings: { sound: false, ai: true },
  clientId: "opaque",
  deskLiked: ["removed"],
  recordedRunIds: ["old"],
  extraDate: "2026-11-11",
});

describe("metadata sanitization", () => {
  test("preserves good complete metadata without mutation and is idempotent", () => {
    const meta = metaFixture();
    const before = structuredClone(meta);
    expect(sanitizeMeta(meta)).toEqual(meta);
    expect(sanitizeMeta(sanitizeMeta(meta))).toEqual(meta);
    expect(meta).toEqual(before);
    expect(sanitizeMeta(meta)).not.toBe(meta);
  });
  test.each(["majorId", "endingId", "topCardId", "track"])(
    "nulls a last run with stale %s",
    (key) => {
      const meta = metaFixture();
      Reflect.set(meta.lastRun, key, "removed");
      expect(sanitizeMeta(meta).lastRun).toBeNull();
    },
  );
  test.each(["attrs", "counters"])("nulls a last run with stale %s keys", (key) => {
    const meta = metaFixture();
    Reflect.set(meta.lastRun, key, key === "attrs" ? { removed: 1 } : { combo_removed: 1 });
    expect(sanitizeMeta(meta).lastRun).toBeNull();
  });
  test("filters before applying slots and retains archive counts and unrelated values", () => {
    const meta = metaFixture();
    Object.assign(meta, {
      legacy: [
        { kind: "talent", id: "removed" },
        { kind: "attr", attr: "removed" },
        { kind: "money", amount: 200 },
        { kind: "talent", id: "zuotijia" },
      ],
      endings: { ordinary: 3, removed: 9 },
      titles: ["removed", "zao8"],
      combos: ["removed", "juan"],
      dailyDone: { "20261111": "removed", old: "ordinary" },
      deskSeen: [{ ...meta.deskSeen[0], templateId: 999 }, ...meta.deskSeen],
    });
    const before = structuredClone(meta);
    const result = sanitizeMeta(meta);
    expect(result).toEqual({
      ...metaFixture(),
      legacy: [{ kind: "money", amount: 200 }],
      dailyDone: { old: "ordinary" },
    });
    expect(meta).toEqual(before);
    expect(sanitizeMeta(result)).toEqual(result);
  });
});
