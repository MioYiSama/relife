import { ITEMS } from "../content/items";
import { MUTATORS } from "../content/mutators";
import { TALENTS } from "../content/talents";
import type { Mod, RunState } from "./types";
export function mods(s: RunState): Mod[] {
  return [
    ...s.talents.flatMap((id) => TALENTS[id].mods),
    ...s.items.flatMap((id) => ITEMS[id].mods),
    ...(s.mutator === null ? [] : MUTATORS[s.mutator].mods),
  ];
}
export function hasMod(s: RunState, k: Mod["k"]): boolean {
  return mods(s).some((m) => m.k === k);
}
export function sumMod(s: RunState, k: Mod["k"]): number {
  return mods(s).reduce((n, m) => (m.k === k && "add" in m ? n + m.add : n), 0);
}
export function mulMod(s: RunState, k: Mod["k"]): number {
  return mods(s).reduce((n, m) => (m.k === k && "mul" in m ? n * m.mul : n), 1);
}
