import { describe, expect, test } from "vite-plus/test";

import { CLUBS } from "../../content/clubs";
import { ENDINGS } from "../../content/endings";
import { MAJORS } from "../../content/majors";
import { NPCS } from "../../content/npcs";
import { TALENTS } from "../../content/talents";
import { ATTRS, BALANCE, SLOTS } from "../balance";
import { emptyBoard, prepareBoard, rollcallProbability } from "../board";
import { takeBreak } from "../breaks";
import { applyEffects, count, queue } from "../effects";
import { newRun, reduce } from "../engine";
import { checkProbability } from "../events";
import { prepareFinals, takeFinals } from "../finals";
import { hasMod, mods, mulMod, sumMod } from "../mods";
import type {
  AttrId,
  CardId,
  ChoiceDef,
  EndingId,
  EventDef,
  MajorId,
  MetaSnapshot,
  Mod,
  RunState,
  SlotId,
  TalentId,
} from "../types";

const META: MetaSnapshot = { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 };

function fixture(): RunState {
  let state = newRun("mod-fixture", META, { daily: false, aiEnabled: false });
  state = reduce(state, { t: "pickMajor", major: state.majorOptions[0]! });
  state = reduce(state, { t: "pickTalents", ids: state.talentOptions.slice(0, 2) });
  expect(state.phase).toBe("dorm");
  state = reduce(state, { t: "choose", index: 0 });
  state = reduce(state, { t: "ack" });
  expect(state.phase).toBe("semIntro");
  state = reduce(state, { t: "ack" });
  state.sem = 1;
  state.turn = 1;
  state.talents = [];
  state.attrs = { xueshi: 20, renyuan: 20, tipo: 20, linggan: 20, yueli: 20 };
  state.money = 4000;
  state.stress = 40;
  state.luck = 0;
  state.family = "normal";
  state.flags = {};
  state.counters = {};
  state.hand = [];
  state.placedFrom = {};
  state.resolve = [];
  state.board = emptyBoard();
  for (const slot of SLOTS) state.board[slot].block = "tangping";
  return state;
}

function intake(ids: TalentId[], meta = META): { before: RunState; after: RunState } {
  let state = newRun("talent-intake", meta, { daily: false, aiEnabled: false });
  state = reduce(state, { t: "pickMajor", major: state.majorOptions[0]! });
  const selected =
    ids.length === 1
      ? [...ids, ids[0] === "ganfan" ? ("shousu" as const) : ("ganfan" as const)]
      : ids;
  state.talentOptions = [...selected];
  return { before: state, after: reduce(state, { t: "pickTalents", ids: selected }) };
}

function play(state: RunState, id: CardId, slot: SlotId = "am"): RunState {
  state.board[slot] = {};
  state.hand = [id];
  const placed = reduce(state, { t: "place", hand: 0, slot });
  expect(placed).not.toBe(state);
  return reduce(placed, { t: "commitWeek" });
}

function expectedKnowledge(
  base: number,
  options: {
    mul?: number;
    early?: number;
    coffee?: number;
    dating?: number;
    fit?: boolean;
    stressed?: boolean;
  } = {},
): number {
  const scaled =
    (base * BALANCE.board.studyGainMul * (options.mul ?? 1) * (options.early ?? 1) +
      (options.coffee ?? 0)) *
    (options.dating ?? 1);
  const fitted = options.fit ? Math.ceil(scaled * BALANCE.board.fit) : scaled;
  return options.stressed
    ? Math.max(1, Math.floor(fitted * BALANCE.board.stressedMul))
    : Math.ceil(fitted);
}

function cardGain(state: RunState, attr: AttrId): number {
  return state.resolve
    .filter((step) => step.kind === "card")
    .flatMap((step) => step.deltas)
    .reduce((sum, delta) => sum + ("key" in delta && delta.key === attr ? delta.value : 0), 0);
}

function check(attr: AttrId = "xueshi", dc = 20): ChoiceDef {
  return {
    label: "check",
    check: { attr, dc },
    ok: { text: ["passed"], effects: [{ money: 20 }] },
    fail: { text: ["failed"], effects: [{ stress: 5 }] },
  };
}

function event(choice = check()): EventDef {
  return {
    id: "test_check",
    kind: "scene",
    pool: "daily",
    title: "test",
    text: ["test"],
    choices: [choice],
  };
}

// Exhaustive union coverage: adding a modifier requires naming a real talent here
// and adding an observable behavior assertion below, rather than inventing test-only mods.
const MOD_TALENTS = {
  startAttr: "zuotijia",
  cardGainMul: "guomu",
  tagBonus: "ganfan",
  slotBonus: "zaoqi",
  nightFree: "yemao",
  costAdd: "shengqian",
  allowanceAdd: "linghua",
  classBonusChance: "jixing",
  checkBonus: "jinli",
  stressMul: "kangya",
  luckAdd: "ouhuang",
  finalsAdd: "kaoshixing",
  handAdd: "shijianguanli",
  redrawAdd: "kazu",
  cramMul: "tuoyan",
  earlyStudyMul: "tuoyan",
  rollcallMul: "yinshen",
  affinityAdd: "sheniu",
  crushMul: "lianainao",
  datingStudyMul: "lianainao",
  idleRelief: "songchi",
  rareMul: "haoqi",
  reroll: "dierci",
  semLowestBoost: "liubianxing",
  forceFamily: "youkuang",
  foresight: "yuzhimeng",
  breakMul: "fangxianggan",
  inheritAttr: "deja_vu",
} satisfies Record<Mod["k"], TalentId>;

describe("real talent modifier registry", () => {
  test("covers every discriminant and reads all modifiers from the actual content table", () => {
    const covered = Object.keys(MOD_TALENTS).sort();
    const actual = [
      ...new Set(Object.values(TALENTS).flatMap((talent) => talent.mods.map((mod) => mod.k))),
    ].sort();
    expect(covered).toEqual(actual);
    for (const [kind, talent] of Object.entries(MOD_TALENTS)) {
      expect(TALENTS[talent].mods.some((mod) => mod.k === kind)).toBe(true);
      const state = fixture();
      state.talents = [talent];
      expect(mods(state)).toEqual(TALENTS[talent].mods);
    }
  });

  test("empty modifiers have neutral sums, products and predicates; stacked values compose", () => {
    const state = fixture();
    expect(mods(state)).toEqual([]);
    expect(sumMod(state, "allowanceAdd")).toBe(0);
    expect(mulMod(state, "stressMul")).toBe(1);
    expect(hasMod(state, "nightFree")).toBe(false);
    state.talents = ["kangya", "dungan", "kazu", "shijianguanli"];
    expect(mulMod(state, "stressMul")).toBeCloseTo(0.85 * 0.7);
    expect(sumMod(state, "handAdd")).toBe(2);
    expect(hasMod(state, "redrawAdd")).toBe(true);
  });
});

describe("each modifier's gameplay effect", () => {
  test("startAttr: applies positive and negative intake bonuses exactly once", () => {
    const { before, after } = intake(["zuotijia"]);
    expect(after.attrs.xueshi - before.attrs.xueshi).toBe(8);
    expect(after.attrs.yueli - before.attrs.yueli).toBe(-4);
    expect(after.phase).toBe("dorm");
    expect(reduce(after, { t: "pickTalents", ids: after.talents })).toBe(after);
    const chosen = intake(["tianxuan"]);
    for (const attr of ATTRS) expect(chosen.after.attrs[attr] - chosen.before.attrs[attr]).toBe(6);
  });

  test("cardGainMul: applies only to matching positive card attributes, before fit rounding", () => {
    const state = fixture();
    state.talents = ["guomu"];
    expect(cardGain(play(state, "lib", "am"), "xueshi")).toBe(
      expectedKnowledge(3, { mul: 1.3, fit: true }),
    );
    const social = fixture();
    social.talents = ["sheniu"];
    expect(cardGain(play(social, "game", "eve"), "renyuan")).toBe(4);
    const work = fixture();
    work.talents = ["gaoqian"];
    const settled = play(work, "flyer", "weekend");
    expect(settled.resolve.find((step) => step.kind === "card")?.deltas).toContainEqual({
      key: "money",
      value: 675,
    });
    const effect = fixture();
    effect.talents = ["guomu"];
    applyEffects(effect, [{ attr: "xueshi", add: 3 }]);
    expect(effect.attrs.xueshi).toBe(23);
  });

  test("tagBonus: eat and game bonuses trigger on matching cards only", () => {
    const state = fixture();
    state.talents = ["ganfan", "tiewei"];
    const settled = play(state, "eat", "zao8");
    expect(settled.stress).toBe(32);
    expect(cardGain(settled, "tipo")).toBe(2);
    const game = fixture();
    game.talents = ["shousu"];
    expect(cardGain(play(game, "game", "zao8"), "renyuan")).toBe(3);
    const wrongTag = fixture();
    wrongTag.talents = ["ganfan"];
    expect(play(wrongTag, "rest").stress).toBe(30);
  });

  test("slotBonus: early class and a card's primary attribute gain one, not secondary attributes", () => {
    const state = fixture();
    state.talents = ["zaoqi"];
    state.board.zao8 = { class: { skipped: false } };
    expect(reduce(state, { t: "commitWeek" }).attrs.xueshi).toBe(22);
    const early = fixture();
    early.talents = ["zaoqi"];
    const settled = play(early, "cs_a", "zao8");
    expect(cardGain(settled, "xueshi")).toBe(expectedKnowledge(3) + 1);
    expect(cardGain(settled, "linggan")).toBe(1);
    const later = fixture();
    later.talents = ["zaoqi"];
    expect(cardGain(play(later, "cs_a", "am"), "xueshi")).toBe(expectedKnowledge(3));
  });

  test("nightFree: removes only the configured night stress, retaining the all-nighter counter", () => {
    const state = fixture();
    state.talents = ["yemao"];
    const settled = play(state, "mooc", "night");
    const ordinary = play(fixture(), "mooc", "night");
    expect(ordinary.stress - settled.stress).toBe(BALANCE.board.nightStress);
    expect(settled.stress).toBe(42);
    expect(settled.counters.allnighters).toBe(1);
  });

  test("costAdd: reduced fixed expenses increase net weekly money by 150", () => {
    const state = fixture();
    state.talents = ["shengqian"];
    expect(reduce(state, { t: "commitWeek" }).money - state.money).toBe(450);
  });

  test("allowanceAdd: adds 300 to living allowance without reducing card spending", () => {
    const state = fixture();
    state.talents = ["linghua"];
    expect(reduce(state, { t: "commitWeek" }).money - state.money).toBe(600);
  });

  test("classBonusChance: uses misc at the strict thirty-percent boundary", () => {
    for (const [fraction, gain] of [
      [0, 2],
      [0.299, 2],
      [0.301, 1],
    ] as const) {
      const state = fixture();
      state.talents = ["jixing"];
      state.board.am = { class: { skipped: false } };
      state.rng.misc = [Math.floor(fraction * 2 ** 32), 0, 0, 0];
      expect(reduce(state, { t: "commitWeek" }).attrs.xueshi - state.attrs.xueshi).toBe(gain);
    }
  });

  test("checkBonus: attribute-specific and universal bonuses stack without affecting unrelated checks", () => {
    const state = fixture();
    state.talents = ["lianpihou", "jinli"];
    expect(checkProbability(state, check("renyuan"))).toBeCloseTo(0.68);
    expect(checkProbability(state, check("xueshi"))).toBeCloseTo(0.58);
    expect(checkProbability(state, check("renyuan", -100))).toBe(0.95);
    expect(checkProbability(state, check("renyuan", 100))).toBe(0.05);
  });

  test("stressMul: stacks multiplicatively, rounds gains upward once and does not shrink relief", () => {
    const state = fixture();
    state.talents = ["kangya", "dungan"];
    expect(applyEffects(state, [{ stress: 10 }, { stress: -10 }])).toEqual([
      { key: "stress", value: 6 },
      { key: "stress", value: -10 },
    ]);
    expect(state.stress).toBe(36);
  });

  test("luckAdd: intake luck bonuses compose and clamp at the luck bound", () => {
    expect(intake(["ouhuang"]).after.luck).toBe(12);
    expect(intake(["ouhuang", "tianxuan"]).after.luck).toBe(18);
    const state = fixture();
    applyEffects(state, [{ luck: 100 }]);
    expect(state.luck).toBe(20);
  });

  test("finalsAdd: examination talent adds six without changing the finals RNG draw", () => {
    const plain = fixture();
    plain.attrs.xueshi = 35;
    const talented = structuredClone(plain);
    talented.talents = ["kaoshixing"];
    prepareFinals(plain);
    prepareFinals(talented);
    expect(takeFinals(plain, "zen")).toBe(true);
    expect(takeFinals(talented, "zen")).toBe(true);
    expect(talented.finals!.result!.score - plain.finals!.result!.score).toBeCloseTo(6);
    expect(talented.rng.finals).toEqual(plain.rng.finals);
  });

  test("handAdd: time management and deck mastery each add one card and stack", () => {
    const state = fixture();
    state.talents = ["shijianguanli", "kazu"];
    prepareBoard(state);
    expect(state.hand).toHaveLength(7);
    expect(state.hand.every((id) => id !== null)).toBe(true);
  });

  test("redrawAdd: deck mastery grants exactly two redraws per regular turn", () => {
    let state = fixture();
    state.talents = ["kazu"];
    prepareBoard(state);
    expect(state.redrawsLeft).toBe(2);
    state = reduce(state, { t: "redraw" });
    expect(state.redrawsLeft).toBe(1);
    state = reduce(state, { t: "redraw" });
    expect(state.redrawsLeft).toBe(0);
    expect(reduce(state, { t: "redraw" })).toBe(state);
    prepareBoard(state);
    expect(state.redrawsLeft).toBe(2);
  });

  test("cramMul: procrastination doubles only the cram score bonus", () => {
    const plain = fixture();
    plain.attrs.xueshi = 35;
    const talented = structuredClone(plain);
    talented.talents = ["tuoyan"];
    prepareFinals(plain);
    prepareFinals(talented);
    takeFinals(plain, "cram");
    takeFinals(talented, "cram");
    expect(talented.finals!.result!.score - plain.finals!.result!.score).toBeCloseTo(8);
    expect(talented.stress).toBe(55);
    expect(talented.counters.allnighters).toBe(1);
  });

  test("earlyStudyMul: applies on turns zero and one, not the third turn or non-study gains", () => {
    for (const turn of [0, 1, 2]) {
      const state = fixture();
      state.turn = turn;
      state.talents = ["tuoyan"];
      expect(cardGain(play(state, "med_a"), "xueshi")).toBe(
        expectedKnowledge(5, { early: turn < 2 ? 0.7 : 1 }),
      );
    }
    const state = fixture();
    state.talents = ["tuoyan"];
    expect(cardGain(play(state, "run", "am"), "tipo")).toBe(3);
  });

  test("rollcallMul: point-call invisibility halves the capped base, not the luck adjustment", () => {
    const state = fixture();
    state.talents = ["yinshen"];
    state.luck = 10;
    expect(rollcallProbability(state, 100)).toBeCloseTo(0.275);
  });

  test("affinityAdd: positive affection gains get one extra; losses and zero do not", () => {
    const state = fixture();
    state.talents = ["sheniu"];
    const id = state.roommates[0];
    state.npcs[id].affinity = 30;
    applyEffects(state, [
      { npc: id, add: 3 },
      { npc: id, add: -3 },
      { npc: id, add: 0 },
    ]);
    expect(state.npcs[id].affinity).toBe(31);
  });

  test("crushMul: multiplies only positive crush affection after additive bonuses", () => {
    const state = fixture();
    state.talents = ["lianainao", "sheniu"];
    state.crush = "xinghe";
    state.npcs.xinghe = { met: true, affinity: 30, beat: 2, lastArcSem: -1 };
    state.npcs.xiazhi = { met: true, affinity: 30, beat: 1, lastArcSem: -1 };
    applyEffects(state, [
      { npc: "crush", add: 2 },
      { npc: "xiazhi", add: 2 },
    ]);
    expect(state.npcs.xinghe.affinity).toBe(35);
    expect(state.npcs.xiazhi.affinity).toBe(33);
    applyEffects(state, [{ npc: "crush", add: -4 }]);
    expect(state.npcs.xinghe.affinity).toBe(31);
  });

  test("datingStudyMul: studying loses ten percent only while dating, before final and stress rounding", () => {
    for (const dating of [false, true]) {
      const state = fixture();
      state.flags.dating = dating;
      state.talents = ["lianainao", "guomu"];
      state.board.zao8 = { card: "coffee" };
      const expected = expectedKnowledge(3, {
        mul: 1.3,
        coffee: 1,
        dating: dating ? 0.9 : 1,
        fit: true,
      });
      expect(cardGain(play(state, "lib", "am"), "xueshi")).toBe(expected);
    }
    const stressed = fixture();
    stressed.flags.dating = true;
    stressed.stress = BALANCE.board.stressThreshold;
    stressed.talents = ["lianainao", "guomu"];
    stressed.board.zao8 = { card: "coffee" };
    expect(cardGain(play(stressed, "lib", "am"), "xueshi")).toBe(
      expectedKnowledge(3, { mul: 1.3, coffee: 1, dating: 0.9, fit: true, stressed: true }),
    );
    const nonStudy = fixture();
    nonStudy.flags.dating = true;
    nonStudy.talents = ["lianainao"];
    expect(cardGain(play(nonStudy, "run", "am"), "tipo")).toBe(3);
  });

  test("idleRelief: loose scheduling relieves six per ordinary empty slot and eight at night", () => {
    const state = fixture();
    state.talents = ["songchi"];
    state.board.am = {};
    state.board.night = {};
    const settled = reduce(state, { t: "commitWeek" });
    expect(settled.stress).toBe(26);
    expect(settled.resolve.find((step) => step.slot === "am")?.deltas).toEqual([
      { key: "stress", value: -6 },
    ]);
    expect(settled.resolve.find((step) => step.slot === "night")?.deltas).toEqual([
      { key: "stress", value: -8 },
    ]);
  });

  test("rareMul: curiosity supplies a doubled rare-pool multiplier, neutral for unrelated products", () => {
    const state = fixture();
    state.talents = ["haoqi"];
    expect(mulMod(state, "rareMul")).toBe(2);
    expect(mulMod(state, "cardGainMul")).toBe(1);
    expect(hasMod(state, "rareMul")).toBe(true);
  });

  test("reroll: a failed check can be redone once, undoing the failed outcome without restoring RNG", () => {
    const state = fixture();
    state.phase = "event";
    state.talents = ["dierci"];
    state.event = { def: event() };
    state.rng.checks = [0xffffffff, 0, 0, 0];
    const failed = reduce(state, { t: "choose", index: 0 });
    expect(failed.event?.result?.ok).toBe(false);
    expect(failed.event?.result?.canReroll).toBe(true);
    expect(failed.stress).toBe(45);
    failed.rng.checks = [0, 0, 0, 0];
    const won = reduce(failed, { t: "reroll" });
    expect(won.event?.result?.ok).toBe(true);
    expect(won.stress).toBe(40);
    expect(won.money).toBe(4020);
    expect(won.counters.rerollsUsed).toBe(1);
    expect(won.counters.checksWon).toBe(1);
    expect(won.rng.checks).not.toEqual(failed.rng.checks);
    expect(won.seen.filter((id) => id === "test_check")).toHaveLength(1);
    expect(reduce(won, { t: "reroll" })).toBe(won);
    won.phase = "event";
    won.event = { def: event() };
    won.rng.checks = [0xffffffff, 0, 0, 0];
    expect(reduce(won, { t: "choose", index: 0 }).event?.result?.canReroll).toBe(false);
  });

  test("semLowestBoost: raises only the lowest attribute at semester introduction", () => {
    const state = fixture();
    state.talents = ["liubianxing"];
    state.phase = "breakResult";
    state.sem = 0;
    state.attrs.yueli = 10;
    const next = reduce(state, { t: "ack" });
    expect(next.phase).toBe("semIntro");
    expect(next.attrs).toEqual({ xueshi: 20, renyuan: 20, tipo: 20, linggan: 20, yueli: 15 });
    expect(reduce(next, { t: "ack" }).attrs).toEqual(next.attrs);
  });

  test("forceFamily: sets rich starting money and adds 500 to the rich family's allowance", () => {
    const { after } = intake(["youkuang"]);
    expect(after.family).toBe("rich");
    expect(after.money).toBe(8000);
    const state = fixture();
    state.talents = ["youkuang"];
    state.family = "rich";
    expect(reduce(state, { t: "commitWeek" }).money - state.money).toBe(3000);
  });

  test("foresight: exposes a finals score interval without consuming the finals stream", () => {
    const state = fixture();
    state.talents = ["yuzhimeng"];
    state.attrs.xueshi = 35;
    const rng = structuredClone(state.rng);
    prepareFinals(state);
    expect(state.finals?.foresight).toHaveLength(2);
    const [low, high] = state.finals!.foresight!;
    expect(high - low).toBeCloseTo(2 * BALANCE.finals.random);
    expect(state.rng).toEqual(rng);
    takeFinals(state, "zen");
    expect(state.finals!.result!.score).toBeGreaterThanOrEqual(low);
    expect(state.finals!.result!.score).toBeLessThanOrEqual(high);
  });

  test("breakMul: travel multiplies only positive experience and inspiration, not cost or stress relief", () => {
    const state = fixture();
    state.talents = ["fangxianggan"];
    state.phase = "break";
    state.breakState = { options: ["travel", "home", "selfstudy"], winter: false, shopItems: [] };
    expect(takeBreak(state, "travel", "sea")).toBe(true);
    expect(state.attrs.yueli).toBe(31);
    expect(state.attrs.linggan).toBe(26);
    expect(state.attrs.tipo).toBe(20);
    expect(state.money).toBe(2500);
    expect(state.stress).toBe(20);
    expect(state.flags.saw_sea).toBe(true);
  });

  test("inheritAttr: uses half the previous run's highest final attribute, floored and no lower than twenty", () => {
    const meta: MetaSnapshot = {
      ...META,
      runs: 1,
      lastRun: {
        name: "previous",
        majorId: "cs",
        endingId: Object.keys(ENDINGS)[0] as EndingId,
        topCardId: "lib",
        track: "none",
        attrs: { xueshi: 40, renyuan: 55, tipo: 30, linggan: 99, yueli: 20 },
        flags: {},
        counters: {},
      },
    };
    const { before, after } = intake(["deja_vu"], meta);
    expect(after.attrs.linggan).toBe(49);
    expect(after.attrs.xueshi).toBe(before.attrs.xueshi);
    meta.lastRun!.attrs = { xueshi: 1, renyuan: 2, tipo: 3, linggan: 4, yueli: 5 };
    expect(intake(["deja_vu"], meta).after.attrs.yueli).toBe(20);
    expect(intake(["deja_vu"]).after.attrs).toEqual(intake(["deja_vu"]).before.attrs);
  });
});

describe("effect interpreter", () => {
  test("clamps scalar effects and reports actual rather than requested deltas", () => {
    const state = fixture();
    state.attrs.xueshi = 98;
    state.stress = 98;
    state.money = -990;
    state.luck = 19;
    state.trackProgress = 99;
    expect(
      applyEffects(state, [
        { attr: "xueshi", add: 10 },
        { stress: 10 },
        { money: -20 },
        { luck: 5 },
        { track: 10 },
      ]),
    ).toEqual([
      { key: "xueshi", value: 2 },
      { key: "stress", value: 2 },
      { key: "money", value: -10 },
      { key: "luck", value: 1 },
      { key: "track", value: 1 },
    ]);
    expect(state.flags.stress_70).toBe(true);
    expect(state.counters.spent).toBe(20);
    expect(applyEffects(state, [{ attr: "xueshi", add: 5 }, { stress: 5 }])).toEqual([]);
    applyEffects(state, [
      { attr: "xueshi", add: -200 },
      { stress: -200 },
      { luck: -100 },
      { track: -200 },
    ]);
    expect(state.attrs.xueshi).toBe(0);
    expect(state.stress).toBe(0);
    expect(state.luck).toBe(-20);
    expect(state.trackProgress).toBe(0);
    applyEffects(state, [{ money: 1_000_000 }]);
    expect(state.money).toBe(999000);
  });

  test("conditions and nested probability effects execute in order using only misc", () => {
    const state = fixture();
    state.rng.misc = [0, 0, 0, 0];
    const before = structuredClone(state.rng);
    applyEffects(state, [
      { flag: "branch" },
      {
        when: { flag: "branch" },
        then: [{ counter: "branches", add: 1 }],
        else: [{ money: -100 }],
      },
      { chance: 1, then: [{ when: { counter: "branches", gte: 1 }, then: [{ money: 50 }] }] },
      { chance: 0, then: [{ money: -100 }], else: [{ attr: "yueli", add: 2 }] },
      { when: { flag: "missing" }, then: [{ money: -100 }], else: [{ flag: "else_ran" }] },
      { flag: "branch", value: false },
    ]);
    expect(state.money).toBe(4050);
    expect(state.attrs.yueli).toBe(22);
    expect(state.flags.branch).toBe(false);
    expect(state.flags.else_ran).toBe(true);
    expect(state.counters.branches).toBe(1);
    for (const stream of ["intake", "deck", "class", "roll", "events", "checks", "finals"] as const)
      expect(state.rng[stream]).toEqual(before[stream]);
    expect(state.rng.misc).not.toEqual(before.misc);
  });

  test("chance effects add luck at 0.002 per point and clamp probability", () => {
    const state = fixture();
    state.luck = 20;
    state.rng.misc = [Math.floor(0.53 * 2 ** 32), 0, 0, 0];
    applyEffects(state, [{ chance: 0.5, then: [{ money: 100 }], else: [{ money: -100 }] }]);
    expect(state.money).toBe(4100);
    state.luck = -20;
    state.rng.misc = [Math.floor(0.47 * 2 ** 32), 0, 0, 0];
    applyEffects(state, [{ chance: 0.5, then: [{ money: 100 }], else: [{ money: -100 }] }]);
    expect(state.money).toBe(4000);
  });

  test("meet establishes a minimum affinity, unlocks the NPC card once at fifty and clamps affection", () => {
    const state = fixture();
    state.npcs.xinghe.affinity = 0;
    state.deck = [];
    applyEffects(state, [{ meet: "xinghe" }]);
    expect(state.npcs.xinghe).toMatchObject({ met: true, affinity: 30 });
    applyEffects(state, [
      { npc: "xinghe", add: 20 },
      { meet: "xinghe" },
      { npc: "xinghe", add: 60 },
    ]);
    expect(state.npcs.xinghe.affinity).toBe(100);
    expect(state.deck.filter((id) => id === NPCS.xinghe.card)).toHaveLength(1);
    expect(state.flags.npc_card_xinghe).toBe(true);
    applyEffects(state, [{ npc: "xinghe", add: -200 }]);
    expect(state.npcs.xinghe.affinity).toBe(0);
  });

  test("NPC target groups resolve roommates, one deterministic roommate, crush or no crush", () => {
    const state = fixture();
    state.rng.misc = [0, 0, 0, 0];
    const first = state.roommates[0];
    const before = state.roommates.map((id) => state.npcs[id].affinity);
    applyEffects(state, [
      { npc: "roommates", add: 2 },
      { npc: "roommate_random", add: 3 },
    ]);
    expect(state.roommates.map((id) => state.npcs[id].affinity)).toEqual(
      before.map((value, index) => value + 2 + (index === 0 ? 3 : 0)),
    );
    expect(state.npcs[first].affinity).toBe(before[0]! + 5);
    expect(applyEffects(state, [{ npc: "crush", add: 10 }])).toEqual([]);
    state.crush = "xiazhi";
    applyEffects(state, [{ npc: "crush", add: 4 }]);
    expect(state.npcs.xiazhi.affinity).toBe(4);
  });

  test("flags preserve dating and scholarship history while counters accumulate signed changes", () => {
    const state = fixture();
    applyEffects(state, [
      { flag: "dating" },
      { flag: "dating", value: false },
      { flag: "scholarship" },
      { flag: "scholarship", value: false },
      { counter: "work", add: 3 },
      { counter: "work", add: -1 },
    ]);
    expect(state.flags).toMatchObject({
      dating: false,
      dating_ever: true,
      scholarship: false,
      scholarship_ever: true,
    });
    count(state, "work");
    expect(state.counters.work).toBe(3);
  });

  test("addCard and removeCard operate on all deck/discard/hand copies without shifting hand indices", () => {
    const state = fixture();
    state.deck = ["lib", "lib", "rest"];
    state.discard = ["lib", "eat"];
    state.hand = ["lib", "run", "lib"];
    applyEffects(state, [{ addCard: "mooc" }, { removeCard: "lib" }]);
    expect(state.deck).toEqual(["rest", "mooc"]);
    expect(state.discard).toEqual(["eat"]);
    expect(state.hand).toEqual([null, "run", null]);
  });

  test("joining a club is idempotent and beat effects advance NPC and club arcs", () => {
    const state = fixture();
    state.deck = [];
    applyEffects(state, [
      { joinClub: "band" },
      { joinClub: "band" },
      { beat: "band" },
      { beat: "xinghe" },
    ]);
    expect(state.clubs).toEqual([{ id: "band", beat: 1 }]);
    expect(state.deck).toEqual(CLUBS.band.cards);
    expect(state.npcs.xinghe.beat).toBe(1);
    expect(() => applyEffects(state, [{ beat: "esports" }])).not.toThrow();
    expect(state.clubs).toHaveLength(1);
  });

  test("major transfer removes old major cards and installs the new pair", () => {
    const state = fixture();
    const old = MAJORS[state.majorId].cards;
    const next = (Object.keys(MAJORS) as MajorId[]).find((id) => id !== state.majorId)!;
    state.deck = [...old, "lib"];
    state.discard = [...old, "rest"];
    state.hand = [old[0], "eat", old[1]];
    applyEffects(state, [{ setMajor: next }]);
    expect(state.majorId).toBe(next);
    expect(state.flags.transferred).toBe(true);
    expect(state.deck).toEqual(["lib", ...MAJORS[next].cards]);
    expect(state.discard).toEqual(["rest"]);
    expect(state.hand).toEqual([null, "eat", null]);
  });

  test("setTrack installs direction cards and a legal switch removes every old card and halves progress", () => {
    const state = fixture();
    state.sem = 4;
    state.deck = ["lib"];
    applyEffects(state, [{ setTrack: "job" }]);
    expect(state.track).toBe("job");
    expect(state.deck).toEqual(["lib", "job_1", "job_2", "job_3"]);
    state.sem = 6;
    state.trackProgress = 75;
    state.discard = ["job_1", "eat"];
    state.hand = ["job_2", "run"];
    state.board.eve = { card: "job_3" };
    state.placedFrom.eve = 0;
    applyEffects(state, [{ setTrack: "gongwu" }]);
    expect(state.track).toBe("gongwu");
    expect(state.trackProgress).toBe(37.5);
    expect(state.flags.track_switched).toBe(true);
    expect(state.deck).toEqual(["lib", "gongwu_1", "gongwu_2", "gongwu_3"]);
    expect(state.discard).toEqual(["eat"]);
    expect(state.hand).toEqual([null, "run"]);
    expect(state.board.eve.card).toBeUndefined();
    expect(state.placedFrom.eve).toBeUndefined();
  });

  test("queues cross-semester due dates once; block and finals effects accumulate", () => {
    const state = fixture();
    state.sem = 2;
    state.turn = 2;
    state.forcedQueue = [];
    applyEffects(state, [
      { queue: "crisis_home" },
      { queue: "crisis_home", delay: 5 },
      { queue: "crisis_sick", delay: 0 },
      { blockSlots: 2 },
      { blockSlots: 1 },
      { finals: 4 },
      { finals: -1 },
    ]);
    queue(state, "crisis_dorm", 4);
    expect(state.forcedQueue).toEqual([
      { id: "crisis_home", due: { sem: 3, turn: 0 } },
      { id: "crisis_sick", due: { sem: 2, turn: 2 } },
      { id: "crisis_dorm", due: { sem: 4, turn: 0 } },
    ]);
    expect(state.pendingBlocks).toBe(3);
    expect(state.sem_.finalsBonus).toBe(3);
  });
});
