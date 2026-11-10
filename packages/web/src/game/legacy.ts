import { ATTRS, BALANCE, clamp } from "./balance";
import type { LegacyPick, RunState } from "./types";

export function legacySlots(resolved: number): number {
  let slots = BALANCE.outcomes.legacySlots[0].slots as number;
  for (const threshold of BALANCE.outcomes.legacySlots) {
    if (resolved >= threshold.resolved) slots = threshold.slots;
  }
  return slots;
}

/** The ending screen offers one of this run's talents, savings, or the highest attribute. */
export function legacyChoices(state: RunState): LegacyPick[] {
  let highest = ATTRS[0]!;
  for (const attr of ATTRS) {
    if (state.attrs[attr] > state.attrs[highest]) highest = attr;
  }
  return [
    ...state.talents.map((id): LegacyPick => ({ kind: "talent", id })),
    {
      kind: "money",
      amount: Math.min(
        BALANCE.outcomes.legacyMoneyCap,
        Math.floor(Math.max(0, state.money) * BALANCE.outcomes.legacyMoneyRate),
      ),
    },
    { kind: "attr", attr: highest },
  ];
}

/** Called on the cloned run after base major/talents initialization, before start mods. */
export function applyLegacy(state: RunState): void {
  for (const legacy of state.meta.legacy.slice(0, legacySlots(state.meta.regretsResolved))) {
    switch (legacy.kind) {
      case "talent":
        if (!state.talents.includes(legacy.id)) state.talents.push(legacy.id);
        break;
      case "money":
        state.money += clamp(legacy.amount, 0, BALANCE.outcomes.legacyMoneyCap);
        break;
      case "attr":
        state.attrs[legacy.attr] = clamp(
          state.attrs[legacy.attr] + BALANCE.outcomes.legacyAttrBonus,
          0,
          BALANCE.bounds.attr,
        );
        break;
    }
  }
}
