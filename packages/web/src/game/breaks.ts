import { BREAKS } from "@/content/breaks";
import { ITEMS } from "@/content/items";

import { BALANCE } from "./balance";
import { matches } from "./cond";
import { applyEffects } from "./effects";
import { mods } from "./mods";
import { shuffle, weighted } from "./rng";
import { createShopItems } from "./shop";
import type { BreakId, Effect, ItemId, RunState } from "./types";

export { createShopItems } from "./shop";

type Destination = "mountain" | "sea" | "city";

export function available(state: RunState, id: BreakId): boolean {
  const option = BREAKS[id];
  return matches(state, option.when) && (option.cost === undefined || state.money >= option.cost);
}

export function prepareBreak(state: RunState): void {
  if (state.sem >= BALANCE.finals.defenseSem) return;
  const pool = (Object.keys(BREAKS) as BreakId[]).filter(
    (id) => id !== "home" && available(state, id),
  );
  const options: BreakId[] = ["home"];
  while (options.length < BALANCE.breaks.count && pool.length > 0) {
    const id = weighted(state, "misc", pool, () => 1);
    options.push(id);
    pool.splice(pool.indexOf(id), 1);
  }
  state.breakState = {
    options: shuffle(state, "misc", options),
    winter: state.sem % 2 === 0,
    shopItems: createShopItems(state),
  };
  state.phase = "break";
}

export function shopOffer(state: RunState): ItemId[] {
  return [...(state.breakState?.shopItems ?? [])];
}

export function buyItem(state: RunState, id: ItemId): boolean {
  const current = state.breakState;
  if (
    state.phase !== "break" ||
    !current ||
    current.result ||
    !Object.hasOwn(ITEMS, id) ||
    !current.shopItems.includes(id) ||
    state.items.includes(id) ||
    state.money < ITEMS[id].price
  )
    return false;
  applyEffects(state, [{ money: -ITEMS[id].price }]);
  state.items.push(id);
  return true;
}

export function takeBreak(state: RunState, id: BreakId, sub?: Destination): boolean {
  const current = state.breakState;
  if (
    state.phase !== "break" ||
    !current ||
    current.result ||
    !current.options.includes(id) ||
    !available(state, id)
  )
    return false;
  if (id === "travel" ? sub !== "mountain" && sub !== "sea" && sub !== "city" : sub !== undefined)
    return false;

  const option = BREAKS[id];
  let effects: Effect[] = option.effects;
  if (id === "home" && current.winter)
    effects = [...effects, { money: BALANCE.breaks.winterMoney }];
  if (id === "travel") {
    effects = [...effects];
    if (sub === "mountain") effects.push({ attr: "tipo", add: BALANCE.breaks.mountainTipo });
    else if (sub === "sea") effects.push({ flag: "saw_sea" });
    else effects.push({ attr: "yueli", add: BALANCE.breaks.cityYueli });
    let multiplier = 1;
    for (const mod of mods(state)) if (mod.k === "breakMul" && mod.id === id) multiplier *= mod.mul;
    if (multiplier !== 1) {
      effects = effects.map((effect) =>
        "attr" in effect && effect.add > 0 && (effect.attr === "yueli" || effect.attr === "linggan")
          ? { ...effect, add: Math.ceil(effect.add * multiplier) }
          : effect,
      );
    }
  }
  const deltas = applyEffects(state, effects);
  current.result = { id, ...(sub ? { sub } : {}), deltas, text: option.text };
  state.phase = "breakResult";
  return true;
}
