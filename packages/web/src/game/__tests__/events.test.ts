import { describe, expect, test } from "vite-plus/test";

import { BALANCE } from "../balance";
import { prepareBoard } from "../board";
import { applyEffects } from "../effects";
import { newRun, reduce, cardPreview } from "../engine";
import { milestone, pickEvent, resolveChoice, checkProbability } from "../events";
import type { EventDef } from "../types";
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
