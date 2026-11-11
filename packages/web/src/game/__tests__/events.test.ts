import { describe, expect, test } from "vite-plus/test";

import { EVENT_BY_ID } from "@/content";
import crises, { getRetakeEvent } from "@/content/events/crisis";
import { MAJORS } from "@/content/majors";

import { BALANCE } from "../balance";
import { prepareBoard } from "../board";
import { applyEffects } from "../effects";
import { newRun, reduce, cardPreview } from "../engine";
import {
  milestone,
  pickEvent,
  resolveChoice,
  checkProbability,
  choiceViews,
  takeDueForcedEvent,
} from "../events";
import type { EventDef, RunState } from "../types";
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
