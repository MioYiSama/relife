import { describe, expect, test } from "vite-plus/test";

import { CARDS } from "../../content/cards";
import { COMBOS } from "../../content/combos";
import { NPCS } from "../../content/npcs";
import { TALENTS } from "../../content/talents";
import { BALANCE, SLOTS } from "../balance";
import {
  canCommit,
  cardPreview,
  emptyBoard,
  placeTargets,
  prepareBoard,
  rollcallProbability,
} from "../board";
import { applyEffects } from "../effects";
import { newRun, reduce } from "../engine";
import { sfc32 } from "../rng";
import type { CardId, DeltaKey, RunState, SlotId } from "../types";

function military(): RunState {
  let state = newRun(
    "board-fixture",
    { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 },
    { daily: false, aiEnabled: false },
  );
  state = reduce(state, { t: "pickMajor", major: state.majorOptions[0]! });
  state = reduce(state, { t: "pickTalents", ids: state.talentOptions.slice(0, 2) });
  expect(state.phase).toBe("dorm");
  state = reduce(state, { t: "choose", index: 0 });
  state = reduce(state, { t: "ack" });
  expect(state.phase).toBe("semIntro");
  return reduce(state, { t: "ack" });
}

function fixture(): RunState {
  const state = military();
  state.sem = 1;
  state.turn = 1;
  state.talents = [];
  state.attrs = { xueshi: 20, renyuan: 20, tipo: 20, linggan: 20, yueli: 20 };
  state.stress = 40;
  state.money = 2000;
  state.luck = 0;
  state.family = "normal";
  state.board = emptyBoard();
  state.hand = [];
  state.placedFrom = {};
  state.resolve = [];
  state.counters = {};
  state.flags = {};
  for (const slot of SLOTS) state.board[slot].block = "tangping";
  return state;
}

function card(state: RunState, id: CardId, slot: SlotId): RunState {
  state.board[slot] = {};
  const index = state.hand.push(id) - 1;
  const next = reduce(state, { t: "place", hand: index, slot });
  expect(next).not.toBe(state);
  return next;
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

function delta(state: RunState, slot: SlotId, key: DeltaKey, kind = "card"): number {
  return state.resolve
    .filter((step) => step.slot === slot && step.kind === kind)
    .flatMap((step) => step.deltas)
    .reduce((sum, item) => sum + ("key" in item && item.key === key ? item.value : 0), 0);
}

describe("military tutorial board", () => {
  test("enters through actual intake, dorm choice and semester introduction", () => {
    const state = military();
    expect(state.phase).toBe("plan");
    expect(state.sem).toBe(0);
    expect(state.turn).toBe(0);
    expect(state.hand).toEqual(["rest", "eat", "game"]);
    expect(state.redrawsLeft).toBe(0);
    for (const slot of ["zao8", "am", "pm"] as const) {
      expect(state.board[slot]).toEqual({ block: "junxun" });
      expect(reduce(state, { t: "skipClass", slot })).toBe(state);
      expect(reduce(state, { t: "unskip", slot })).toBe(state);
      expect(reduce(state, { t: "place", hand: 0, slot })).toBe(state);
    }
    expect(placeTargets(state, 0)).toEqual(["eve", "night", "weekend"]);
    expect(reduce(state, { t: "redraw" })).toBe(state);
  });

  test("all three starter cards trigger the tutorial combo and blocks grant the military effects", () => {
    let state = military();
    state.talents = [];
    state.stress = 40;
    const initialTipo = state.attrs.tipo;
    state = reduce(state, { t: "place", hand: 0, slot: "eve" });
    state = reduce(state, { t: "place", hand: 1, slot: "weekend" });
    state = reduce(state, { t: "place", hand: 2, slot: "night" });
    state = reduce(state, { t: "commitWeek" });
    expect(state.phase).toBe("resolve");
    expect(state.resolve.filter((step) => step.kind === "block").map((step) => step.slot)).toEqual([
      "zao8",
      "am",
      "pm",
    ]);
    for (const slot of ["zao8", "am", "pm"] as const) {
      expect(delta(state, slot, "tipo", "block")).toBe(2);
      expect(delta(state, slot, "stress", "block")).toBe(3);
    }
    expect(state.attrs.tipo).toBeGreaterThanOrEqual(initialTipo + 6);
    expect(state.resolve.find((step) => step.combo === "junxun")?.label).toBe(COMBOS.junxun.name);
    expect(state.counters.combo_junxun).toBe(1);
    expect(state.history.at(-1)?.full).toBe(true);
    expect(state.sem_.classes).toBe(0);
    expect(state.counters.attended ?? 0).toBe(0);
  });
});

describe("board preparation", () => {
  for (const [sem, count] of [
    [0, 3],
    [1, 3],
    [2, 3],
    [3, 3],
    [4, 2],
    [5, 2],
    [6, 1],
  ] as const) {
    test(`semester ${sem} deals ${count} classes without replacement in daytime slots`, () => {
      const state = fixture();
      state.sem = sem;
      prepareBoard(state);
      const classes = SLOTS.filter((slot) => state.board[slot].class);
      expect(classes).toHaveLength(count);
      expect(new Set(classes).size).toBe(count);
      expect(classes.every((slot) => ["zao8", "am", "pm", "eve"].includes(slot))).toBe(true);
      expect(classes.every((slot) => state.board[slot].class?.skipped === false)).toBe(true);
      expect(state.hand).toHaveLength(5);
      expect(state.redrawsLeft).toBe(1);
    });
  }

  test("single-class draws honor the 1:2:2:1 slot weights at each cumulative boundary", () => {
    for (const [fraction, expected] of [
      [0, "zao8"],
      [1 / 6 + 0.001, "am"],
      [0.501, "pm"],
      [0.9, "eve"],
    ] as const) {
      const state = fixture();
      state.sem = 6;
      state.rng.class = [Math.floor(fraction * 2 ** 32), 0, 0, 0];
      prepareBoard(state);
      expect(SLOTS.filter((slot) => state.board[slot].class)).toEqual([expected]);
    }
  });

  test("a pending retake adds one class each turn and marks only the added class", () => {
    const state = fixture();
    state.sem = 4;
    state.counters.retakePending = 2;
    prepareBoard(state);
    const classes = SLOTS.flatMap((slot) =>
      state.board[slot].class ? [state.board[slot].class!] : [],
    );
    expect(classes).toHaveLength(3);
    expect(classes.filter((item) => item.retake)).toHaveLength(1);
    expect(state.counters.retakePending).toBe(2);
  });

  test("graduation semester has no classes and an unremovable afternoon thesis block", () => {
    const state = fixture();
    state.sem = 7;
    state.counters.retakePending = 1;
    prepareBoard(state);
    expect(SLOTS.filter((slot) => state.board[slot].class)).toEqual([]);
    expect(state.board.pm).toEqual({ block: "biyeshe" });
    expect(reduce(state, { t: "skipClass", slot: "pm" })).toBe(state);
    expect(placeTargets(state, 0)).not.toContain("pm");
  });

  test("breakdown blocks occupy free slots, never replace a class, and are unremovable", () => {
    const state = fixture();
    state.pendingBlocks = 2;
    state.flags.played_study = true;
    prepareBoard(state);
    expect(SLOTS.filter((slot) => state.board[slot].class)).toHaveLength(3);
    const blocked = SLOTS.filter((slot) => state.board[slot].block === "tangping");
    expect(blocked).toHaveLength(2);
    expect(state.pendingBlocks).toBe(0);
    expect(state.flags.played_study).toBeUndefined();
    for (const slot of blocked) {
      expect(state.board[slot].class).toBeUndefined();
      expect(reduce(state, { t: "skipClass", slot })).toBe(state);
      expect(placeTargets(state, 0)).not.toContain(slot);
    }
  });
});

describe("legal planning actions", () => {
  test("fit targets come first; occupied classes, blocks and cards cannot be overwritten", () => {
    const state = fixture();
    state.board = emptyBoard();
    state.board.am.class = { skipped: false };
    state.board.pm.block = "tangping";
    state.board.weekend.card = "rest";
    state.hand = ["lib", "nighttalk", null];
    expect(placeTargets(state, 0)).toEqual(["eve", "zao8", "night"]);
    expect(placeTargets(state, 1)).toEqual(["night"]);
    expect(placeTargets(state, 2)).toEqual([]);
    expect(placeTargets(state, -1)).toEqual([]);
    expect(placeTargets(state, 99)).toEqual([]);
    expect(reduce(state, { t: "place", hand: 1, slot: "eve" })).toBe(state);
    expect(reduce(state, { t: "place", hand: 0, slot: "am" })).toBe(state);
    state.phase = "resolve";
    expect(placeTargets(state, 0)).toEqual([]);
    expect(canCommit(state)).toBe(false);
  });

  test("place and unplace preserve duplicate hand identity and never mutate the previous state", () => {
    const state = fixture();
    state.board.eve = {};
    state.hand = ["lib", "lib", "rest"];
    const placed = reduce(state, { t: "place", hand: 1, slot: "eve" });
    expect(placed.hand).toEqual(["lib", null, "rest"]);
    expect(placed.placedFrom).toEqual({ eve: 1 });
    expect(state.hand).toEqual(["lib", "lib", "rest"]);
    expect(state.board.eve).toEqual({});
    expect(reduce(placed, { t: "place", hand: 0, slot: "eve" })).toBe(placed);
    const restored = reduce(placed, { t: "unplace", slot: "eve" });
    expect(restored.hand).toEqual(state.hand);
    expect(restored.board).toEqual(state.board);
    expect(restored.placedFrom).toEqual({});
    expect(reduce(restored, { t: "unplace", slot: "eve" })).toBe(restored);
  });

  test("skip is reversible only while its newly free slot is empty", () => {
    const state = fixture();
    state.board.am = { class: { skipped: false } };
    state.hand = ["lib"];
    expect(placeTargets(state, 0)).toEqual([]);
    const skipped = reduce(state, { t: "skipClass", slot: "am" });
    expect(skipped.board.am.class?.skipped).toBe(true);
    expect(reduce(skipped, { t: "skipClass", slot: "am" })).toBe(skipped);
    expect(reduce(skipped, { t: "unskip", slot: "am" }).board.am.class?.skipped).toBe(false);
    const placed = reduce(skipped, { t: "place", hand: 0, slot: "am" });
    expect(reduce(placed, { t: "unskip", slot: "am" })).toBe(placed);
    const unplaced = reduce(placed, { t: "unplace", slot: "am" });
    expect(reduce(unplaced, { t: "unskip", slot: "am" }).board.am.class?.skipped).toBe(false);
  });

  test("card spending must be affordable and previously reserved costs count across the board", () => {
    const state = fixture();
    state.board = emptyBoard();
    state.hand = ["shop", "shop"];
    state.money = 199;
    expect(placeTargets(state, 0)).toEqual([]);
    expect(reduce(state, { t: "place", hand: 0, slot: "weekend" })).toBe(state);
    state.money = 200;
    const placed = reduce(state, { t: "place", hand: 0, slot: "weekend" });
    expect(placed.money).toBe(200);
    expect(placeTargets(placed, 1)).toEqual([]);
    const freed = reduce(placed, { t: "unplace", slot: "weekend" });
    expect(placeTargets(freed, 1)).toContain("weekend");
    const paid = reduce(placed, { t: "commitWeek" });
    expect(delta(paid, "weekend", "money")).toBe(-200);
    expect(paid.money).toBe(300);
  });

  test("redraw discards the entire unplaced hand, draws five and cannot be used twice", () => {
    const state = fixture();
    state.hand = ["lib", "rest", "run", "eat", "game"];
    state.deck = ["cs_a", "cs_b", "mooc", "flyer", "callhome"];
    state.discard = [];
    state.redrawsLeft = 1;
    const redrawn = reduce(state, { t: "redraw" });
    expect(redrawn.hand).toEqual(["callhome", "flyer", "mooc", "cs_b", "cs_a"]);
    expect(redrawn.discard).toEqual(state.hand);
    expect(redrawn.redrawsLeft).toBe(0);
    expect(reduce(redrawn, { t: "redraw" })).toBe(redrawn);
    const placed = card(state, "rest", "eve");
    const replaced = reduce(placed, { t: "redraw" });
    expect(replaced).not.toBe(placed);
    expect(replaced.board.eve.card).toBeUndefined();
    expect(replaced.placedFrom).toEqual({});
    expect(replaced.hand).toEqual(["callhome", "flyer", "mooc", "cs_b", "cs_a"]);
    expect(replaced.discard).toEqual(["lib", "rest", "run", "eat", "game", "rest"]);
  });

  test("empty deck recycles a shuffled discard without creating or losing cards", () => {
    const state = fixture();
    state.deck = [];
    state.discard = ["lib", "lib", "rest", "run", "eat", "game"];
    state.hand = [];
    prepareBoard(state);
    expect(state.hand.filter(Boolean)).toHaveLength(5);
    expect(state.discard).toEqual([]);
    expect([...state.deck, ...state.hand].sort()).toEqual(
      ["lib", "lib", "rest", "run", "eat", "game"].sort(),
    );
  });
});

describe("weekly settlement", () => {
  test("fit rounds positive attributes and income upward without multiplying stress or spending", () => {
    const fitted = reduce(card(fixture(), "lib", "am"), { t: "commitWeek" });
    const plain = reduce(card(fixture(), "lib", "zao8"), { t: "commitWeek" });
    expect(delta(fitted, "am", "xueshi")).toBe(expectedKnowledge(3, { fit: true }));
    expect(delta(plain, "zao8", "xueshi")).toBe(expectedKnowledge(3));
    expect(delta(fitted, "am", "stress")).toBe(4);
    expect(fitted.resolve.find((step) => step.kind === "card")?.fit).toBe(true);
    const work = reduce(card(fixture(), "flyer", "pm"), { t: "commitWeek" });
    expect(delta(work, "pm", "money")).toBe(450);
    expect(delta(work, "pm", "yueli")).toBe(2);
    const shopping = reduce(card(fixture(), "shop", "weekend"), { t: "commitWeek" });
    expect(delta(shopping, "weekend", "money")).toBe(-200);
    expect(delta(shopping, "weekend", "stress")).toBe(-8);
  });

  test("nested conditional and chance card gains receive fit and real talent modifiers", () => {
    // Only this card's effect tree is a narrow fixture; talent modifiers remain real content.
    const original = CARDS.lib;
    CARDS.lib = {
      ...original,
      effects: [
        {
          chance: 1,
          then: [
            {
              when: { flag: "nested_gain" },
              then: [{ attr: "xueshi", add: 3 }, { money: 101 }, { money: -7 }, { stress: 4 }],
              else: [{ money: -200 }],
            },
          ],
        },
      ],
    };
    try {
      const state = fixture();
      state.talents = ["guomu"];
      state.flags.nested_gain = true;
      state.rng.misc = [0, 0, 0, 0];
      const settled = reduce(card(state, "lib", "am"), { t: "commitWeek" });
      expect(delta(settled, "am", "xueshi")).toBe(expectedKnowledge(3, { mul: 1.3, fit: true }));
      expect(delta(settled, "am", "money")).toBe(145);
      expect(delta(settled, "am", "stress")).toBe(4);
    } finally {
      CARDS.lib = original;
    }
  });

  test("stress penalty begins at seventy, follows fit rounding, and never erases a positive gain", () => {
    for (const stress of [
      BALANCE.board.stressThreshold - 1,
      BALANCE.board.stressThreshold,
      BALANCE.bounds.stress,
    ]) {
      const state = fixture();
      state.stress = stress;
      const expected = expectedKnowledge(3, {
        fit: true,
        stressed: stress >= BALANCE.board.stressThreshold,
      });
      expect(delta(reduce(card(state, "lib", "am"), { t: "commitWeek" }), "am", "xueshi")).toBe(
        expected,
      );
    }
    const state = fixture();
    state.stress = 70;
    const settled = reduce(card(state, "eat", "zao8"), { t: "commitWeek" });
    expect(delta(settled, "zao8", "tipo")).toBe(1);
  });

  test("occupied night adds configured stress and one all-nighter; an empty night grants relief", () => {
    const occupied = reduce(card(fixture(), "mooc", "night"), { t: "commitWeek" });
    expect(delta(occupied, "night", "stress")).toBe(2 + BALANCE.board.nightStress);
    expect(occupied.counters.allnighters).toBe(1);
    const empty = fixture();
    empty.board.night = {};
    const rested = reduce(empty, { t: "commitWeek" });
    expect(delta(rested, "night", "stress", "idle")).toBe(BALANCE.board.nightRelief);
    expect(rested.counters.allnighters ?? 0).toBe(0);
    expect(rested.counters.idle).toBe(1);
  });

  test("every other idle slot relieves three, but blocks never count as idle", () => {
    const state = fixture();
    state.board.am = {};
    const settled = reduce(state, { t: "commitWeek" });
    expect(delta(settled, "am", "stress", "idle")).toBe(-3);
    expect(settled.counters.idle).toBe(1);
    expect(settled.resolve.filter((step) => step.kind === "block")).toHaveLength(5);
  });

  test("a night card makes early class sleep through learning but still counts attendance", () => {
    for (const talents of [[], ["zaoqi"], ["jixing"]] as const) {
      const state = fixture();
      state.talents = [...talents];
      state.rng.misc = [0, 0, 0, 0];
      state.board.zao8 = { class: { skipped: false } };
      const settled = reduce(card(state, "mooc", "night"), { t: "commitWeek" });
      expect(delta(settled, "zao8", "xueshi", "class")).toBe(0);
      expect(settled.resolve.find((step) => step.slot === "zao8")?.asleep).toBe(true);
      expect(settled.sem_.attended).toBe(1);
      expect(settled.sem_.classes).toBe(1);
      expect(settled.counters.zao8Attended).toBe(1);
    }
    const state = fixture();
    state.board.zao8 = { class: { skipped: false } };
    expect(delta(reduce(state, { t: "commitWeek" }), "zao8", "xueshi", "class")).toBe(1);
  });

  test("settles slots chronologically, so coffee buffs only subsequent study cards", () => {
    let state = fixture();
    state = card(state, "mooc", "zao8");
    state = card(state, "coffee", "am");
    state = card(state, "mooc", "pm");
    const settled = reduce(state, { t: "commitWeek" });
    expect(settled.resolve.filter((step) => step.slot).map((step) => step.slot)).toEqual(SLOTS);
    expect(delta(settled, "zao8", "xueshi")).toBe(expectedKnowledge(2));
    expect(delta(settled, "pm", "xueshi")).toBe(expectedKnowledge(2, { coffee: 1 }));
    const lastSlot = Math.max(...settled.resolve.map((step, index) => (step.slot ? index : -1)));
    const allowance = settled.resolve.findIndex((step) => step.kind === "allowance");
    expect(allowance).toBeGreaterThan(lastSlot);
    for (const index of settled.resolve.flatMap((step, index) =>
      step.kind === "combo" ? [index] : [],
    )) {
      expect(index).toBeGreaterThan(lastSlot);
      expect(index).toBeLessThan(allowance);
    }
  });

  test("records played tags, thesis cards, full turns and discards played and unused cards once", () => {
    let state = fixture();
    state = card(state, "thesis", "am");
    state.hand.push("rest");
    state.discard = [];
    const settled = reduce(state, { t: "commitWeek" });
    expect(settled.sem_.thesisCards).toBe(1);
    expect(settled.counters.card_thesis).toBe(1);
    expect(settled.counters.tag_study).toBe(1);
    expect(settled.counters.tag_track).toBe(1);
    expect(settled.flags.played_study).toBe(true);
    expect(settled.history.at(-1)).toMatchObject({
      sem: 1,
      turn: 1,
      full: true,
      cards: ["thesis"],
    });
    expect(settled.discard.sort()).toEqual(["rest", "thesis"]);
    expect(settled.hand).toEqual([null, null]);
    expect(reduce(settled, { t: "commitWeek" })).toBe(settled);
  });

  test("living allowance uses the family's rate minus fixed costs", () => {
    for (const family of ["poor", "normal", "comfy", "rich"] as const) {
      const state = fixture();
      state.family = family;
      const settled = reduce(state, { t: "commitWeek" });
      expect(settled.money - state.money).toBe(BALANCE.economy.allowance[family] - 1000);
    }
  });

  test("debt adds six stress and queues the matching broke crisis", () => {
    const state = fixture();
    state.family = "poor";
    state.money = -1;
    const settled = reduce(state, { t: "commitWeek" });
    expect(settled.money).toBe(-101);
    expect(settled.stress).toBe(46);
    expect(settled.forcedQueue).toContainEqual({ id: "crisis_broke_1", due: { sem: 1, turn: 1 } });
    state.seen.push("crisis_broke_1");
    expect(
      reduce(state, { t: "commitWeek" }).forcedQueue.some((item) => item.id === "crisis_broke_2"),
    ).toBe(true);
  });

  test("reaching the pressure limit queues breakdown, resets to sixty and blocks two next-turn slots", () => {
    const state = fixture();
    state.stress = 100;
    const settled = reduce(state, { t: "commitWeek" });
    expect(settled.stress).toBe(60);
    expect(settled.counters.breakdowns).toBe(1);
    expect(settled.pendingBlocks).toBe(2);
    expect(settled.forcedQueue).toContainEqual({
      id: "crisis_breakdown",
      due: { sem: 1, turn: 1 },
    });
  });
});

describe("semester goal bookkeeping", () => {
  test("previews, placement and unplacement do not count nights or card spending", () => {
    const state = fixture();
    state.counters.goal_night_cards = 4;
    state.counters.goal_card_spent = 800;
    const before = structuredClone(state);
    cardPreview(state, "shop", "night");
    expect(state).toEqual(before);
    const placed = card(state, "shop", "night");
    expect(placed.counters).toEqual(state.counters);
    expect(placed.rng).toEqual(state.rng);
    const unplaced = reduce(placed, { t: "unplace", slot: "night" });
    expect(unplaced.counters).toEqual(state.counters);
    const settled = reduce(unplaced, { t: "commitWeek" });
    expect(settled.counters.goal_night_cards).toBe(4);
    expect(settled.counters.goal_card_spent).toBe(800);
  });

  test.each([
    { id: "rest", talents: [] },
    { id: "astro_a", talents: [] },
    { id: "rest", talents: ["yemao"] },
  ] as const)(
    "resolving $id with $talents counts an occupied night even without night stress",
    ({ id, talents }) => {
      const state = fixture();
      state.talents = [...talents];
      state.counters.goal_night_cards = 4;
      const settled = reduce(card(state, id, "night"), { t: "commitWeek" });
      expect(settled.counters.goal_night_cards).toBe(5);
      expect(settled.counters.allnighters).toBe(1);
      const before = structuredClone(settled);
      expect(reduce(settled, { t: "commitWeek" })).toBe(settled);
      expect(settled).toEqual(before);
    },
  );

  test("day cards, blocked, idle and skipped night slots do not count as night cards", () => {
    for (const night of [{ block: "tangping" }, {}, { class: { skipped: true } }] as const) {
      const state = fixture();
      state.board.night = structuredClone(night);
      state.counters.roll_night = 1;
      const settled = reduce(card(state, "rest", "am"), { t: "commitWeek" });
      expect(settled.counters.goal_night_cards ?? 0).toBe(0);
    }
  });

  test.each([0, 0xffffffff])(
    "gross card spending includes costs, nested/chance losses and tag bonuses with one execution: %i",
    (roll) => {
      const originalCard = CARDS.rest;
      const originalTalent = TALENTS.yemao;
      CARDS.rest = {
        ...originalCard,
        cost: 11,
        effects: [
          { money: 100 },
          { when: { flag: "goal_spending" }, then: [{ money: -17 }], else: [{ money: -999 }] },
          { chance: 0.5, then: [{ money: -23 }], else: [{ money: -31 }] },
        ],
      };
      TALENTS.yemao = {
        ...originalTalent,
        mods: [{ k: "tagBonus", tag: "rest", effects: [{ money: -7 }] }],
      };
      try {
        const state = fixture();
        state.talents = ["yemao"];
        state.flags.goal_spending = true;
        state.rng.misc = [roll, 0, 0, 0];
        state.counters.spent = 500;
        state.counters.goal_card_spent = 200;
        const expectedRng = structuredClone(state.rng);
        const chance = sfc32(expectedRng.misc);
        const loss = 11 + 17 + (chance < 0.5 ? 23 : 31) + 7;
        const planned = card(state, "rest", "am");
        const input = structuredClone(planned);
        cardPreview(planned, "rest", "am");
        expect(planned).toEqual(input);
        const settled = reduce(planned, { t: "commitWeek" });
        expect(settled.counters.goal_card_spent).toBe(200 + loss);
        expect(settled.counters.spent).toBe(500 + loss + BALANCE.economy.cost);
        expect(delta(settled, "am", "money")).toBeGreaterThan(0);
        expect(settled.rng).toEqual(expectedRng);
        expect(planned).toEqual(input);
        expect(settled.resolve.filter((step) => step.kind === "card")).toHaveLength(1);
      } finally {
        CARDS.rest = originalCard;
        TALENTS.yemao = originalTalent;
      }
    },
  );

  test("living costs and external effects remain general spending, not card spending", () => {
    const state = fixture();
    state.counters.goal_card_spent = 90;
    applyEffects(state, [{ money: -321 }, { money: 500 }]);
    const settled = reduce(state, { t: "commitWeek" });
    expect(settled.counters.spent).toBe(321 + BALANCE.economy.cost);
    expect(settled.counters.goal_card_spent).toBe(90);
    const earned = reduce(card(fixture(), "flyer", "pm"), { t: "commitWeek" });
    expect(earned.counters.goal_card_spent ?? 0).toBe(0);
  });

  test("combo spending is excluded even when the combo is triggered by played cards", () => {
    const original = COMBOS.sanjiantao;
    COMBOS.sanjiantao = { ...original, effects: [{ money: -123 }] };
    try {
      let state = fixture();
      state = card(state, "rest", "am");
      state = card(state, "eat", "pm");
      state = card(state, "game", "eve");
      const settled = reduce(state, { t: "commitWeek" });
      expect(settled.counters.combo_sanjiantao).toBe(1);
      const cardLosses = settled.resolve
        .filter((step) => step.kind === "card")
        .flatMap((step) => step.deltas)
        .reduce(
          (sum, item) =>
            sum + ("key" in item && item.key === "money" ? Math.max(0, -item.value) : 0),
          0,
        );
      expect(settled.counters.goal_card_spent ?? 0).toBe(cardLosses);
      expect(settled.counters.spent).toBe(cardLosses + 123 + BALANCE.economy.cost);
    } finally {
      COMBOS.sanjiantao = original;
    }
  });
});

describe("next-week promises", () => {
  test.each([1, 2])("one or %i matching cards keep a promise exactly once", (copies) => {
    let state = fixture();
    state.npcs.ziheng.affinity = 40;
    applyEffects(state, [{ promise: "study", npc: "ziheng" }]);
    state = card(state, "lib", "am");
    if (copies === 2) state = card(state, "lib", "pm");
    const settled = reduce(state, { t: "commitWeek" });
    expect(settled.npcs.ziheng.affinity).toBe(40 + BALANCE.promise.keep);
    expect(settled.counters.promises_kept).toBe(1);
    expect(settled.counters.promises_broken ?? 0).toBe(0);
    expect(settled.counters.promise_affinity_net).toBe(BALANCE.promise.keep);
    expect(settled.promise).toBeNull();
    expect(settled.flags.promise_active).toBe(false);
    const steps = settled.resolve.filter((step) => step.kind === "promise");
    expect(steps).toEqual([
      {
        kind: "promise",
        label: `${NPCS.ziheng.name}：赴约了`,
        sticker: "books",
        deltas: [{ npc: "ziheng", value: BALANCE.promise.keep }],
      },
    ]);
    expect(settled.resolve.at(-1)).toBe(steps[0]);
    const counters = { ...settled.counters };
    prepareBoard(settled);
    settled.phase = "plan";
    for (const slot of SLOTS) settled.board[slot] = { block: "tangping" };
    const next = reduce(settled, { t: "commitWeek" });
    for (const key of ["promises_kept", "promises_broken", "promise_affinity_net"])
      expect(next.counters[key]).toBe(counters[key]);
    expect(next.resolve.some((step) => step.kind === "promise")).toBe(false);
  });

  test("unrelated played cards and matching cards left in hand do not keep a promise", () => {
    let state = fixture();
    state.npcs.ziheng.affinity = 40;
    applyEffects(state, [{ promise: "study", npc: "ziheng" }]);
    state = card(state, "rest", "am");
    state.hand.push("lib");
    const settled = reduce(state, { t: "commitWeek" });
    expect(settled.npcs.ziheng.affinity).toBe(40 - BALANCE.promise.miss);
    expect(settled.counters.promises_broken).toBe(1);
    expect(settled.counters.promises_kept ?? 0).toBe(0);
    expect(settled.counters.promise_affinity_net).toBe(-BALANCE.promise.miss);
    expect(settled.resolve.at(-1)).toEqual({
      kind: "promise",
      label: `${NPCS.ziheng.name}：没等到你`,
      sticker: "books",
      deltas: [{ npc: "ziheng", value: -BALANCE.promise.miss }],
    });
    expect(settled.promise).toBeNull();
    expect(settled.flags.promise_active).toBe(false);
  });

  test("board preparation preserves the promise, not the accepting week's played tags", () => {
    const state = fixture();
    state.flags.played_study = true;
    state.npcs.ziheng.affinity = 40;
    applyEffects(state, [{ promise: "study", npc: "ziheng" }]);
    prepareBoard(state);
    expect(state.flags.played_study).toBeUndefined();
    expect(state.promise).toEqual({ tag: "study", npc: "ziheng" });
    expect(state.flags.promise_active).toBe(true);
    for (const slot of SLOTS) state.board[slot] = { block: "tangping" };
    const settled = reduce(state, { t: "commitWeek" });
    expect(settled.counters.promises_broken).toBe(1);
  });

  test.each([
    { kept: true, affinity: 99, delta: 1 },
    { kept: true, affinity: 100, delta: 0 },
    { kept: false, affinity: 2, delta: -2 },
    { kept: false, affinity: 0, delta: 0 },
  ])("records actual clamped affinity and a visible step: %j", ({ kept, affinity, delta }) => {
    let state = fixture();
    state.npcs.ziheng.affinity = affinity;
    applyEffects(state, [{ promise: "rest", npc: "ziheng" }]);
    if (kept) state = card(state, "rest", "am");
    const settled = reduce(state, { t: "commitWeek" });
    expect(settled.npcs.ziheng.affinity).toBe(affinity + delta);
    expect(settled.counters.promise_affinity_net).toBe(delta);
    expect(settled.counters[kept ? "promises_kept" : "promises_broken"]).toBe(1);
    const step = settled.resolve.at(-1)!;
    expect(step.kind).toBe("promise");
    expect(step.slot).toBeUndefined();
    expect(step.label).toBe(`${NPCS.ziheng.name}：${kept ? "赴约了" : "没等到你"}`);
    expect(step.deltas).toEqual(delta ? [{ npc: "ziheng", value: delta }] : []);
  });

  test("settlement reuses affinity talent modifiers and NPC card unlocks", () => {
    let state = fixture();
    state.talents = ["sheniu"];
    state.npcs.ziheng = {
      met: true,
      affinity: BALANCE.events.unlockAffinity - BALANCE.promise.keep,
      beat: 0,
      lastArcSem: -1,
    };
    delete state.flags.npc_card_ziheng;
    state.deck = [];
    applyEffects(state, [{ promise: "rest", npc: "ziheng" }]);
    state = card(state, "rest", "am");
    const settled = reduce(state, { t: "commitWeek" });
    expect(settled.counters.promise_affinity_net).toBe(BALANCE.promise.keep + 1);
    expect(settled.flags.npc_card_ziheng).toBe(true);
    expect(settled.deck).toContain(NPCS.ziheng.card);
    expect(settled.resolve.at(-1)!.deltas).toEqual([
      { npc: "ziheng", value: BALANCE.promise.keep + 1 },
    ]);
  });

  test("positive settlement uses the crush multiplier; missed promises do not", () => {
    for (const kept of [true, false]) {
      let state = fixture();
      state.talents = ["sheniu", "lianainao"];
      state.crush = "xinghe";
      state.npcs.xinghe.affinity = 40;
      applyEffects(state, [{ promise: "rest", npc: "xinghe" }]);
      if (kept) state = card(state, "rest", "am");
      const settled = reduce(state, { t: "commitWeek" });
      const actual = kept ? Math.ceil((BALANCE.promise.keep + 1) * 1.5) : -BALANCE.promise.miss;
      expect(settled.counters.promise_affinity_net).toBe(actual);
      expect(settled.npcs.xinghe.affinity).toBe(40 + actual);
    }
  });
});

describe("roll call", () => {
  test("caps the escalating base at 65%, then applies talent multiplier and luck", () => {
    const state = fixture();
    for (const [skips, expected] of [
      [0, 0.25],
      [1, 0.33],
      [5, 0.65],
      [100, 0.65],
    ]) {
      expect(rollcallProbability(state, skips)).toBeCloseTo(expected!);
    }
    state.talents = ["yinshen"];
    expect(rollcallProbability(state, 100)).toBeCloseTo(0.325);
    state.luck = 20;
    expect(rollcallProbability(state, 100)).toBeCloseTo(0.225);
    state.luck = -20;
    expect(rollcallProbability(state, 100)).toBeCloseTo(0.425);
  });

  test("each skipped class uses its reserved draw and escalates from earlier skips in the same week", () => {
    const state = fixture();
    state.board.zao8 = { class: { skipped: true } };
    state.board.am = { class: { skipped: true } };
    state.board.pm = { class: { skipped: true } };
    state.counters.roll_zao8 = 0.25;
    state.counters.roll_am = 0.32;
    state.counters.roll_pm = 0.4;
    const rng = structuredClone(state.rng.roll);
    const settled = reduce(state, { t: "commitWeek" });
    expect(
      settled.resolve.filter((step) => step.kind === "skip").map((step) => step.caught),
    ).toEqual([false, true, true]);
    expect(settled.sem_.skips).toBe(3);
    expect(settled.sem_.caught).toBe(2);
    expect(settled.sem_.attended).toBe(0);
    expect(settled.sem_.classes).toBe(3);
    expect(settled.counters.skips).toBe(3);
    expect(settled.counters.caught).toBe(2);
    expect(delta(settled, "zao8", "stress", "skip")).toBe(-3);
    expect(delta(settled, "am", "stress", "skip")).toBe(4);
    expect(settled.rng.roll).toEqual(rng);
  });

  test("counselor queues only once per semester at three catches", () => {
    const state = fixture();
    state.sem_.caught = 2;
    state.board.am = { class: { skipped: true } };
    state.counters.roll_am = 0;
    const settled = reduce(state, { t: "commitWeek" });
    expect(settled.flags.counselor_1).toBe(true);
    expect(settled.forcedQueue.filter((item) => item.id === "crisis_counselor")).toHaveLength(1);
    settled.phase = "plan";
    settled.forcedQueue = [];
    expect(
      reduce(settled, { t: "commitWeek" }).forcedQueue.filter(
        (item) => item.id === "crisis_counselor",
      ),
    ).toEqual([]);
  });

  test("foresight displays the reserved rolls without consuming a different random sequence", () => {
    const plain = fixture();
    const dream = structuredClone(plain);
    dream.talents = ["yuzhimeng"];
    prepareBoard(plain);
    prepareBoard(dream);
    expect(dream.rng).toEqual(plain.rng);
    expect(dream.hand).toEqual(plain.hand);
    for (const slot of SLOTS) {
      if (!plain.board[slot].class) continue;
      expect(dream.board[slot].class?.rollcall).toBe(
        dream.counters[`roll_${slot}`]! < rollcallProbability(dream),
      );
      expect(plain.board[slot].class?.rollcall).toBeUndefined();
      expect(dream.counters[`roll_${slot}`]).toBe(plain.counters[`roll_${slot}`]);
    }
  });
});
