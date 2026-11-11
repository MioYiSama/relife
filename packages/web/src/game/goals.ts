import { CARDS } from "../content/cards";
import { COMBOS } from "../content/combos";
import { BALANCE } from "./balance";
import { applyEffects, count } from "./effects";
import { sfc32, xmur3 } from "./rng";
import type { ComboId, RngState, RoommateId, RunState, StickerId } from "./types";

export type GoalId =
  | "no_skips"
  | "finals_score"
  | "save_money"
  | "combos"
  | "roommate"
  | "empty_nights"
  | "fitness"
  | "steady"
  | "track_cards"
  | "free_cards";

export interface GoalBase {
  money: number;
  tipo: number;
  roommates: { id: RoommateId; affinity: number }[];
  combos: Partial<Record<ComboId, number>>;
  breakdowns: number;
  nightCards: number;
  trackCards: number;
  cardSpent: number;
}
export interface GoalDef {
  id: GoalId;
  text: string;
  sticker: StickerId;
  done: (s: RunState, base: GoalBase) => boolean;
}
export interface GoalResult {
  id: GoalId;
  kept: boolean;
}

const G = BALANCE.goals;
const COMBO_IDS = Object.keys(COMBOS) as ComboId[];
export const GOALS: readonly GoalDef[] = [
  { id: "no_skips", text: "这学期我不翘课", sticker: "books", done: (s) => s.sem_.skips === 0 },
  {
    id: "finals_score",
    text: `期末我要考到 ${G.finalsScore} 分`,
    sticker: "memo",
    done: (s) => (s.scoresBySem[s.sem] ?? -Infinity) >= G.finalsScore,
  },
  {
    id: "save_money",
    text: `我再攒下 ${G.moneyGain} 块`,
    sticker: "money-bag",
    done: (s, base) => s.money - base.money >= G.moneyGain,
  },
  {
    id: "combos",
    text: `我试出 ${G.distinctCombos} 种连携`,
    sticker: "sparkles",
    done: (s, base) =>
      COMBO_IDS.filter((id) => (s.counters["combo_" + id] ?? 0) > (base.combos[id] ?? 0)).length >=
      G.distinctCombos,
  },
  {
    id: "roommate",
    text: `我让一位室友的好感涨 ${G.roommateAffinityGain} 点`,
    sticker: "handshake",
    done: (s, base) =>
      base.roommates.some(
        ({ id, affinity }) => s.npcs[id].affinity - affinity >= G.roommateAffinityGain,
      ),
  },
  {
    id: "empty_nights",
    text: "这学期我把深夜空出来",
    sticker: "zzz",
    done: (s, base) => (s.counters.goal_night_cards ?? 0) === base.nightCards,
  },
  {
    id: "fitness",
    text: `我把体魄练高 ${G.tipoGain} 点`,
    sticker: "flexed-biceps",
    done: (s, base) => s.attrs.tipo - base.tipo >= G.tipoGain,
  },
  {
    id: "steady",
    text: `我不崩溃，期末压力不到 ${G.stressMax}`,
    sticker: "leaf-fluttering-in-wind",
    done: (s, base) => (s.counters.breakdowns ?? 0) === base.breakdowns && s.stress < G.stressMax,
  },
  {
    id: "track_cards",
    text: `我打出 ${G.trackCards} 张方向牌`,
    sticker: "compass",
    done: (s, base) => (s.counters.tag_track ?? 0) - base.trackCards >= G.trackCards,
  },
  {
    id: "free_cards",
    text: "我不在卡牌上花钱",
    sticker: "coin",
    done: (s, base) => (s.counters.goal_card_spent ?? 0) === base.cardSpent,
  },
];
export const GOAL_BY_ID = Object.fromEntries(GOALS.map((goal) => [goal.id, goal])) as Record<
  GoalId,
  GoalDef
>;

export function goalBase(s: RunState): GoalBase {
  return {
    money: s.money,
    tipo: s.attrs.tipo,
    roommates: s.roommates.map((id) => ({ id, affinity: s.npcs[id].affinity })),
    combos: Object.fromEntries(COMBO_IDS.map((id) => [id, s.counters["combo_" + id] ?? 0])),
    breakdowns: s.counters.breakdowns ?? 0,
    nightCards: s.counters.goal_night_cards ?? 0,
    trackCards: s.counters.tag_track ?? 0,
    cardSpent: s.counters.goal_card_spent ?? 0,
  };
}

/** Offers use private entropy: rendering and reloading never advance game streams. */
export function goalOffer(s: RunState): GoalId[] {
  if (s.sem < G.firstSem || s.sem > G.lastSem) return [];
  const ids = GOALS.filter(({ id }) => {
    if (id === "fitness") return s.attrs.tipo + G.tipoGain <= BALANCE.bounds.attr;
    if (id === "roommate")
      return s.roommates.some(
        (npc) => s.npcs[npc].affinity + G.roommateAffinityGain <= BALANCE.bounds.affinity,
      );
    if (id === "track_cards")
      return (
        s.track !== null &&
        s.track !== "none" &&
        [s.deck, s.discard, s.hand].some((cards) =>
          cards.some((card) => card !== null && CARDS[card].tags.includes("track")),
        )
      );
    return true;
  }).map(({ id }) => id);
  const hash = xmur3(s.seed + ":goal:" + s.sem);
  const rng: RngState = [hash(), hash(), hash(), hash()];
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(sfc32(rng) * (i + 1));
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
  }
  return ids.slice(0, G.offerCount);
}

/** Called after finals consequences, before any goal reward can affect its predicate. */
export function settleGoal(s: RunState): GoalResult | null {
  if (!s.goal) return null;
  const { id, base } = s.goal;
  const kept = GOAL_BY_ID[id].done(s, base);
  count(s, kept ? "goals_kept" : "goals_missed");
  if (kept) applyEffects(s, [{ stress: -G.relief }, { luck: G.luck }]);
  s.goal = null;
  return { id, kept };
}
