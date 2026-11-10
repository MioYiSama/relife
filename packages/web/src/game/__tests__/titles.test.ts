import { describe, expect, test } from "vite-plus/test";

import { COMBOS } from "@/content/combos";

import { newRun } from "../engine";
import { TITLE_ORDER, titleIds, titleScore } from "../titles";
import type { RunState, TitleId } from "../types";

function base(): RunState {
  const state = newRun(
    "title-test",
    { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 },
    { daily: false, runId: "title-test", aiEnabled: false },
  );
  state.flags = { dating_ever: true, confessed: true };
  state.counters = {};
  state.attrs = { xueshi: 50, renyuan: 50, tipo: 50, linggan: 50, yueli: 50 };
  state.stress = 80;
  state.money = 5000;
  state.gpaBySem = [3];
  state.history = [];
  state.regrets = [];
  for (const npc of Object.values(state.npcs))
    Object.assign(npc, { met: true, affinity: 50, beat: 0 });
  return state;
}
const rows: { id: TitleId; pass: (s: RunState) => void; fail: (s: RunState) => void }[] = [
  {
    id: "zao8",
    pass: (s) => {
      s.counters.zao8Attended = 12;
    },
    fail: (s) => {
      s.counters.zao8Attended = 11;
    },
  },
  {
    id: "qiaoke",
    pass: (s) => {
      s.counters.skips = 15;
      s.counters.caught = 2;
    },
    fail: (s) => {
      s.counters.caught = 3;
    },
  },
  {
    id: "dianming",
    pass: (s) => {
      s.counters.caught = 6;
    },
    fail: (s) => {
      s.counters.caught = 5;
    },
  },
  {
    id: "dingzi",
    pass: (s) => {
      s.counters.tag_study = 30;
    },
    fail: (s) => {
      s.counters.tag_study = 29;
    },
  },
  {
    id: "aoye",
    pass: (s) => {
      s.counters.allnighters = 14;
    },
    fail: (s) => {
      s.counters.allnighters = 13;
    },
  },
  {
    id: "tuanchong",
    pass: (s) => {
      for (const npc of s.roommates) s.npcs[npc].affinity = 80;
    },
    fail: (s) => {
      s.npcs[s.roommates[0]].affinity = 79;
    },
  },
  {
    id: "yueguang",
    pass: (s) => {
      s.money = 199;
      s.counters.spent = 20000;
    },
    fail: (s) => {
      s.money = 200;
    },
  },
  {
    id: "jinku",
    pass: (s) => {
      s.money = 30000;
    },
    fail: (s) => {
      s.money = 29999;
    },
  },
  {
    id: "cike",
    pass: (s) => {
      s.gpaBySem = [3.8];
    },
    fail: (s) => {
      s.gpaBySem = [3.79];
    },
  },
  {
    id: "liushi",
    pass: (s) => {
      s.gpaBySem = [2];
    },
    fail: (s) => {
      s.gpaBySem = [2.4];
    },
  },
  {
    id: "yaxian",
    pass: (s) => {
      s.counters.edge = 3;
    },
    fail: (s) => {
      s.counters.edge = 2;
    },
  },
  {
    id: "lianzhao",
    pass: (s) => {
      for (const id of Object.keys(COMBOS).slice(0, 12)) s.counters[`combo_${id}`] = 5;
    },
    fail: (s) => {
      delete s.counters[`combo_${Object.keys(COMBOS)[0]}`];
    },
  },
  {
    id: "ganfanwang",
    pass: (s) => {
      s.counters.eat = 15;
    },
    fail: (s) => {
      s.counters.eat = 14;
    },
  },
  {
    id: "xiagu",
    pass: (s) => {
      s.counters.game = 20;
    },
    fail: (s) => {
      s.counters.game = 19;
    },
  },
  {
    id: "sheniu",
    pass: (s) => {
      s.attrs.renyuan = 85;
    },
    fail: (s) => {
      s.attrs.renyuan = 84;
    },
  },
  {
    id: "duxing",
    pass: (s) => {
      for (const npc of Object.values(s.npcs)) npc.affinity = 44;
    },
    fail: (s) => {
      s.npcs.ziheng.affinity = 45;
    },
  },
  {
    id: "yongdong",
    pass: (s) => {
      s.attrs.tipo = 85;
    },
    fail: (s) => {
      s.attrs.tipo = 84;
    },
  },
  {
    id: "penquan",
    pass: (s) => {
      s.attrs.linggan = 85;
    },
    fail: (s) => {
      s.attrs.linggan = 84;
    },
  },
  {
    id: "shimian",
    pass: (s) => {
      s.attrs.yueli = 85;
    },
    fail: (s) => {
      s.attrs.yueli = 84;
    },
  },
  {
    id: "liubian",
    pass: (s) => {
      for (const key of Object.keys(s.attrs) as (keyof RunState["attrs"])[]) s.attrs[key] = 65;
    },
    fail: (s) => {
      s.attrs.xueshi = 64;
    },
  },
  {
    id: "ouhuang",
    pass: (s) => {
      s.counters.lowWins = 4;
    },
    fail: (s) => {
      s.counters.lowWins = 3;
    },
  },
  {
    id: "feiqiu",
    pass: (s) => {
      s.counters.highLosses = 4;
    },
    fail: (s) => {
      s.counters.highLosses = 3;
    },
  },
  {
    id: "gangtie",
    pass: (s) => {
      s.stress = 69;
      s.counters.maxStress = 69;
      s.history = [{ sem: 0, turn: 0, stress: 69, full: false, cards: [] }];
    },
    fail: (s) => {
      s.counters.maxStress = 70;
    },
  },
  {
    id: "bengkui",
    pass: (s) => {
      s.counters.breakdowns = 2;
    },
    fail: (s) => {
      s.counters.breakdowns = 1;
    },
  },
  {
    id: "lianai",
    pass: (s) => {
      s.counters.dates = 10;
    },
    fail: (s) => {
      s.counters.dates = 9;
    },
  },
  {
    id: "solo",
    pass: (s) => {
      s.flags = {};
    },
    fail: (s) => {
      s.flags.confessed = true;
    },
  },
  {
    id: "dagong",
    pass: (s) => {
      s.counters.work = 12;
    },
    fail: (s) => {
      s.counters.work = 11;
    },
  },
  {
    id: "laomo",
    pass: (s) => {
      s.counters.tag_club = 16;
    },
    fail: (s) => {
      s.counters.tag_club = 15;
    },
  },
  {
    id: "foxi",
    pass: (s) => {
      s.counters.idle = 20;
    },
    fail: (s) => {
      s.counters.idle = 19;
    },
  },
  {
    id: "juanwang",
    pass: (s) => {
      s.attrs.xueshi = 85;
      s.history = [{ sem: 0, turn: 0, stress: 60, full: false, cards: [] }];
    },
    fail: (s) => {
      s.history[0]!.stress = 59;
    },
  },
  {
    id: "shijian",
    pass: (s) => {
      s.history = Array.from({ length: 16 }, (_, i) => ({
        sem: Math.floor(i / 3),
        turn: i % 3,
        stress: 20,
        full: true,
        cards: [],
      }));
    },
    fail: (s) => {
      s.history[0]!.full = false;
    },
  },
  {
    id: "shihuai",
    pass: (s) => {
      s.regrets = ["no_fail", "sea"];
      s.flags.saw_sea = true;
    },
    fail: (s) => {
      s.flags.saw_sea = false;
    },
  },
];

describe("C7 all 32 title predicates", () => {
  for (const row of rows) {
    test(`${row.id} exact boundary`, () => {
      const state = base();
      row.pass(state);
      expect(titleScore(state, row.id)).toBe(1);
      row.fail(state);
      expect(titleScore(state, row.id)).toBe(0);
    });
  }
  test("covers exactly the table", () => {
    expect(rows.map((row) => row.id)).toEqual(TITLE_ORDER);
  });
  test("equal scores preserve C7 order and only three positive scores survive", () => {
    const state = base();
    state.counters = { zao8Attended: 12, skips: 15, caught: 2, tag_study: 30, allnighters: 14 };
    expect(titleIds(state)).toEqual(["zao8", "qiaoke", "dingzi"]);
    state.counters = {};
    expect(titleIds(state)).toEqual([]);
  });
  test("conjunctive boundaries and historical dating cannot be forgotten", () => {
    const state = base();
    state.counters = { skips: 14, caught: 2, spent: 19999 };
    state.money = 0;
    expect(titleScore(state, "qiaoke")).toBe(0);
    expect(titleScore(state, "yueguang")).toBe(0);
    state.gpaBySem = [2.3];
    state.counters.failed = 1;
    expect(titleScore(state, "liushi")).toBe(0);
    state.counters.failed = 0;
    state.gpaBySem = [1.99];
    expect(titleScore(state, "liushi")).toBe(0);
    state.flags = { dating_ever: true, dating: false };
    expect(titleScore(state, "solo")).toBe(0);
    state.counters = { combo_juan: 200 };
    expect(titleScore(state, "lianzhao")).toBe(0);
    state.regrets = [];
    expect(titleScore(state, "shihuai")).toBe(0);
  });
  test("unknown people do not break lone-wolf; round mean, not current stress, defines grinder", () => {
    const state = base();
    for (const npc of Object.values(state.npcs)) npc.met = false;
    state.npcs.ziheng.met = true;
    state.npcs.ziheng.affinity = 44;
    state.npcs.laoqin.affinity = 100;
    expect(titleScore(state, "duxing")).toBe(1);
    state.attrs.xueshi = 85;
    state.stress = 0;
    state.history = [
      { sem: 0, turn: 0, stress: 50, full: true, cards: [] },
      { sem: 0, turn: 1, stress: 70, full: true, cards: [] },
    ];
    expect(titleScore(state, "juanwang")).toBe(1);
    expect(titleScore(state, "gangtie")).toBe(0);
    state.history = [];
    expect(titleScore(state, "juanwang")).toBe(0);
  });
});
