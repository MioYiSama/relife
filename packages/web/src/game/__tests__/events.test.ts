import { describe, expect, test, vi } from "vite-plus/test";

import { EVENTS, EVENT_BY_ID } from "@/content";
import crises, { getRetakeEvent } from "@/content/events/crisis";
import { MAJORS } from "@/content/majors";
import { readRun, RUN_KEY } from "@/store/persist";

import { BALANCE, SLOTS } from "../balance";
import { emptyBoard, prepareBoard } from "../board";
import { matches } from "../cond";
import { applyEffects } from "../effects";
import { newRun, reduce, cardPreview } from "../engine";
import {
  milestone,
  pickEvent,
  pickPing,
  resolveChoice,
  checkProbability,
  choiceViews,
  takeDueForcedEvent,
} from "../events";
import { STREAMS } from "../rng";
import type { EventDef, RoommateId, RunState } from "../types";
const fresh = () =>
  newRun("events", { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 }, { daily: false });
const scene: EventDef = {
  id: "test_scene",
  kind: "scene",
  pool: "daily",
  title: "检定",
  text: ["测试"],
  choices: [
    {
      label: "试一试",
      check: { attr: "xueshi", dc: 100 },
      ok: { text: ["成功"], effects: [{ money: 50 }] },
      fail: { text: ["失败"], effects: [{ money: -50 }] },
    },
  ],
};
const ping: EventDef = {
  ...structuredClone(scene),
  id: "test_ping",
  kind: "ping",
  pool: "ping",
  choices: [{ label: "继续", ok: { text: ["继续"], effects: [] } }],
};
const finalSemester = (turn = 0) => {
  const s = fresh();
  s.aiEnabled = false;
  s.sem = 7;
  s.turn = turn;
  s.trackTier = "F";
  s.forcedQueue = [];
  return s;
};
const chooseAvailable = (s: RunState) =>
  reduce(s, { t: "choose", index: choiceViews(s).find((choice) => choice.available)!.index });

const seniorRun = () => {
  const s = fresh();
  s.meta = {
    ...s.meta,
    runs: 1,
    lastRun: {
      name: "旧同学",
      majorId: "cs",
      endingId: "ordinary",
      topCardId: "coffee",
      track: "job",
      attrs: { xueshi: 30, renyuan: 25, tipo: 20, linggan: 35, yueli: 40 },
      flags: { own_choice: true },
      counters: { cardsPlayed: 12 },
    },
  };
  s.sem = 0;
  s.turn = 2;
  s.phase = "plan";
  s.talents = [];
  s.luck = 0;
  s.stress = 20;
  s.attrs.yueli = 20;
  s.forcedQueue = [];
  for (const id of s.roommates) s.npcs[id].affinity = 20;
  return s;
};
const seniorBranches = [
  { index: 0, flag: "senior_kept", otherFlag: "senior_declined", id: "rare_senior_kept" },
  { index: 1, flag: "senior_declined", otherFlag: "senior_kept", id: "rare_senior_declined" },
] as const;
function assertSeniorChoice(s: RunState, index: number): void {
  const before = structuredClone(s);
  const branch = seniorBranches[index]!;
  expect(resolveChoice(s, index)).toBe(true);
  const cardsAfter = [...s.deck, ...s.discard, ...s.hand].filter((id) => id === "coffee").length;
  const cardsBefore = [...before.deck, ...before.discard, ...before.hand].filter(
    (id) => id === "coffee",
  ).length;
  expect(cardsAfter - cardsBefore).toBe(index === 0 ? 1 : 0);
  expect(s.flags[branch.flag]).toBe(true);
  expect(s.flags[branch.otherFlag]).toBeUndefined();
  expect(s.luck - before.luck).toBe(index === 0 ? 0 : 2);
  expect(s.attrs.yueli - before.attrs.yueli).toBe(index === 0 ? 0 : 3);
  expect(s.stress).toBe(before.stress);
  expect(s.flags.said_no).toBe(index === 0 ? undefined : true);
  expect(s.forcedQueue).toEqual([{ id: branch.id, due: { sem: 5, turn: 0 } }]);
  expect(s.meta).toEqual(before.meta);
}

describe("senior's timetable", () => {
  test.each(seniorBranches)("initial choice $index has its own reward and queue", ({ index }) => {
    const s = seniorRun();
    pickEvent(s);
    expect(s.event?.def.id).toBe("rare_senior");
    assertSeniorChoice(s, index);
  });

  test.each(seniorBranches)(
    "defers $id past the fixed milestone and delivers once",
    ({ index, id }) => {
      const s = seniorRun();
      pickEvent(s);
      resolveChoice(s, index);
      s.sem = 5;
      s.turn = 0;
      pickEvent(s);
      expect(s.event?.def.id).toBe("ms_midway");
      expect(s.forcedQueue).toEqual([{ id, due: { sem: 5, turn: 0 } }]);
      resolveChoice(s, 0);
      s.turn = 1;
      pickEvent(s);
      expect(s.event?.def.id).toBe(id);
      expect(s.forcedQueue).toEqual([]);
      expect(resolveChoice(s, 0)).toBe(true);
      expect(s.seen.filter((seen) => seen === id)).toHaveLength(1);
      pickEvent(s);
      expect(s.event?.def.id).not.toBe(id);
      expect(s.forcedQueue).toEqual([]);
    },
  );

  test.each([0, 1])("kept outcome %i preserves or removes every inherited card type", (index) => {
    const s = seniorRun();
    s.flags.senior_kept = true;
    s.deck = ["coffee", "rest", "coffee"];
    s.discard = ["lib", "coffee", "coffee"];
    s.hand = ["coffee", "rest", null, "coffee"];
    const before = structuredClone(s);
    const template = structuredClone(EVENT_BY_ID.rare_senior_kept!);
    s.event = { def: milestone(s, "rare_senior_kept") };
    expect(s.event.def.choices[1]!.ok.effects).toEqual([{ removeCard: "coffee" }, { stress: -4 }]);
    expect(resolveChoice(s, index)).toBe(true);
    expect(s.deck).toEqual(index === 0 ? before.deck : ["rest"]);
    expect(s.discard).toEqual(index === 0 ? before.discard : ["lib"]);
    expect(s.hand).toEqual(index === 0 ? before.hand : [null, "rest", null, null]);
    expect(s.stress).toBe(before.stress + (index === 0 ? 0 : -4));
    expect(s.flags.senior_kept).toBe(true);
    expect(s.meta).toEqual(before.meta);
    expect(EVENT_BY_ID.rare_senior_kept).toEqual(template);
    expect(template.choices[1]!.ok.effects).toEqual([{ stress: -4 }]);
  });

  test("kept materialization requires the captured previous run", () => {
    expect(() => milestone(fresh(), "rare_senior_kept")).toThrow(
      "Senior follow-up requires the captured previous run",
    );
  });

  test.each([0, 1])("declined outcome %i exchanges experience for roommate affinity", (index) => {
    const s = seniorRun();
    s.flags.senior_declined = true;
    const before = structuredClone(s);
    s.event = { def: milestone(s, "rare_senior_declined") };
    expect(resolveChoice(s, index)).toBe(true);
    expect(s.attrs.yueli - before.attrs.yueli).toBe(index === 0 ? 2 : 0);
    for (const id of s.roommates)
      expect(s.npcs[id].affinity - before.npcs[id].affinity).toBe(index === 0 ? 0 : 2);
    expect([s.deck, s.discard, s.hand]).toEqual([before.deck, before.discard, before.hand]);
    expect(s.meta).toEqual(before.meta);
    expect(s.desk).toEqual(before.desk);
    expect(s.deskNote).toEqual(before.deskNote);
    expect(s.stress).toBe(before.stress);
  });

  test.each([
    { senior_kept: true },
    { senior_declined: true },
    { senior_kept: true, senior_declined: true },
  ])("history %j never enables a random follow-up but queues bypass the sentinel", (flags) => {
    for (const { id, flag } of seniorBranches) {
      const s = seniorRun();
      Object.assign(s.flags, flags);
      for (const branch of seniorBranches)
        expect(matches(s, EVENT_BY_ID[branch.id]!.when)).toBe(false);
      s.flags[flag] = true;
      s.sem = 5;
      s.turn = 1;
      s.forcedQueue = [{ id, due: { sem: 5, turn: 0 } }];
      pickEvent(s);
      expect(s.event?.def.id).toBe(id);
      expect(s.forcedQueue).toEqual([]);
      expect(resolveChoice(s, 0)).toBe(true);
    }
  });

  test("pre-feature v1 saves load unchanged and resume either new choice", () => {
    const oldRun = seniorRun();
    const serialized = JSON.stringify(oldRun);
    const storage = new Map([[RUN_KEY, serialized]]);
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => storage.get(key) ?? null,
      removeItem: (key: string) => storage.delete(key),
    });
    try {
      const loaded = readRun();
      expect(loaded).toEqual(oldRun);
      expect(storage.get(RUN_KEY)).toBe(serialized);
      expect(loaded?.flags.senior_kept).toBeUndefined();
      expect(loaded?.flags.senior_declined).toBeUndefined();
      expect(loaded?.forcedQueue).toEqual([]);
      for (const { index, id } of seniorBranches) {
        const s = structuredClone(loaded!);
        pickEvent(s);
        expect(s.event?.def.id).toBe("rare_senior");
        assertSeniorChoice(s, index);
        storage.set(RUN_KEY, JSON.stringify(s));
        const queued = readRun();
        expect(queued).toEqual(s);
        queued!.sem = 5;
        queued!.turn = 1;
        pickEvent(queued!);
        expect(queued!.event?.def.id).toBe(id);
        storage.set(RUN_KEY, JSON.stringify(queued));
        expect(readRun()).toEqual(queued);
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("promise invitations", () => {
  const offers = ["sport", "eat", "study", "game", "social", "fun", "rest"] as const;
  function isolatedOffer(tag: (typeof offers)[number], turn = 0): RunState {
    const s = fresh();
    const event = EVENT_BY_ID["ping_promise_" + tag]!;
    s.sem = 1;
    s.turn = turn;
    s.phase = "plan";
    s.aiEnabled = false;
    s.roommates = [
      event.speaker as RoommateId,
      ...s.roommates.filter((npc) => npc !== event.speaker).slice(0, 2),
    ] as RunState["roommates"];
    s.seen = EVENTS.filter((e) => e.id !== event.id).map((e) => e.id);
    s.rng.events = [0, 0, 0, 0];
    return s;
  }

  test("concrete creation has no immediate affinity effect or RNG draws", () => {
    const s = fresh();
    const before = structuredClone(s);
    expect(applyEffects(s, [{ promise: "study", npc: "ziheng" }])).toEqual([]);
    expect(s.promise).toEqual({ tag: "study", npc: "ziheng" });
    expect(s.flags.promise_active).toBe(true);
    expect(s.npcs).toEqual(before.npcs);
    expect(s.rng).toEqual(before.rng);
    expect(applyEffects(s, [{ promise: "rest", npc: "roommate_random" }])).toEqual([]);
    expect(s.promise).toEqual({ tag: "study", npc: "ziheng" });
    expect(s.rng).toEqual(before.rng);
  });

  test("random roommate is resolved once on misc and stays fixed through settlement", () => {
    let s = fresh();
    s.talents = [];
    const before = structuredClone(s);
    expect(applyEffects(s, [{ promise: "rest", npc: "roommate_random" }])).toEqual([]);
    const npc = s.promise!.npc;
    expect(s.roommates).toContain(npc);
    expect(s.npcs).toEqual(before.npcs);
    expect(s.rng.misc).not.toEqual(before.rng.misc);
    for (const stream of STREAMS.filter((stream) => stream !== "misc"))
      expect(s.rng[stream]).toEqual(before.rng[stream]);
    const after = structuredClone(s.rng);
    applyEffects(s, [{ promise: "study", npc: "roommate_random" }]);
    applyEffects(s, [{ promise: "study", npc: "ziheng" }]);
    expect(s.rng).toEqual(after);
    expect(s.promise).toEqual({ tag: "rest", npc });
    s.phase = "plan";
    s.board = emptyBoard();
    for (const slot of SLOTS) s.board[slot].block = "tangping";
    s.board.am = {};
    s.hand = ["rest"];
    s = reduce(s, { t: "place", hand: 0, slot: "am" });
    const settled = reduce(s, { t: "commitWeek" });
    expect(settled.resolve.at(-1)?.deltas).toEqual([{ npc, value: BALANCE.promise.keep }]);
    expect(settled.promise).toBeNull();
  });

  test.each(offers)("%s invitation respects timing, roommates and the active guard", (tag) => {
    for (const turn of [0, 1]) {
      const s = isolatedOffer(tag, turn);
      expect(pickPing(s)).toBe(true);
      expect(s.event!.def.id).toBe("ping_promise_" + tag);
      expect(choiceViews(s)[0]!.available).toBe(true);
    }
    const lastWeek = isolatedOffer(tag, 2);
    expect(pickPing(lastWeek)).toBe(false);
    const active = isolatedOffer(tag);
    applyEffects(active, [{ promise: "rest", npc: "shenmo" }]);
    expect(pickPing(active)).toBe(false);
    const absent = isolatedOffer(tag);
    const speaker = EVENT_BY_ID["ping_promise_" + tag]!.speaker!;
    absent.roommates = (
      ["ziheng", "duoduo", "xiaoman", "yiwei", "tangguo", "shenmo"] as RoommateId[]
    )
      .filter((npc) => npc !== speaker)
      .slice(0, 3) as RunState["roommates"];
    expect(pickPing(absent)).toBe(false);
    const stale = isolatedOffer(tag);
    expect(pickPing(stale)).toBe(true);
    stale.turn = 2;
    expect(resolveChoice(stale, 0)).toBe(false);
    stale.turn = 1;
    applyEffects(stale, [{ promise: "rest", npc: "shenmo" }]);
    expect(resolveChoice(stale, 0)).toBe(false);
  });

  test("acceptance survives acknowledgment into next plan, not the accepting week's tags", () => {
    let s = isolatedOffer("study");
    expect(pickPing(s)).toBe(true);
    s.flags.played_study = true;
    s.talents = [];
    s.npcs.ziheng.affinity = 40;
    s = reduce(s, { t: "choose", index: 0 });
    expect(s.phase).toBe("outcome");
    expect(s.event!.result!.deltas).toEqual([]);
    expect(s.promise).toEqual({ tag: "study", npc: "ziheng" });
    expect(s.npcs.ziheng.affinity).toBe(40);
    expect(s.counters.promises_kept ?? 0).toBe(0);
    s = reduce(s, { t: "ack" });
    expect(s.phase).toBe("plan");
    expect(s.turn).toBe(1);
    expect(s.promise).toEqual({ tag: "study", npc: "ziheng" });
    expect(s.flags.played_study).toBeUndefined();
    expect(s.flags.promise_active).toBe(true);
    for (const slot of SLOTS) s.board[slot] = { block: "tangping" };
    s = reduce(s, { t: "commitWeek" });
    expect(s.counters.promises_broken).toBe(1);
    expect(s.npcs.ziheng.affinity).toBe(40 - BALANCE.promise.miss);
    expect(s.promise).toBeNull();
  });

  test.each(offers)("refusing %s costs no affinity and records said_no", (tag) => {
    const s = isolatedOffer(tag);
    expect(pickPing(s)).toBe(true);
    const before = structuredClone(s.npcs);
    expect(resolveChoice(s, 1)).toBe(true);
    expect(s.flags.said_no).toBe(true);
    expect(s.promise).toBeNull();
    expect(s.flags.promise_active).toBe(false);
    expect(s.npcs).toEqual(before);
    expect(s.event!.result!.deltas).toEqual([]);
  });
});

describe("event orchestration", () => {
  test("fixed milestones displace rather than consume queued crises", () => {
    const s = fresh();
    s.forcedQueue = [{ id: "crisis_home", due: { sem: 0, turn: 0 } }];
    pickEvent(s);
    expect(s.event?.def.id).toBe("ms_junxun");
    expect(s.forcedQueue).toHaveLength(1);
    s.sem = 1;
    s.turn = 1;
    pickEvent(s);
    expect(s.event?.def.id).toBe("crisis_home");
    expect(s.forcedQueue).toHaveLength(0);
  });
  test.each(crises.map((event) => event.id))("repeats %s with only its body replaced", (id) => {
    const s = fresh();
    s.sem = 3;
    const registry = structuredClone(EVENT_BY_ID[id]!);
    const rng = structuredClone(s.rng);
    const first = milestone(s, id);
    expect(first.text).toEqual(registry.text);
    expect(s.seen).not.toContain(id);
    s.seen.push(id);
    const repeated = milestone(s, id);
    expect(repeated.text).toEqual(registry.again);
    expect(repeated.text).not.toEqual(first.text);
    expect(repeated.choices).toEqual(first.choices);
    expect(repeated).toEqual({ ...first, text: registry.again });
    if (id === "crisis_retake") {
      expect(repeated.choices[0]!.check).toEqual(
        getRetakeEvent(s.sem, MAJORS[s.majorId].difficulty).choices[0]!.check,
      );
    }
    expect(s.seen).toEqual([id]);
    expect(s.rng).toEqual(rng);
    repeated.text[0] = "改动当前正文";
    expect(EVENT_BY_ID[id]).toEqual(registry);
    expect(milestone(s, id).text).toEqual(registry.again);
  });
  test("resolving home makes its next occurrence use repeat copy", () => {
    const s = fresh();
    s.phase = "event";
    s.event = { def: milestone(s, "crisis_home") };
    expect(s.event.def.text).toEqual(EVENT_BY_ID.crisis_home!.text);
    expect(resolveChoice(s, s.event.def.choices.length - 1)).toBe(true);
    expect(s.phase).toBe("outcome");
    expect(s.seen).toContain("crisis_home");
    expect(milestone(s, "crisis_home").text).toEqual(EVENT_BY_ID.crisis_home!.again);
  });
  test("result outcome remains visible until ack, then its due crisis starts without time or RNG movement", () => {
    const s = finalSemester();
    const waiting = { id: "crisis_breakdown", due: { sem: 7, turn: 0 } };
    s.forcedQueue = [waiting];
    pickEvent(s);
    expect(s.event?.def.id).toBe("ms_result");
    expect(s.forcedQueue).toEqual([waiting]);
    const outcome = reduce(s, { t: "choose", index: 0 });
    expect(outcome.phase).toBe("outcome");
    expect(outcome.event?.def.id).toBe("ms_result");
    expect(outcome.event?.result).toBeDefined();
    expect(outcome.forcedQueue).toEqual([waiting]);
    const next = reduce(outcome, { t: "ack" });
    expect(next.phase).toBe("event");
    expect(next.event).toEqual({ def: milestone(outcome, "crisis_breakdown") });
    expect(next.event?.picked).toBeUndefined();
    expect(next.event?.result).toBeUndefined();
    expect(next.event?.rerollBase).toBeUndefined();
    expect(next.forcedQueue).toEqual([]);
    expect([next.sem, next.turn]).toEqual([7, 0]);
    expect(next.rng).toEqual(outcome.rng);
  });
  test.each([
    [1, "ms_thesis"],
    [2, "ms_farewell"],
  ] as const)(
    "turn %i chains an overdue crisis after %s but retains future entries",
    (turn, id) => {
      const s = finalSemester(turn);
      const future = { id: "crisis_home", due: { sem: 8, turn: 0 } };
      const overdue = { id: "crisis_breakdown", due: { sem: 6, turn: 2 } };
      s.forcedQueue = [future, overdue];
      pickEvent(s);
      expect(s.event?.def.id).toBe(id);
      expect(s.forcedQueue).toEqual([future, overdue]);
      const outcome = chooseAvailable(s);
      expect(outcome.phase).toBe("outcome");
      expect(outcome.event?.def.id).toBe(id);
      expect(outcome.forcedQueue).toEqual([future, overdue]);
      const next = reduce(outcome, { t: "ack" });
      expect(next.phase).toBe("event");
      expect(next.event?.def.id).toBe("crisis_breakdown");
      expect(next.forcedQueue).toEqual([future]);
      expect([next.sem, next.turn]).toEqual([7, turn]);
      expect(next.rng).toEqual(outcome.rng);
    },
  );
  test.each(["crisis_breakdown", "ms_cet"])(
    "only one due %s chains before the guaranteed ping",
    (id) => {
      let s = finalSemester();
      s.aiEnabled = true;
      s.ai[7] = { ping: structuredClone(ping) };
      s.attrs.xueshi = 100;
      s.rng.checks = [0, 0, 0, 0];
      const second = { id: "crisis_home", due: { sem: 7, turn: 0 } };
      s.forcedQueue = [second, { id, due: { sem: 6, turn: 2 } }];
      pickEvent(s);
      s = reduce(chooseAvailable(s), { t: "ack" });
      expect(s.phase).toBe("event");
      expect(s.event?.def.id).toBe(id);
      expect(s.forcedQueue).toEqual([second]);
      expect(s.ai[7]?.usedPing).toBeUndefined();
      s = reduce(chooseAvailable(s), { t: "ack" });
      expect(s.phase).toBe("ping");
      expect(s.event?.def.id).toBe(ping.id);
      expect(s.ai[7]?.usedPing).toBe(true);
      expect(s.forcedQueue).toEqual([second]);
      expect([s.sem, s.turn]).toEqual([7, 0]);
      s = reduce(chooseAvailable(s), { t: "ack" });
      expect([s.sem, s.turn]).toEqual([7, 1]);
      expect(s.phase).toBe("plan");
      expect(s.forcedQueue).toEqual([second]);
    },
  );
  test.each([0, 1, 2])("turn %i shows ping directly when no forced event is due", (turn) => {
    const s = finalSemester(turn);
    s.aiEnabled = true;
    s.ai[7] = { ping: structuredClone(ping) };
    const future = { id: "crisis_home", due: { sem: 8, turn: 0 } };
    s.forcedQueue = [future];
    pickEvent(s);
    const next = reduce(chooseAvailable(s), { t: "ack" });
    expect(next.phase).toBe("ping");
    expect(next.event?.def.id).toBe(ping.id);
    expect(next.forcedQueue).toEqual([future]);
    expect([next.sem, next.turn]).toEqual([7, turn]);
  });
  test("taking a due entry keeps tie ordering, ignores future entries and does not activate it", () => {
    const s = finalSemester();
    const first = { id: "ms_cet", due: { sem: 6, turn: 2 } };
    const tied = { id: "crisis_home", due: { sem: 6, turn: 2 } };
    const future = { id: "crisis_sick", due: { sem: 7, turn: 1 } };
    s.forcedQueue = [future, first, tied];
    const before = structuredClone(s);
    expect(takeDueForcedEvent(s)?.id).toBe("ms_cet");
    expect(s.forcedQueue).toEqual([tied, future]);
    expect(s.event).toEqual(before.event);
    expect(s.phase).toBe(before.phase);
    expect(s.rng).toEqual(before.rng);
    expect(takeDueForcedEvent(s)?.id).toBe("crisis_home");
    expect(takeDueForcedEvent(s)).toBeUndefined();
    expect(s.forcedQueue).toEqual([future]);
  });
  test("AI injection never advances any RNG stream", () => {
    const s = fresh();
    const next = reduce(s, { t: "aiContent", sem: 1, scene });
    expect(next.rng).toEqual(s.rng);
    expect(s.ai[1]).toBeUndefined();
    let dailyPicks = 0;
    let authoredPicks = 0;
    for (let i = 0; i < 40; i++) {
      const state = newRun(
        "ai-" + i,
        { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 },
        { daily: false },
      );
      state.sem = 1;
      state.turn = 1;
      state.forcedQueue = [];
      const authored = structuredClone(state);
      const withAi = reduce(state, { t: "aiContent", sem: 1, scene });
      authored.aiEnabled = true;
      withAi.aiEnabled = true;
      pickEvent(authored);
      pickEvent(withAi);
      expect(withAi.rng).toEqual(authored.rng);
      if (authored.event?.def.pool === "daily") {
        dailyPicks++;
        expect(withAi.event?.def).toEqual(scene);
        expect(withAi.ai[1]?.usedScene).toBe(true);
      } else {
        authoredPicks++;
        expect(withAi.event?.def.id).toBe(authored.event?.def.id);
        expect(withAi.ai[1]?.usedScene).not.toBe(true);
      }
    }
    expect(dailyPicks).toBeGreaterThan(0);
    expect(authoredPicks).toBeGreaterThan(0);
  });
  test("a free pick plays an eligible arc beat once per semester", () => {
    const s = fresh();
    s.sem = 1;
    s.turn = 1;
    s.forcedQueue = [];
    s.npcs.yiwei = { met: true, affinity: 40, beat: 0, lastArcSem: -1 };
    pickEvent(s);
    expect(s.event?.def.id).toBe("arc_yiwei_1");

    const alreadyPlayed = fresh();
    alreadyPlayed.sem = 1;
    alreadyPlayed.turn = 1;
    alreadyPlayed.forcedQueue = [];
    alreadyPlayed.npcs.yiwei = { met: true, affinity: 40, beat: 0, lastArcSem: 1 };
    pickEvent(alreadyPlayed);
    expect(alreadyPlayed.event?.def.id).not.toBe("arc_yiwei_1");
  });
  test("the final beat of an arc is reachable in semester six", () => {
    const s = fresh();
    s.sem = 6;
    s.turn = 0;
    s.forcedQueue = [];
    s.npcs.yiwei = { met: true, affinity: 85, beat: 3, lastArcSem: 5 };
    pickEvent(s);
    expect(s.event?.def.id).toBe("arc_yiwei_4");
  });
  test("club offers are four distinct clubs and joining is bounded", () => {
    const s = fresh();
    s.phase = "event";
    s.event = { def: milestone(s, "ms_clubs") };
    expect(s.event.def.choices).toHaveLength(4);
    expect(reduce(s, { t: "choose", index: 0 })).toBe(s);
    const next = reduce(s, { t: "joinClubs", ids: [] });
    expect(next.npcs.xiazhi.met).toBe(true);
    expect(next.stress).toBe(s.stress - 5);
    expect(next.flags.said_no).toBe(true);
  });
  test("arc completion determines crush once and refuses set said_no", () => {
    const s = fresh();
    s.phase = "event";
    s.event = {
      def: {
        ...scene,
        id: "arc_xinghe_2",
        pool: "arc",
        arc: "xinghe",
        beat: 2,
        choices: [{ label: "先说不", sayNo: true, ok: { text: ["暂停"], effects: [] } }],
      },
    };
    resolveChoice(s, 0);
    expect(s.crush).toBe("xinghe");
    expect(s.flags.crush_xinghe).toBe(true);
    expect(s.flags.said_no).toBe(true);
    expect(s.npcs.xinghe.lastArcSem).toBe(0);
  });
  test("checks record extreme results and closest win", () => {
    const s = fresh();
    s.phase = "event";
    s.event = { def: structuredClone(scene) };
    s.attrs.xueshi = 0;
    s.rng.checks = [0, 0, 0, 0];
    expect(checkProbability(s, scene.choices[0]!)).toBe(0.05);
    resolveChoice(s, 0);
    expect(s.counters.checksWon).toBe(1);
    expect(s.counters.lowWins).toBe(1);
    expect(s.closestCheck?.prob).toBe(0.05);
  });
  test("failed checks reroll once and undo the failed outcome", () => {
    let s = fresh();
    s.talents = ["dierci"];
    s.phase = "event";
    s.event = { def: structuredClone(scene) };
    s.rng.checks = [4294967295, 4294967295, 0, 0];
    const money = s.money;
    s = reduce(s, { t: "choose", index: 0 });
    expect(s.event?.result?.ok).toBe(false);
    expect(s.money).toBe(money - 50);
    const again = reduce(s, { t: "reroll" });
    expect(again.counters.rerollsUsed).toBe(1);
    expect(again.money).toBe(money + (again.event?.result?.ok ? 50 : -50));
    expect(reduce(again, { t: "reroll" })).toBe(again);
  });
  test("last semester has permanent thesis and no taught classes", () => {
    const s = fresh();
    s.sem = 7;
    prepareBoard(s);
    expect(s.board.pm.block).toBe("biyeshe");
    expect(Object.values(s.board).some((b) => b.class)).toBe(false);
  });
  test("negative savings do not lock free choices or free cards", () => {
    const s = fresh();
    s.money = -100;
    s.phase = "event";
    s.event = { def: milestone(s, "crisis_retake") };
    expect(reduce(s, { t: "choose", index: 1 })).not.toBe(s);
    s.phase = "plan";
    s.board = { zao8: {}, am: {}, pm: {}, eve: {}, night: {}, weekend: {} };
    s.hand = ["rest"];
    expect(reduce(s, { t: "place", hand: 0, slot: "am" })).not.toBe(s);
  });
  test("roll-call foresight updates when earlier classes are skipped", () => {
    const s = fresh();
    s.phase = "plan";
    s.talents = ["yuzhimeng"];
    s.board = {
      zao8: { class: { skipped: false } },
      am: { class: { skipped: false } },
      pm: {},
      eve: {},
      night: {},
      weekend: {},
    };
    s.counters.roll_zao8 = 0.9;
    s.counters.roll_am = 0.3;
    const next = reduce(s, { t: "skipClass", slot: "zao8" });
    expect(next.board.am.class?.rollcall).toBe(true);
    expect(reduce(next, { t: "unskip", slot: "zao8" }).board.am.class?.rollcall).toBe(false);
    expect(next.rng).toEqual(s.rng);
  });
  test("fixed living costs count as spending even when the allowance exceeds them", () => {
    const s = fresh();
    s.phase = "plan";
    s.board = { zao8: {}, am: {}, pm: {}, eve: {}, night: {}, weekend: {} };
    s.talents = [];
    s.family = "normal";
    const next = reduce(s, { t: "commitWeek" });
    expect(next.counters.spent).toBe(BALANCE.economy.cost);
    expect(next.money - s.money).toBe(BALANCE.economy.allowance.normal - BALANCE.economy.cost);
  });
  test("card previews share effective settlement gains without mutating state or RNG", () => {
    const s = fresh();
    s.phase = "plan";
    s.talents = ["guomu"];
    s.stress = 70;
    s.board = {
      zao8: { block: "tangping" },
      am: {},
      pm: { block: "tangping" },
      eve: { block: "tangping" },
      night: { block: "tangping" },
      weekend: { block: "tangping" },
    };
    s.hand = ["lib"];
    const original = structuredClone(s);
    const preview = cardPreview(s, "lib", "am");
    expect(s).toEqual(original);
    const placed = reduce(s, { t: "place", hand: 0, slot: "am" });
    const next = reduce(placed, { t: "commitWeek" });
    expect(next.resolve.find((step) => step.kind === "card")?.deltas).toEqual(preview);
    expect(cardPreview(s, "phone").some((delta) => "key" in delta && delta.key === "yueli")).toBe(
      true,
    );
    expect(s.rng).toEqual(original.rng);
  });
  test("historical flags and maximum stress survive later recovery", () => {
    const s = fresh();
    applyEffects(s, [
      { flag: "dating" },
      { flag: "dating", value: false },
      { stress: 70 },
      { stress: -70 },
    ]);
    expect(s.flags.dating_ever).toBe(true);
    expect(s.counters.maxStress).toBe(90);
  });
});
