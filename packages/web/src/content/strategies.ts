import type { StrategyDef, StrategyId } from "@/game/types";

export const STRATEGIES: Record<StrategyId, StrategyDef> = {
  cram: { id: "cram", name: "通宵突击", sticker: "alarm-clock" },
  ask: { id: "ask", name: "找人划重点", sticker: "speech-balloon" },
  zen: { id: "zen", name: "裸考", sticker: "herb" },
  cheat: { id: "cheat", name: "打小抄", sticker: "page-facing-up" },
};
