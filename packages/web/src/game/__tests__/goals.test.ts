import { describe, expect, test } from "vite-plus/test";

import { EVENTS } from "../../content";
import { CARDS } from "../../content/cards";
import { COMBOS } from "../../content/combos";
import { BALANCE } from "../balance";
import { newRun, reduce } from "../engine";
import { GOALS, GOAL_BY_ID, goalBase, goalOffer, settleGoal } from "../goals";
import type { GoalBase, GoalId } from "../goals";
import { sfc32, xmur3 } from "../rng";
import type { Action, ComboId, RunState } from "../types";

function fixture(seed = "semester-goals"): RunState {
  const state = newRun(
    seed,
    { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 },
    { daily: false, runId: "goal-test", aiEnabled: false },
  );
  state.phase = "semIntro";
  state.sem = BALANCE.goals.firstSem;
  state.talents = [];
  state.items = [];
  state.money = 3000;
  state.stress = 40;
  state.luck = 0;
  state.attrs.tipo = 20;
  state.roommates = ["ziheng", "duoduo", "xiaoman"];
  for (const id of state.roommates) state.npcs[id].affinity = 30;
  state.track = "job";
  state.deck = ["thesis", "rest", "lib"];
  state.discard = [];
  state.hand = [];
  state.counters = {};
  state.goal = null;
  return state;
}

function frozen<T>(value: T): T {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) frozen(child);
    Object.freeze(value);
  }
  return value;
}

const comboIds = Object.keys(COMBOS) as ComboId[];
const completed: Record<GoalId, (s: RunState, base: GoalBase) => void> = {
  no_skips: (s) => {
    s.sem_.skips = 0;
  },
  finals_score: (s) => {
    s.scoresBySem[s.sem] = BALANCE.goals.finalsScore;
  },
  save_money: (s, base) => {
    s.money = base.money + BALANCE.goals.moneyGain;
  },
  combos: (s, base) => {
    for (const id of comboIds.slice(0, BALANCE.goals.distinctCombos))
      s.counters[`combo_${id}`] = (base.combos[id] ?? 0) + 1;
  },
  roommate: (s, base) => {
    const roommate = base.roommates[0]!;
    s.npcs[roommate.id].affinity = roommate.affinity + BALANCE.goals.roommateAffinityGain;
  },
  empty_nights: (s, base) => {
    s.counters.goal_night_cards = base.nightCards;
  },
  fitness: (s, base) => {
    s.attrs.tipo = base.tipo + BALANCE.goals.tipoGain;
  },
  steady: (s, base) => {
    s.counters.breakdowns = base.breakdowns;
    s.stress = BALANCE.goals.stressMax - 1;
  },
  track_cards: (s, base) => {
    s.counters.tag_track = base.trackCards + BALANCE.goals.trackCards;
  },
  free_cards: (s, base) => {
    s.counters.goal_card_spent = base.cardSpent;
  },
};
const missed: Record<GoalId, (s: RunState, base: GoalBase) => void> = {
  no_skips: (s) => {
    s.sem_.skips = 1;
  },
  finals_score: (s) => {
    s.scoresBySem[s.sem] = BALANCE.goals.finalsScore - 0.001;
  },
  save_money: (s, base) => {
    s.money = base.money + BALANCE.goals.moneyGain - 1;
  },
  combos: (s, base) => {
    for (const id of comboIds.slice(0, BALANCE.goals.distinctCombos - 1))
      s.counters[`combo_${id}`] = (base.combos[id] ?? 0) + 1;
  },
  roommate: (s, base) => {
    for (const roommate of base.roommates)
      s.npcs[roommate.id].affinity = roommate.affinity + BALANCE.goals.roommateAffinityGain - 1;
  },
  empty_nights: (s, base) => {
    s.counters.goal_night_cards = base.nightCards + 1;
  },
  fitness: (s, base) => {
    s.attrs.tipo = base.tipo + BALANCE.goals.tipoGain - 1;
  },
  steady: (s, base) => {
    s.counters.breakdowns = base.breakdowns;
    s.stress = BALANCE.goals.stressMax;
  },
  track_cards: (s, base) => {
    s.counters.tag_track = base.trackCards + BALANCE.goals.trackCards - 1;
  },
  free_cards: (s, base) => {
    s.counters.goal_card_spent = base.cardSpent + 1;
  },
};

describe("semester goal predicates", () => {
  test("has exactly the ten stable ordered ids and lookup entries", () => {
    expect(GOALS.map((goal) => goal.id)).toEqual([
      "no_skips",
      "finals_score",
      "save_money",
      "combos",
      "roommate",
      "empty_nights",
      "fitness",
      "steady",
      "track_cards",
      "free_cards",
    ]);
    for (const goal of GOALS) expect(GOAL_BY_ID[goal.id]).toBe(goal);
  });

  for (const id of Object.keys(completed) as GoalId[]) {
    test(`${id} is kept at its exact boundary`, () => {
      const state = fixture();
      const base = goalBase(state);
      completed[id](state, base);
      const before = structuredClone(state);
      expect(GOAL_BY_ID[id].done(frozen(state), frozen(base))).toBe(true);
      expect(state).toEqual(before);
    });
    test(`${id} is missed immediately outside its boundary`, () => {
      const state = fixture();
      const base = goalBase(state);
      missed[id](state, base);
      expect(GOAL_BY_ID[id].done(state, base)).toBe(false);
    });
  }

  test("a previous semester's score and GPA cannot satisfy an absent current score", () => {
    const state = fixture();
    state.scoresBySem[state.sem - 1] = BALANCE.bounds.attr;
    state.gpaBySem[state.sem] = 4;
    expect(GOAL_BY_ID.finals_score.done(state, goalBase(state))).toBe(false);
  });

  test("repeated combos count once, unchanged historical combos not at all", () => {
    const state = fixture();
    for (const id of comboIds) state.counters[`combo_${id}`] = 20;
    const base = goalBase(state);
    expect(GOAL_BY_ID.combos.done(state, base)).toBe(false);
    state.counters[`combo_${comboIds[0]}`] = 200;
    expect(GOAL_BY_ID.combos.done(state, base)).toBe(false);
    completed.combos(state, base);
    expect(GOAL_BY_ID.combos.done(state, base)).toBe(true);
  });

  test("affinity gains are per captured roommate, not pooled or earned by outsiders", () => {
    const state = fixture();
    const base = goalBase(state);
    for (const roommate of base.roommates)
      state.npcs[roommate.id].affinity += Math.ceil(BALANCE.goals.roommateAffinityGain / 2);
    state.npcs.yiwei.affinity = BALANCE.bounds.affinity;
    state.roommates = ["yiwei", "shenmo", "tangguo"];
    expect(GOAL_BY_ID.roommate.done(state, base)).toBe(false);
    completed.roommate(state, base);
    expect(GOAL_BY_ID.roommate.done(state, base)).toBe(true);
  });

  test("prior nights, card spending, track plays and breakdowns are excluded by the base", () => {
    const state = fixture();
    state.counters = { goal_night_cards: 12, goal_card_spent: 9000, tag_track: 30, breakdowns: 4 };
    state.stress = BALANCE.goals.stressMax - 1;
    const base = goalBase(state);
    expect(GOAL_BY_ID.empty_nights.done(state, base)).toBe(true);
    expect(GOAL_BY_ID.free_cards.done(state, base)).toBe(true);
    expect(GOAL_BY_ID.track_cards.done(state, base)).toBe(false);
    expect(GOAL_BY_ID.steady.done(state, base)).toBe(true);
    state.counters.breakdowns = base.breakdowns + 1;
    state.stress = 0;
    expect(GOAL_BY_ID.steady.done(state, base)).toBe(false);
  });

  test("missing counters mean zero, and allnighters or general spent do not measure card goals", () => {
    const state = fixture();
    state.counters = { allnighters: 40, spent: 90000 };
    const base = goalBase(state);
    expect(base).toMatchObject({ nightCards: 0, cardSpent: 0, trackCards: 0, breakdowns: 0 });
    expect(GOAL_BY_ID.empty_nights.done(state, base)).toBe(true);
    expect(GOAL_BY_ID.free_cards.done(state, base)).toBe(true);
  });

  test("snapshots capture only current roommates and detached JSON-safe combo values", () => {
    const state = fixture();
    state.counters = {
      combo_juan: 7,
      combo_zilv: 2,
      tag_track: 9,
      breakdowns: 3,
      goal_night_cards: 4,
      goal_card_spent: 800,
    };
    const before = structuredClone(state);
    const base = goalBase(frozen(state));
    expect(state).toEqual(before);
    expect(base).toMatchObject({
      money: state.money,
      tipo: state.attrs.tipo,
      breakdowns: 3,
      nightCards: 4,
      trackCards: 9,
      cardSpent: 800,
    });
    expect(base.roommates).toEqual(
      state.roommates.map((id) => ({ id, affinity: state.npcs[id].affinity })),
    );
    expect(base.combos.juan).toBe(7);
    expect(base.combos.zilv).toBe(2);
    expect(Object.keys(base.combos).every((id) => Object.hasOwn(COMBOS, id))).toBe(true);
    expect(JSON.parse(JSON.stringify(base))).toEqual(base);
    const copy = structuredClone(base);
    base.roommates[0]!.affinity++;
    base.combos.juan = 100;
    expect(state).toEqual(before);
    const mutable = structuredClone(before);
    const detached = goalBase(mutable);
    mutable.npcs[mutable.roommates[0]].affinity++;
    mutable.counters.combo_juan = (mutable.counters.combo_juan ?? 0) + 1;
    mutable.money++;
    mutable.attrs.tipo++;
    expect(detached).toEqual(copy);
  });
});

describe("deterministic semester offers", () => {
  test("uses the specified independent seed and Fisher-Yates order without touching input", () => {
    const state = fixture();
    const before = structuredClone(state);
    const hash = xmur3(`${state.seed}:goal:${state.sem}`);
    const rng: [number, number, number, number] = [hash(), hash(), hash(), hash()];
    const expected = GOALS.map((goal) => goal.id);
    for (let i = expected.length - 1; i > 0; i--) {
      const j = Math.floor(sfc32(rng) * (i + 1));
      [expected[i], expected[j]] = [expected[j]!, expected[i]!];
    }
    const offer = goalOffer(frozen(state));
    expect(offer).toEqual(expected.slice(0, BALANCE.goals.offerCount));
    expect(new Set(offer).size).toBe(BALANCE.goals.offerCount);
    expect(goalOffer(state)).toEqual(offer);
    expect(goalOffer(JSON.parse(JSON.stringify(state)) as RunState)).toEqual(offer);
    expect(state).toEqual(before);
  });

  test("phase, AI availability and unrelated game RNG do not change the offer", () => {
    const state = fixture();
    const offer = goalOffer(state);
    state.phase = "plan";
    state.aiEnabled = true;
    for (const rng of Object.values(state.rng)) rng.fill(0xffffffff);
    expect(goalOffer(state)).toEqual(offer);
  });

  test.each([0, 7, -1, 8])("has no offers in semester %i", (sem) => {
    const state = fixture();
    state.sem = sem;
    expect(goalOffer(state)).toEqual([]);
  });

  test("offers two distinct goals throughout the configured semester window", () => {
    const state = fixture();
    for (let sem = BALANCE.goals.firstSem; sem <= BALANCE.goals.lastSem; sem++) {
      state.sem = sem;
      const offer = goalOffer(state);
      expect(offer).toHaveLength(BALANCE.goals.offerCount);
      expect(new Set(offer).size).toBe(offer.length);
      expect(offer.every((id) => Object.hasOwn(GOAL_BY_ID, id))).toBe(true);
    }
  });

  test.each([null, "none"] as const)(
    "excludes track goals for track %s, even with a track card",
    (track) => {
      for (let i = 0; i < 100; i++) {
        const state = fixture(`trackless-${i}`);
        state.sem = BALANCE.track.chooseSem;
        state.track = track;
        expect(goalOffer(state)).not.toContain("track_cards");
      }
    },
  );

  test("a chosen track still requires an accessible track-tagged card", () => {
    for (let i = 0; i < 100; i++) {
      const state = fixture(`no-track-card-${i}`);
      state.deck = ["rest"];
      state.discard = ["lib"];
      state.hand = [null, "eat"];
      expect(goalOffer(state)).not.toContain("track_cards");
    }
  });

  test.each(["deck", "discard", "hand"] as const)(
    "track cards in %s make that goal eligible",
    (location) => {
      let offered = false;
      for (let i = 0; i < 100; i++) {
        const state = fixture(`track-location-${i}`);
        state.deck = [];
        state.discard = [];
        state.hand = [null];
        state[location].push("thesis");
        expect(CARDS.thesis.tags).toContain("track");
        if (goalOffer(state).includes("track_cards")) offered = true;
      }
      expect(offered).toBe(true);
    },
  );

  test("tipo and affinity caps exclude impossible gains but include exact-cap gains", () => {
    const seen = new Set<GoalId>();
    for (let i = 0; i < 100; i++) {
      const state = fixture(`caps-${i}`);
      state.attrs.tipo = BALANCE.bounds.attr - BALANCE.goals.tipoGain + 1;
      for (const id of state.roommates)
        state.npcs[id].affinity = BALANCE.bounds.affinity - BALANCE.goals.roommateAffinityGain + 1;
      const impossible = goalOffer(state);
      expect(impossible).not.toContain("fitness");
      expect(impossible).not.toContain("roommate");
      expect(impossible).toHaveLength(BALANCE.goals.offerCount);
      state.attrs.tipo--;
      state.npcs[state.roommates[0]].affinity--;
      for (const id of goalOffer(state)) seen.add(id);
    }
    expect(seen.has("fitness")).toBe(true);
    expect(seen.has("roommate")).toBe(true);
  });

  test("fixed seed samples produce more than one pair", () => {
    const pairs = new Set(
      Array.from({ length: 40 }, (_, i) => goalOffer(fixture(`variety-${i}`)).join(",")),
    );
    expect(pairs.size).toBeGreaterThan(1);
  });
});

describe("taking or skipping a semester goal", () => {
  test("fresh runs initialize the active goal and all four cumulative counters", () => {
    const state = newRun(
      "new-goal-run",
      { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 },
      { daily: false, aiEnabled: false },
    );
    expect(state.goal).toBeNull();
    for (const key of ["goal_night_cards", "goal_card_spent", "goals_kept", "goals_missed"])
      expect(state.counters[key]).toBe(0);
  });

  test("acceptance captures the intro state and follows exactly the skip continuation", () => {
    const state = fixture();
    const before = structuredClone(state);
    const id = goalOffer(state)[0]!;
    const taken = reduce(frozen(state), { t: "takeGoal", id });
    const skipped = reduce(state, { t: "ack" });
    expect(taken.goal).toEqual({ id, base: goalBase(state) });
    expect(taken.phase).toBe("plan");
    expect({ ...taken, goal: null }).toEqual(skipped);
    expect(skipped.goal).toBeNull();
    expect(state).toEqual(before);
    expect(reduce(taken, { t: "takeGoal", id })).toBe(taken);
  });

  test.each(["ms_first_result", "ms_transfer", "ms_track", "ms_recheck"])(
    "preserves the pending %s intro milestone",
    (milestone) => {
      const state = fixture();
      state.event = { def: EVENTS.find((event) => event.id === milestone)! };
      expect(state.event.def).toBeDefined();
      const id = goalOffer(state)[0]!;
      const taken = reduce(state, { t: "takeGoal", id });
      const skipped = reduce(state, { t: "ack" });
      expect(taken.phase).toBe("event");
      expect(taken.event).toEqual(state.event);
      expect(taken.goal).toEqual({ id, base: goalBase(state) });
      expect({ ...taken, goal: null }).toEqual(skipped);
      expect(taken.rng).toEqual(state.rng);
    },
  );

  test("semester grants precede acceptance and cumulative history survives the boundary", () => {
    let state = fixture();
    state.phase = "breakResult";
    state.sem = 2;
    state.flags.scholarship_pending = true;
    state.counters = { goal_night_cards: 7, goal_card_spent: 900, goals_kept: 2, goals_missed: 1 };
    const money = state.money;
    state = reduce(state, { t: "ack" });
    expect(state.phase).toBe("semIntro");
    expect(state.money).toBe(money + BALANCE.economy.scholarship);
    expect(state.counters).toMatchObject({
      goal_night_cards: 7,
      goal_card_spent: 900,
      goals_kept: 2,
      goals_missed: 1,
    });
    const id = goalOffer(state)[0]!;
    const taken = reduce(state, { t: "takeGoal", id });
    expect(taken.goal?.base).toEqual(goalBase(state));
  });

  test("forged, non-offered, duplicate and out-of-window choices return the original reference", () => {
    const state = fixture();
    const notOffered = GOALS.find((goal) => !goalOffer(state).includes(goal.id))!.id;
    expect(reduce(state, { t: "takeGoal", id: notOffered })).toBe(state);
    expect(reduce(state, { t: "takeGoal", id: "forged" } as unknown as Action)).toBe(state);
    const id = goalOffer(state)[0]!;
    state.goal = { id, base: goalBase(state) };
    expect(reduce(state, { t: "takeGoal", id })).toBe(state);
    state.goal = null;
    for (const sem of [0, 7]) {
      state.sem = sem;
      expect(reduce(state, { t: "takeGoal", id })).toBe(state);
    }
  });

  test.each([
    "letter",
    "talents",
    "dorm",
    "plan",
    "resolve",
    "nighttalk",
    "event",
    "outcome",
    "ping",
    "finals",
    "finalsResult",
    "break",
    "breakResult",
    "wrapped",
    "ending",
  ] as const)("rejects acceptance in %s without mutation", (phase) => {
    const state = fixture();
    const id = goalOffer(state)[0]!;
    state.phase = phase;
    const before = structuredClone(state);
    expect(reduce(frozen(state), { t: "takeGoal", id })).toBe(state);
    expect(state).toEqual(before);
  });
});

describe("goal settlement", () => {
  test("no active goal is a no-op", () => {
    const state = fixture();
    const before = structuredClone(state);
    expect(settleGoal(state)).toBeNull();
    expect(state).toEqual(before);
  });

  test.each([true, false])(
    "settles kept=%s once with only the specified reward or no penalty",
    (kept) => {
      const state = fixture();
      const id = "no_skips";
      state.goal = { id, base: goalBase(state) };
      state.sem_.skips = kept ? 0 : 1;
      state.counters.goals_kept = 4;
      state.counters.goals_missed = 3;
      const rng = structuredClone(state.rng);
      expect(settleGoal(state)).toEqual({ id, kept });
      expect(state.goal).toBeNull();
      expect(state.counters.goals_kept).toBe(4 + Number(kept));
      expect(state.counters.goals_missed).toBe(3 + Number(!kept));
      expect(state.stress).toBe(40 - (kept ? BALANCE.goals.relief : 0));
      expect(state.luck).toBe(kept ? BALANCE.goals.luck : 0);
      expect(state.money).toBe(3000);
      expect(state.rng).toEqual(rng);
      expect(state.log).toEqual([]);
      const settled = structuredClone(state);
      expect(settleGoal(state)).toBeNull();
      expect(state).toEqual(settled);
    },
  );

  test("reward clamps through normal effect bounds", () => {
    const state = fixture();
    state.goal = { id: "no_skips", base: goalBase(state) };
    state.stress = BALANCE.goals.relief - 1;
    state.luck = BALANCE.bounds.luck;
    expect(settleGoal(state)).toEqual({ id: "no_skips", kept: true });
    expect(state.stress).toBe(0);
    expect(state.luck).toBe(BALANCE.bounds.luck);
  });

  test("steady is checked before its own relief could cross the strict stress boundary", () => {
    const state = fixture();
    state.goal = { id: "steady", base: goalBase(state) };
    state.stress = BALANCE.goals.stressMax;
    const before = structuredClone(state);
    expect(settleGoal(state)).toEqual({ id: "steady", kept: false });
    expect(state.stress).toBe(before.stress);
    expect(state.luck).toBe(before.luck);
  });
});
