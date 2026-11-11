import { describe, expect, test } from "vite-plus/test";

import { MAJORS } from "@/content/majors";

import { BALANCE } from "../balance";
import { prepareFinals, takeFinals } from "../finals";
import { goalBase } from "../goals";
import { createRng } from "../rng";
import type { NpcId, NpcState, RunState } from "../types";

function fixture(): RunState {
  const npcs = Object.fromEntries(
    (
      [
        "ziheng",
        "duoduo",
        "xiaoman",
        "yiwei",
        "tangguo",
        "shenmo",
        "xinghe",
        "xiazhi",
        "laoqin",
        "juzuo",
      ] as NpcId[]
    ).map((id) => [id, { met: false, affinity: 0, beat: 0, lastArcSem: -1 }]),
  ) as Record<NpcId, NpcState>;
  const state: RunState = {
    v: 1,
    runId: "finals-test",
    seed: "finals-test",
    daily: false,
    mutator: null,
    meta: { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 },
    phase: "finals",
    sem: 0,
    turn: 2,
    name: "Test",
    majorOptions: ["cs"],
    adjustMajor: "math",
    adjusted: false,
    talentOptions: [],
    roommates: ["ziheng", "duoduo", "xiaoman"],
    majorId: "cs",
    family: "normal",
    talents: [],
    items: [],
    attrs: {
      xueshi: BALANCE.finals.expected + MAJORS.cs.difficulty,
      renyuan: 20,
      tipo: 20,
      linggan: 20,
      yueli: 20,
    },
    stress: 40,
    money: 1500,
    luck: 0,
    track: null,
    trackTier: null,
    trackProgress: 0,
    gpaBySem: [],
    flags: {},
    counters: {},
    sem_: { classes: 10, attended: 7, skips: 3, caught: 0, thesisCards: 0, finalsBonus: 0 },
    npcs,
    crush: null,
    clubs: [],
    deck: [],
    discard: [],
    hand: [],
    redrawsLeft: 1,
    board: { zao8: {}, am: {}, pm: {}, eve: {}, night: {}, weekend: {} },
    placedFrom: {},
    resolve: [],
    deskNote: null,
    nightTalk: null,
    promise: null,
    goal: null,
    event: null,
    finals: null,
    breakState: null,
    pendingBlocks: 0,
    forcedQueue: [],
    seen: [],
    marks: [],
    ai: {},
    aiEnabled: false,
    desk: [],
    regrets: [],
    log: [],
    rng: createRng("finals-test"),
    history: [],
    closestCheck: null,
    nightLines: [],
    scoresBySem: [],
    dossier: null,
  };
  state.rng.finals = [0, 0, 0, 0];
  return state;
}

function takeScore(score: number): RunState {
  const state = fixture();
  // The fixture's unmodified score is 70 - 6 = 64.
  state.sem_.finalsBonus = score - 64;
  prepareFinals(state);
  expect(takeFinals(state, "zen")).toBe(true);
  return state;
}

describe("finals grade boundaries", () => {
  for (const [score, gp] of [
    [0, 1],
    [59.999, 1],
    [60, 2],
    [64.999, 2],
    [65, 2.3],
    [69.999, 2.3],
    [70, 2.7],
    [74.999, 2.7],
    [75, 3],
    [79.999, 3],
    [80, 3.3],
    [84.999, 3.3],
    [85, 3.7],
    [89.999, 3.7],
    [90, 4],
    [100, 4],
  ]) {
    test(`${score} yields ${gp}`, () => {
      const state = takeScore(score!);
      expect(state.finals?.result?.score).toBeCloseTo(score!);
      expect(state.finals?.result?.gp).toBe(gp);
      expect(state.gpaBySem).toEqual([gp]);
      expect(state.scoresBySem[0]).toBeCloseTo(score!);
      expect(state.phase).toBe("finalsResult");
    });
  }

  test("clamps scores to zero and one hundred", () => {
    expect(takeScore(-30).finals?.result?.score).toBe(0);
    expect(takeScore(140).finals?.result?.score).toBe(100);
  });

  test("only scores below sixty fail and queue next semester's retake", () => {
    const fail = takeScore(59.999);
    expect(fail.counters.failed).toBe(1);
    expect(fail.forcedQueue).toEqual([{ id: "crisis_retake", due: { sem: 1, turn: 0 } }]);
    const pass = takeScore(60);
    expect(pass.counters.failed ?? 0).toBe(0);
    expect(pass.forcedQueue).toEqual([]);
  });

  test("a waiting retake keeps its original due date and other queued events", () => {
    const state = fixture();
    state.sem_.finalsBonus = 59 - 64;
    state.counters.failed = 2;
    const waiting = { id: "crisis_retake", due: { sem: 0, turn: 1 } };
    const other = { id: "crisis_home", due: { sem: 3, turn: 1 } };
    state.forcedQueue = [waiting, other];
    prepareFinals(state);
    expect(takeFinals(state, "zen")).toBe(true);
    expect(state.finals?.result?.score).toBe(59);
    expect(state.counters.failed).toBe(3);
    expect(state.forcedQueue).toEqual([waiting, other]);
    expect(state.forcedQueue[0]).toBe(waiting);
  });

  test.each([0, 2])("a failed turn %i queues a new retake for next semester turn zero", (turn) => {
    const state = fixture();
    state.sem = 2;
    state.turn = turn;
    state.attrs.xueshi += BALANCE.finals.perSem * state.sem;
    state.sem_.finalsBonus = 59 - 64;
    // A resolved retake does not prevent a later occurrence from being queued.
    state.seen = ["crisis_retake"];
    const other = { id: "crisis_home", due: { sem: 3, turn: 1 } };
    state.forcedQueue = [other];
    prepareFinals(state);
    expect(takeFinals(state, "zen")).toBe(true);
    expect(state.finals?.result?.score).toBe(59);
    expect(state.counters.failed).toBe(1);
    expect(state.forcedQueue).toEqual([other, { id: "crisis_retake", due: { sem: 3, turn: 0 } }]);
  });

  test("edge counter includes sixty but excludes sixty-five", () => {
    expect(takeScore(59.999).counters.edge ?? 0).toBe(0);
    expect(takeScore(60).counters.edge).toBe(1);
    expect(takeScore(64.999).counters.edge).toBe(1);
    expect(takeScore(65).counters.edge ?? 0).toBe(0);
  });

  test("scholarships start at eighty-five and preserve earned history", () => {
    expect(takeScore(84.999).flags.scholarship).not.toBe(true);
    const state = takeScore(85);
    expect(state.flags.scholarship).toBe(true);
    expect(state.flags.scholarship_pending).toBe(true);
  });

  test("records this semester without overwriting earlier GPAs", () => {
    const state = fixture();
    state.sem = 1;
    state.attrs.xueshi += 8;
    state.gpaBySem = [4];
    state.scoresBySem = [95];
    prepareFinals(state);
    takeFinals(state, "zen");
    expect(state.gpaBySem).toEqual([4, 2]);
    expect(state.scoresBySem).toEqual([95, 64]);
  });
});

describe("finals formula and strategies", () => {
  test("uses semester difficulty, attendance, caught count, luck, and combo bonuses", () => {
    const state = fixture();
    state.sem = 2;
    state.attrs.xueshi = 50;
    state.sem_.classes = 10;
    state.sem_.attended = 8;
    state.sem_.caught = 2;
    state.sem_.finalsBonus = 4;
    state.luck = 10;
    prepareFinals(state);
    takeFinals(state, "zen");
    const f = BALANCE.finals;
    const expectedKnowledge = f.expected + f.perSem * state.sem + MAJORS[state.majorId].difficulty;
    expect(state.finals?.result?.score).toBeCloseTo(
      f.base +
        Math.min(50 - expectedKnowledge, f.knowledgeCap) +
        f.attendance * (0.8 - f.attendanceBase) -
        f.caughtPenalty * 2 +
        4 -
        f.random +
        f.luck * 10,
    );
    expect(state.stress).toBe(32);
  });

  test("passing a semester clears one pending retake, failing keeps it", () => {
    const passing = fixture();
    passing.attrs.xueshi = 100;
    passing.counters.retakePending = 2;
    prepareFinals(passing);
    takeFinals(passing, "cram");
    expect(passing.counters.retakePending).toBe(1);

    const failing = fixture();
    failing.attrs.xueshi = 0;
    failing.counters.retakePending = 1;
    prepareFinals(failing);
    takeFinals(failing, "zen");
    expect(failing.counters.retakePending).toBe(1);
  });

  test("zero scheduled classes count as full attendance", () => {
    const state = fixture();
    state.sem_.classes = 0;
    state.sem_.attended = 0;
    prepareFinals(state);
    takeFinals(state, "zen");
    expect(state.finals?.result?.score).toBeCloseTo(67.6);
  });

  test("random score range includes both endpoints", () => {
    const low = fixture();
    const high = fixture();
    high.rng.finals = [0xffffffff, 0, 0, 0];
    prepareFinals(low);
    prepareFinals(high);
    takeFinals(low, "zen");
    takeFinals(high, "zen");
    expect(low.finals?.result?.score).toBe(64);
    expect(high.finals?.result?.score).toBe(76);
  });

  test("cram doubles only the score bonus with procrastination and applies exam talent", () => {
    const state = fixture();
    state.talents = ["tuoyan", "kaoshixing", "kangya"];
    prepareFinals(state);
    takeFinals(state, "cram");
    expect(state.finals?.result?.score).toBe(86);
    expect(state.stress).toBe(53);
    expect(state.counters.allnighters).toBe(1);
  });

  test("ask requires a met NPC at fifty and selects the highest affinity", () => {
    const state = fixture();
    state.npcs.ziheng = { ...state.npcs.ziheng, met: true, affinity: 49 };
    state.npcs.xinghe.affinity = 99;
    prepareFinals(state);
    expect(state.finals?.options).not.toContain("ask");
    state.npcs.ziheng.affinity = 50;
    prepareFinals(state);
    expect(state.finals?.options).toContain("ask");
    state.npcs.duoduo = { ...state.npcs.duoduo, met: true, affinity: 75 };
    state.talents = ["sheniu"];
    prepareFinals(state);
    expect(state.finals?.askNpc).toBe("duoduo");
    takeFinals(state, "ask");
    expect(state.npcs.duoduo.affinity).toBe(78);
    expect(state.npcs.ziheng.affinity).toBe(50);
    expect(state.npcs.xinghe.affinity).toBe(99);
    expect(state.finals?.result?.score).toBe(70);
  });

  test("cheat unlock is stress inclusive and knowledge gap strict", () => {
    const state = fixture();
    state.stress = BALANCE.finals.cheatStressMin - 1;
    state.attrs.xueshi -= BALANCE.finals.cheatKnowledgeGap;
    prepareFinals(state);
    expect(state.finals?.options).not.toContain("cheat");
    state.stress = BALANCE.finals.cheatStressMin;
    prepareFinals(state);
    expect(state.finals?.options).toContain("cheat");
    state.stress = BALANCE.finals.cheatStressMin - 1;
    state.attrs.xueshi -= 0.001;
    prepareFinals(state);
    expect(state.finals?.options).toContain("cheat");
  });

  test("cheating below its probability is caught, equality is not", () => {
    for (const [roll, caught] of [
      [0x3fffffff, true],
      [0x40000000, false],
    ] as const) {
      const state = fixture();
      state.stress = 50;
      state.rng.finals = [roll, 0, 0, 0];
      prepareFinals(state);
      takeFinals(state, "cheat");
      expect(!!state.finals?.result?.caught).toBe(caught);
      expect(state.counters.chufen ?? 0).toBe(caught ? 1 : 0);
      expect(state.stress).toBe(caught ? 70 : 50);
      expect(state.finals?.result?.score).toBe(caught ? 0 : 79);
    }
  });

  test("luck modifies cheating risk in both directions", () => {
    for (const [luck, caught] of [
      [20, false],
      [-20, true],
    ] as const) {
      const state = fixture();
      state.stress = 50;
      state.luck = luck;
      state.rng.finals = [0x40000000, 0, 0, 0];
      prepareFinals(state);
      takeFinals(state, "cheat");
      expect(!!state.finals?.result?.caught).toBe(caught);
    }
  });

  test("foresight shows the pre-strategy range without consuming randomness", () => {
    const state = fixture();
    state.talents = ["yuzhimeng", "kaoshixing"];
    const rng = structuredClone(state.rng);
    prepareFinals(state);
    expect(state.finals?.foresight).toEqual([70, 82]);
    expect(state.rng).toEqual(rng);
    const ordinary = fixture();
    prepareFinals(ordinary);
    expect(ordinary.finals?.foresight).toBeUndefined();
  });

  test("invalid, stale, and duplicate choices have no effects or RNG consumption", () => {
    const state = fixture();
    prepareFinals(state);
    let before = structuredClone(state);
    expect(takeFinals(state, "ask")).toBe(false);
    expect(state).toEqual(before);
    expect(takeFinals(state, "cheat")).toBe(false);
    expect(state).toEqual(before);
    state.phase = "event";
    before = structuredClone(state);
    expect(takeFinals(state, "cram")).toBe(false);
    expect(state).toEqual(before);
    state.phase = "finals";
    takeFinals(state, "cram");
    before = structuredClone(state);
    expect(takeFinals(state, "cram")).toBe(false);
    prepareFinals(state);
    expect(state).toEqual(before);
  });

  test("eligibility is rechecked before a strategy is applied", () => {
    const state = fixture();
    state.npcs.ziheng = { ...state.npcs.ziheng, met: true, affinity: 50 };
    state.stress = 50;
    prepareFinals(state);
    state.npcs.ziheng.affinity = 49;
    state.stress = 49;
    const before = structuredClone(state);
    expect(takeFinals(state, "ask")).toBe(false);
    expect(takeFinals(state, "cheat")).toBe(false);
    expect(state).toEqual(before);
  });
});

describe("semester goal finals receipts", () => {
  test("a skipped goal writes an explicit null receipt with no settlement counters", () => {
    const state = takeScore(BALANCE.goals.finalsScore);
    expect(state.finals?.result?.goal).toBeNull();
    expect(state.goal).toBeNull();
    expect(state.counters.goals_kept ?? 0).toBe(0);
    expect(state.counters.goals_missed ?? 0).toBe(0);
  });

  test.each([true, false])(
    "records the freshly calculated score before settling kept=%s",
    (kept) => {
      const state = fixture();
      state.goal = { id: "finals_score", base: goalBase(state) };
      const target = BALANCE.goals.finalsScore - (kept ? 0 : 1);
      state.sem_.finalsBonus = target - 64 - BALANCE.finals.cram;
      prepareFinals(state);
      expect(takeFinals(state, "cram")).toBe(true);
      expect(state.scoresBySem[state.sem]).toBe(target);
      expect(state.finals?.result?.score).toBe(target);
      expect(state.finals?.result?.goal).toEqual({ id: "finals_score", kept });
      expect(state.goal).toBeNull();
      expect(state.counters[kept ? "goals_kept" : "goals_missed"]).toBe(1);
      expect(state.stress).toBe(40 + BALANCE.finals.cramStress - (kept ? BALANCE.goals.relief : 0));
      expect(state.luck).toBe(kept ? BALANCE.goals.luck : 0);
      expect(state.counters.allnighters).toBe(1);
      expect(state.counters.goal_night_cards ?? 0).toBe(0);
    },
  );

  test.each([BALANCE.goals.stressMax - 1, BALANCE.goals.stressMax])(
    "steady checks post-strategy stress %i before the reward",
    (stress) => {
      const state = fixture();
      state.goal = { id: "steady", base: goalBase(state) };
      state.stress = stress - BALANCE.finals.zenStress;
      prepareFinals(state);
      takeFinals(state, "zen");
      const kept = stress < BALANCE.goals.stressMax;
      expect(state.finals?.result?.goal).toEqual({ id: "steady", kept });
      expect(state.stress).toBe(stress - (kept ? BALANCE.goals.relief : 0));
    },
  );

  test("the ask strategy's affinity gain is included in the roommate goal", () => {
    const state = fixture();
    state.npcs.ziheng.met = true;
    state.npcs.ziheng.affinity = BALANCE.finals.askMin;
    state.goal = { id: "roommate", base: goalBase(state) };
    state.npcs.ziheng.affinity += BALANCE.goals.roommateAffinityGain - BALANCE.finals.askAffinity;
    prepareFinals(state);
    expect(takeFinals(state, "ask")).toBe(true);
    expect(state.finals?.result?.goal).toEqual({ id: "roommate", kept: true });
  });

  test("cramming does not occupy a night slot or break an empty-nights goal", () => {
    const state = fixture();
    state.counters.goal_night_cards = 8;
    state.goal = { id: "empty_nights", base: goalBase(state) };
    prepareFinals(state);
    takeFinals(state, "cram");
    expect(state.counters.allnighters).toBe(1);
    expect(state.counters.goal_night_cards).toBe(8);
    expect(state.finals?.result?.goal).toEqual({ id: "empty_nights", kept: true });
  });

  test("a missed goal adds no penalty or random draws beyond ordinary finals", () => {
    const state = fixture();
    state.goal = { id: "no_skips", base: goalBase(state) };
    const ordinary = structuredClone(state);
    ordinary.goal = null;
    prepareFinals(state);
    prepareFinals(ordinary);
    takeFinals(state, "cram");
    takeFinals(ordinary, "cram");
    expect(state.finals?.result?.goal).toEqual({ id: "no_skips", kept: false });
    expect(state.rng).toEqual(ordinary.rng);
    expect(state).toEqual({
      ...ordinary,
      counters: { ...ordinary.counters, goals_missed: 1 },
      finals: {
        ...ordinary.finals!,
        result: { ...ordinary.finals!.result!, goal: { id: "no_skips", kept: false } },
      },
    });
  });

  test("kept rewards neither change the recorded grade nor advance extra RNG", () => {
    const state = fixture();
    state.sem_.skips = 0;
    state.goal = { id: "no_skips", base: goalBase(state) };
    const ordinary = structuredClone(state);
    ordinary.goal = null;
    prepareFinals(state);
    prepareFinals(ordinary);
    takeFinals(state, "zen");
    takeFinals(ordinary, "zen");
    expect(state.finals?.result?.goal).toEqual({ id: "no_skips", kept: true });
    expect(state.scoresBySem).toEqual(ordinary.scoresBySem);
    expect(state.gpaBySem).toEqual(ordinary.gpaBySem);
    expect(state.rng).toEqual(ordinary.rng);
  });

  test("rejected and repeated strategies do not settle an active goal twice", () => {
    const state = fixture();
    state.goal = { id: "empty_nights", base: goalBase(state) };
    prepareFinals(state);
    const before = structuredClone(state);
    expect(takeFinals(state, "ask")).toBe(false);
    expect(state).toEqual(before);
    expect(takeFinals(state, "cram")).toBe(true);
    const settled = structuredClone(state);
    expect(takeFinals(state, "zen")).toBe(false);
    state.phase = "finals";
    expect(takeFinals(state, "cram")).toBe(false);
    expect({ ...state, phase: "finalsResult" }).toEqual(settled);
    expect(state.counters.goals_kept).toBe(1);
  });
});

describe("graduation defense", () => {
  test("uses thesis cards, topic bonus, and advisor affinity instead of exam modifiers", () => {
    const state = fixture();
    state.sem = 7;
    state.attrs.xueshi = 90;
    state.sem_.thesisCards = 2;
    state.sem_.finalsBonus = 4;
    state.sem_.caught = 9;
    state.npcs.laoqin.affinity = 70;
    state.luck = 20;
    state.talents = ["kaoshixing", "tuoyan"];
    prepareFinals(state);
    expect(state.finals?.options).toEqual(["zen"]);
    expect(takeFinals(state, "cram")).toBe(false);
    expect(takeFinals(state, "zen")).toBe(true);
    const f = BALANCE.finals;
    const expectedKnowledge = f.expected + f.perSem * state.sem + MAJORS[state.majorId].difficulty;
    expect(state.finals?.result?.score).toBeCloseTo(
      f.defenseBase +
        (90 - expectedKnowledge) * f.defenseKnowledge +
        f.defenseCards * 2 +
        f.defenseAffinity * 70 +
        4 -
        f.random,
    );
    expect(state.finals?.result?.defense).toBe(true);
    expect(state.stress).toBe(40);
    expect(state.counters.allnighters ?? 0).toBe(0);
  });

  test("defense failure threshold is strictly below sixty and never queues retakes", () => {
    for (const [score, failed] of [
      [59.999, true],
      [60, false],
    ] as const) {
      const state = fixture();
      state.sem = 7;
      const f = BALANCE.finals;
      state.attrs.xueshi = f.expected + f.perSem * state.sem + MAJORS[state.majorId].difficulty;
      state.sem_.finalsBonus = score - (f.defenseBase - f.random);
      prepareFinals(state);
      takeFinals(state, "zen");
      expect(!!state.flags.defense_failed).toBe(failed);
      expect(state.counters.failed ?? 0).toBe(0);
      expect(state.counters.edge ?? 0).toBe(0);
      expect(state.forcedQueue).toEqual([]);
    }
  });
});
