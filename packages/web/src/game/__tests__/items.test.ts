import { describe, expect, test } from "vite-plus/test";

import { ITEMS } from "@/content/items";
import { TALENTS } from "@/content/talents";

import { BALANCE } from "../balance";
import { cardPreview } from "../board";
import { playUntil, type Policy } from "../bot";
import { createShopItems, prepareBreak, shopOffer } from "../breaks";
import { newRun, reduce } from "../engine";
import { mods } from "../mods";
import { createRng, sfc32, xmur3 } from "../rng";
import type { ItemId, MetaSnapshot, RngState, RunState } from "../types";

const META: MetaSnapshot = { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 };
const ids = Object.keys(ITEMS) as ItemId[];
function fixture(shelf: ItemId[] = ["focus_headphones", "thermos", "desk_lamp"]): RunState {
  const state = newRun("item-fixture", META, { daily: false, aiEnabled: false });
  state.phase = "break";
  state.sem = 1;
  state.money = 50000;
  state.stress = 40;
  state.talents = [];
  state.breakState = { options: ["home", "travel", "selfstudy"], winter: false, shopItems: shelf };
  return state;
}
function frozen<T>(value: T): T {
  if (value && typeof value === "object") {
    Object.values(value).forEach(frozen);
    Object.freeze(value);
  }
  return value;
}
function coins(state: RunState): boolean[] {
  const hash = xmur3(`${state.seed}:bot:random:${state.phase}:${state.sem}:${state.turn}`);
  const rng: RngState = [hash(), hash(), hash(), hash()];
  return shopOffer(state).map(() => sfc32(rng) < BALANCE.items.randomBuyChance);
}
function seedWithCoins(state: RunState, wanted: boolean[]): RunState {
  for (let n = 0; n < 1000; n++) {
    state.seed = `item-coins-${n}`;
    if (coins(state).every((coin, i) => coin === wanted[i])) return state;
  }
  throw new Error("No matching deterministic shop coins");
}

describe("fixed dorm shelves", () => {
  test("offers three distinct unowned items, ignoring run identity and all game streams", () => {
    const state = fixture();
    state.items = ["thermos"];
    const original = structuredClone(state);
    const offer = createShopItems(frozen(state));
    expect(offer).toHaveLength(3);
    expect(new Set(offer).size).toBe(3);
    expect(offer).not.toContain("thermos");
    const other = { ...original, runId: "another", daily: true, rng: createRng("different") };
    expect(createShopItems(other)).toEqual(offer);
    expect(state).toEqual(original);
    // Independently derive from sorted catalog IDs, not registry insertion order.
    const remaining = [...ids]
      .reverse()
      .sort()
      .filter((id) => !state.items.includes(id));
    const hash = xmur3(`${state.seed}:shop:${state.sem}`);
    const rng: RngState = [hash(), hash(), hash(), hash()];
    for (let i = remaining.length - 1; i > 0; i--) {
      const j = Math.floor(sfc32(rng) * (i + 1));
      [remaining[i], remaining[j]] = [remaining[j]!, remaining[i]!];
    }
    expect(offer).toEqual(remaining.slice(0, BALANCE.items.offerCount));
  });

  test.each([2, 1, 0])("offers all %i remaining items", (remaining) => {
    const state = fixture();
    state.items = ids.slice(remaining);
    expect(createShopItems(state).sort()).toEqual(ids.slice(0, remaining).sort());
  });

  test("preparation snapshots the shelf; reads are independent copies with no RNG draws", () => {
    const state = fixture();
    prepareBreak(state);
    expect(state.breakState!.shopItems).toEqual(createShopItems(state));
    const snapshot = structuredClone(state);
    const offer = shopOffer(frozen(state));
    offer.pop();
    expect(state).toEqual(snapshot);
    expect(shopOffer({ ...snapshot, breakState: null })).toEqual([]);
  });
});

describe("item purchases", () => {
  test("deducts once through effects, preserves the shelf/options/phase/RNG, and allows multiple buys", () => {
    const state = fixture();
    const original = structuredClone(state);
    const bought = reduce(frozen(state), { t: "buyItem", id: "focus_headphones" });
    expect(bought).not.toBe(state);
    expect(bought.money).toBe(original.money - ITEMS.focus_headphones.price);
    expect(bought.counters.spent).toBe(ITEMS.focus_headphones.price);
    expect(bought.items).toEqual(["focus_headphones"]);
    expect(bought.breakState).toEqual(original.breakState);
    expect(bought.phase).toBe("break");
    expect(bought.rng).toEqual(original.rng);
    expect(shopOffer(bought)).toContain("focus_headphones");
    expect(reduce(bought, { t: "buyItem", id: "focus_headphones" })).toBe(bought);
    const second = reduce(bought, { t: "buyItem", id: "thermos" });
    expect(second.items).toEqual(["focus_headphones", "thermos"]);
    expect(second.counters.spent).toBe(ITEMS.focus_headphones.price + ITEMS.thermos.price);
    expect(state).toEqual(original);
  });

  test.each(["plan", "breakResult"] as const)(
    "rejects purchases in %s by original reference",
    (phase) => {
      const state = fixture();
      state.phase = phase;
      expect(reduce(state, { t: "buyItem", id: "focus_headphones" })).toBe(state);
    },
  );

  test("rejects missing/result shelves, unknown/out-of-offer/owned IDs and insufficient cash", () => {
    const cases: RunState[] = [];
    const missing = fixture();
    missing.breakState = null;
    cases.push(missing);
    const result = fixture();
    result.breakState!.result = { id: "home", deltas: [], text: "" };
    cases.push(result);
    const owned = fixture();
    owned.items = ["focus_headphones"];
    cases.push(owned);
    const poor = fixture();
    poor.money = ITEMS.focus_headphones.price - 1;
    cases.push(poor);
    const absent = fixture(["thermos"]);
    cases.push(absent);
    for (const state of cases)
      expect(reduce(state, { t: "buyItem", id: "focus_headphones" })).toBe(state);
    const state = fixture();
    for (const id of ["unknown", "toString", "__proto__"])
      expect(reduce(state, { t: "buyItem", id: id as ItemId })).toBe(state);
    state.money = ITEMS.focus_headphones.price;
    expect(reduce(state, { t: "buyItem", id: "focus_headphones" }).money).toBe(0);
  });

  test("aggregates talents then permanent items exactly once and only improves study cards", () => {
    const state = fixture();
    state.talents = ["zuotijia"];
    const before = cardPreview(state, "lib", "eve");
    const rest = cardPreview(state, "rest", "eve");
    const bought = reduce(state, { t: "buyItem", id: "focus_headphones" });
    const knowledge = (run: RunState) =>
      cardPreview(run, "lib", "eve").reduce(
        (sum, delta) => sum + ("key" in delta && delta.key === "xueshi" ? delta.value : 0),
        0,
      );
    expect(knowledge(bought)).toBe(
      before.reduce(
        (sum, delta) => sum + ("key" in delta && delta.key === "xueshi" ? delta.value : 0),
        0,
      ) + 1,
    );
    expect(cardPreview(bought, "rest", "eve")).toEqual(rest);
    expect(mods(bought)).toEqual([...TALENTS.zuotijia.mods, ...ITEMS.focus_headphones.mods]);
    const nextSemester = reduce(reduce(bought, { t: "pickBreak", id: "home" }), { t: "ack" });
    expect(nextSemester.sem).toBe(state.sem + 1);
    expect(nextSemester.items).toEqual(["focus_headphones"]);
    expect(knowledge(nextSemester)).toBe(knowledge(bought));
  });
});

describe("shop policies", () => {
  test.each(["grinder", "slacker"] as const)(
    "%s buys only useful mods and keeps the reserve",
    (policy) => {
      const state = fixture(ids);
      state.money =
        Object.values(ITEMS).reduce((sum, item) => sum + item.price, 0) + BALANCE.items.botReserve;
      const original = structuredClone(state);
      const result = playUntil(frozen(state), policy, "breakResult");
      const expected = policy === "grinder" ? ids.slice(0, 6) : ids.slice(6);
      expect(result.items).toEqual(expected);
      expect(result.money).toBeGreaterThanOrEqual(BALANCE.items.botReserve);
      expect(state).toEqual(original);
    },
  );

  test.each(["grinder", "slacker"] as const)("%s reserve boundary is inclusive", (policy) => {
    const id = policy === "grinder" ? "focus_headphones" : "thermos";
    const state = fixture([id]);
    state.breakState!.options = ["home"];
    state.money = ITEMS[id].price + BALANCE.items.botReserve;
    expect(playUntil(state, policy, "breakResult").items).toEqual([id]);
    state.money--;
    expect(playUntil(state, policy, "breakResult").items).toEqual([]);
  });

  test.each([
    [false, false, false],
    [true, false, true],
    [true, true, true],
  ])("random replays fixed coins %j", (...wanted) => {
    const state = seedWithCoins(fixture(), wanted);
    state.breakState!.options = ["home"];
    const original = structuredClone(state);
    const result = playUntil(frozen(state), "random", "breakResult");
    expect(result.items).toEqual(shopOffer(state).filter((_, i) => wanted[i]));
    expect(result.rng).toEqual(original.rng);
    expect(state).toEqual(original);
  });

  test("random consumes coins for owned and unaffordable entries before later entries", () => {
    const state = seedWithCoins(fixture(["used_textbooks", "focus_headphones", "thermos"]), [
      true,
      false,
      true,
    ]);
    state.items = ["used_textbooks"];
    state.money = ITEMS.thermos.price;
    state.breakState!.options = ["home"];
    expect(playUntil(state, "random", "breakResult").items).toEqual(["used_textbooks", "thermos"]);
    state.items = [];
    expect(playUntil(state, "random", "breakResult").items).toEqual(["thermos"]);
  });

  test.each(["random", "grinder", "slacker"] as Policy[])(
    "%s falls through to an affordable vacation after shopping",
    (policy) => {
      const id = policy === "grinder" ? "focus_headphones" : "thermos";
      const state = seedWithCoins(fixture([id]), [true]);
      state.money = ITEMS[id].price;
      if (policy !== "random") state.money += BALANCE.items.botReserve;
      // A pre-offered expensive option must be filtered even when no purchase is affordable.
      state.breakState!.options = ["home", "tour", "travel"];
      const result = playUntil(state, policy, "breakResult");
      expect(result.phase).toBe("breakResult");
      if (policy === "random") expect(result.breakState!.result!.id).toBe("home");
      expect(result.money).toBeGreaterThanOrEqual(0);
    },
  );
});
