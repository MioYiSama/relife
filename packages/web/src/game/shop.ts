import { ITEM_IDS } from "@/content/reference-ids";

import { BALANCE } from "./balance";
import { sfc32, xmur3 } from "./rng";
import type { ItemId, RngState, RunState } from "./types";

/** Save migrations need shelf derivation without loading the gameplay catalog. */
export function createShopItems(state: Pick<RunState, "seed" | "sem" | "items">): ItemId[] {
  const ids = (Object.keys(ITEM_IDS) as ItemId[]).sort().filter((id) => !state.items.includes(id));
  const hash = xmur3(`${state.seed}:shop:${state.sem}`);
  const rng: RngState = [hash(), hash(), hash(), hash()];
  for (let index = ids.length - 1; index > 0; index--) {
    const other = Math.floor(sfc32(rng) * (index + 1));
    [ids[index], ids[other]] = [ids[other]!, ids[index]!];
  }
  return ids.slice(0, BALANCE.items.offerCount);
}
