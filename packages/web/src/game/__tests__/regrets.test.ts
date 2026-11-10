import { describe, expect, test } from "vite-plus/test";

import { newRun } from "../engine";
import { applyLegacy, legacyChoices, legacySlots } from "../legacy";
import { derivedRegrets, pickRegrets, REGRET_ORDER, regretDone } from "../regrets";
import { lastRun } from "../summary";
import type { RegretId, RunState } from "../types";

function complete(): RunState {
  const state = newRun(
    "regret-test",
    { runs: 1, lastRun: null, legacy: [], regretsResolved: 0 },
    { daily: false, runId: "regret-test", aiEnabled: false },
  );
  state.flags = {
    dating_ever: true,
    farewell_dinner: true,
    saw_sea: true,
    scholarship_ever: true,
    marathon: true,
    said_no: true,
    sunrise: true,
    saved_10000: true,
    on_stage: true,
    thanked: true,
    own_choice: true,
  };
  state.counters = { failed: 0, callHome: 8, allnighters: 6 };
  state.npcs.yiwei.beat = 2;
  state.clubs = [{ id: "band", beat: 3 }];
  state.attrs.linggan = 60;
  state.track = "job";
  state.trackTier = "B";
  state.regrets = ["sea", "stage"];
  state.money = 500;
  return state;
}
const undone: Record<RegretId, (s: RunState) => void> = {
  no_fail: (s) => {
    s.counters.failed = 1;
  },
  love: (s) => {
    s.flags.dating_ever = false;
    s.flags.dating = false;
  },
  farewell: (s) => {
    s.flags.farewell_dinner = false;
  },
  sea: (s) => {
    s.flags.saw_sea = false;
  },
  scholarship: (s) => {
    s.flags.scholarship_ever = false;
    s.flags.scholarship = false;
  },
  instrument: (s) => {
    s.npcs.yiwei.beat = 1;
    s.attrs.linggan = 59;
  },
  marathon: (s) => {
    s.flags.marathon = false;
  },
  say_no: (s) => {
    s.flags.said_no = false;
  },
  call_home: (s) => {
    s.counters.callHome = 3;
  },
  sunrise: (s) => {
    s.flags.sunrise = false;
  },
  club_stay: (s) => {
    s.clubs[0]!.beat = 2;
  },
  sleep: (s) => {
    s.counters.allnighters = 14;
  },
  save: (s) => {
    s.flags.saved_10000 = false;
  },
  stage: (s) => {
    s.flags.on_stage = false;
  },
  thanks: (s) => {
    s.flags.thanked = false;
  },
  own_choice: (s) => {
    s.track = "none";
    s.flags.own_choice = false;
  },
};

describe("C8 all 16 regrets and previous-run derivation", () => {
  for (const id of REGRET_ORDER) {
    test(`${id}: completion and derivation`, () => {
      const state = complete();
      expect(regretDone(state, id)).toBe(true);
      expect(derivedRegrets(lastRun(state))).not.toContain(id);
      undone[id](state);
      expect(regretDone(state, id)).toBe(false);
      expect(derivedRegrets(lastRun(state))).toContain(id);
    });
  }
  test("the complete previous run supplies no priorities; first run has none", () => {
    expect(derivedRegrets(lastRun(complete()))).toEqual([]);
    expect(derivedRegrets(null)).toEqual([]);
  });
  test("instrument alternatives survive the compact previous-run snapshot", () => {
    const state = complete();
    state.clubs = [];
    state.attrs.linggan = 0;
    expect(regretDone(state, "instrument")).toBe(true);
    expect(derivedRegrets(lastRun(state))).not.toContain("instrument");
    state.npcs.yiwei.beat = 1;
    state.clubs = [{ id: "band", beat: 0 }];
    state.attrs.linggan = 60;
    expect(regretDone(state, "instrument")).toBe(true);
    state.clubs = [{ id: "astro", beat: 3 }];
    expect(regretDone(state, "instrument")).toBe(false);
    expect(regretDone(state, "club_stay")).toBe(true);
  });
  test("phone and sleep priority thresholds differ from completion thresholds", () => {
    const state = complete();
    for (const calls of [4, 7]) {
      state.counters.callHome = calls;
      expect(regretDone(state, "call_home")).toBe(false);
      expect(derivedRegrets(lastRun(state))).not.toContain("call_home");
    }
    state.counters.callHome = 8;
    expect(regretDone(state, "call_home")).toBe(true);
    for (const nights of [7, 13]) {
      state.counters.allnighters = nights;
      expect(regretDone(state, "sleep")).toBe(false);
      expect(derivedRegrets(lastRun(state))).not.toContain("sleep");
    }
    state.counters.allnighters = 6;
    expect(regretDone(state, "sleep")).toBe(true);
  });
  test("own choice requires a sem-four choice, no switch and no lost qualification", () => {
    const state = complete();
    state.flags.own_choice = false;
    expect(regretDone(state, "own_choice")).toBe(false);
    // A successful final direction alone cannot rewrite the original choice.
    state.flags.own_choice = true;
    state.flags.track_switched = true;
    expect(regretDone(state, "own_choice")).toBe(false);
    expect(derivedRegrets(lastRun(state))).toContain("own_choice");
    state.flags.track_switched = false;
    state.flags.baoyan_lost = true;
    expect(regretDone(state, "own_choice")).toBe(false);
    expect(derivedRegrets(lastRun(state))).not.toContain("own_choice");
  });
  test("historical achievements are not replaced by current money/relationship", () => {
    const state = complete();
    state.flags.dating = false;
    state.flags.scholarship = false;
    state.money = 0;
    expect(regretDone(state, "love")).toBe(true);
    expect(regretDone(state, "scholarship")).toBe(true);
    expect(regretDone(state, "save")).toBe(true);
    state.flags.saved_10000 = false;
    state.money = 10000;
    expect(regretDone(state, "save")).toBe(false);
  });
});

describe("G11 regret draw and snapshots", () => {
  test("two priorities win, seeded deterministically, consuming intake only", () => {
    const previous = complete();
    undone.sea(previous);
    undone.stage(previous);
    const state = complete();
    state.meta.lastRun = lastRun(previous);
    expect(derivedRegrets(state.meta.lastRun)).toEqual(["sea", "stage"]);
    const other = structuredClone(state);
    const before = structuredClone(state.rng);
    pickRegrets(state);
    pickRegrets(other);
    expect(state.regrets).toEqual(other.regrets);
    expect(new Set(state.regrets)).toEqual(new Set(["sea", "stage"]));
    expect(state.rng.intake).not.toEqual(before.intake);
    for (const stream of Object.keys(before) as (keyof RunState["rng"])[]) {
      if (stream !== "intake") expect(state.rng[stream]).toEqual(before[stream]);
    }
  });
  test("one priority fills the second slot without duplicates; no previous run draws two", () => {
    const previous = complete();
    undone.sea(previous);
    const state = complete();
    state.meta.lastRun = lastRun(previous);
    pickRegrets(state);
    expect(state.regrets).toHaveLength(2);
    expect(state.regrets).toContain("sea");
    expect(new Set(state.regrets).size).toBe(2);
    state.meta.lastRun = null;
    pickRegrets(state);
    expect(state.regrets).toHaveLength(2);
    expect(new Set(state.regrets).size).toBe(2);
    expect(state.regrets.every((id) => REGRET_ORDER.includes(id))).toBe(true);
  });
  test("more than two priorities still produces exactly two from that pool", () => {
    const state = complete();
    const previous = complete();
    for (const id of REGRET_ORDER) undone[id](previous);
    state.meta.lastRun = lastRun(previous);
    const priorities = derivedRegrets(state.meta.lastRun);
    pickRegrets(state);
    expect(state.regrets).toHaveLength(2);
    expect(state.regrets.every((id) => priorities.includes(id))).toBe(true);
  });
  test("last run records the most-played card and independent regret evidence", () => {
    const state = complete();
    state.counters.card_lib = 3;
    state.counters.card_run = 8;
    state.counters.card_rest = 2;
    const snapshot = lastRun(state);
    expect(snapshot.topCardId).toBe("run");
    expect(snapshot.flags.regret_instrument).toBe(true);
    expect(snapshot.flags.regret_club_stay).toBe(true);
    snapshot.attrs.linggan = 0;
    snapshot.flags.thanked = false;
    snapshot.counters.card_run = 0;
    expect(state.attrs.linggan).toBe(60);
    expect(state.flags.thanked).toBe(true);
    expect(state.counters.card_run).toBe(8);
  });
});

describe("G11 legacy", () => {
  test("resolved-regret slot thresholds", () => {
    expect([0, 2, 3, 7, 8, 100].map(legacySlots)).toEqual([1, 1, 2, 2, 3, 3]);
  });
  test("offers all current talents, tenth of savings capped at 3000, and highest attr", () => {
    const state = complete();
    state.talents = ["zaoqi", "wenyi"];
    state.money = 12345;
    state.attrs = { xueshi: 50, renyuan: 60, tipo: 40, linggan: 80, yueli: 70 };
    expect(legacyChoices(state)).toEqual([
      { kind: "talent", id: "zaoqi" },
      { kind: "talent", id: "wenyi" },
      { kind: "money", amount: 1234 },
      { kind: "attr", attr: "linggan" },
    ]);
    state.money = 50000;
    expect(legacyChoices(state)).toContainEqual({ kind: "money", amount: 3000 });
    state.money = -500;
    expect(legacyChoices(state)).toContainEqual({ kind: "money", amount: 0 });
  });
  test("applies after initialization, respects slots, deduplicates talents, bounds attrs", () => {
    const state = complete();
    state.talents = ["zaoqi"];
    state.attrs.xueshi = 98;
    state.meta.legacy = [
      { kind: "talent", id: "wenyi" },
      { kind: "money", amount: 5000 },
      { kind: "attr", attr: "xueshi" },
    ];
    const oneSlot = structuredClone(state);
    applyLegacy(oneSlot);
    expect(oneSlot.talents).toEqual(["zaoqi", "wenyi"]);
    expect(oneSlot.money).toBe(500);
    expect(oneSlot.attrs.xueshi).toBe(98);
    state.meta.regretsResolved = 8;
    applyLegacy(state);
    expect(state.talents).toEqual(["zaoqi", "wenyi"]);
    expect(state.money).toBe(3500);
    expect(state.attrs.xueshi).toBe(100);
    state.meta.legacy = [{ kind: "talent", id: "wenyi" }];
    applyLegacy(state);
    expect(state.talents).toEqual(["zaoqi", "wenyi"]);
    state.attrs.tipo = 20;
    state.meta.legacy = [{ kind: "attr", attr: "tipo" }];
    applyLegacy(state);
    expect(state.attrs.tipo).toBe(26);
  });
});
