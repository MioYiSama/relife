import { ATTRS, BALANCE, gpa } from "./balance";
import { regretDone } from "./regrets";
import type { ComboId, RunState, TitleId } from "./types";

/** Table order is the tie-breaker. C7 supplies no fractional strength formulas. */
export const TITLE_ORDER: readonly TitleId[] = [
  "zao8",
  "qiaoke",
  "dianming",
  "dingzi",
  "aoye",
  "tuanchong",
  "yueguang",
  "jinku",
  "cike",
  "liushi",
  "yaxian",
  "lianzhao",
  "ganfanwang",
  "xiagu",
  "sheniu",
  "duxing",
  "yongdong",
  "penquan",
  "shimian",
  "liubian",
  "ouhuang",
  "feiqiu",
  "gangtie",
  "bengkui",
  "lianai",
  "solo",
  "dagong",
  "laomo",
  "foxi",
  "juanwang",
  "shijian",
  "shihuai",
];

export function comboIds(state: RunState): ComboId[] {
  return Object.keys(state.counters)
    .filter((key) => key.startsWith("combo_") && state.counters[key]! > 0)
    .map((key) => key.slice("combo_".length) as ComboId);
}

export function titleScore(state: RunState, id: TitleId): number {
  const c = (key: string) => state.counters[key] ?? 0;
  const limits = BALANCE.outcomes.titles;
  const averageGpa = gpa(state);
  let earned: boolean;
  switch (id) {
    case "zao8":
      earned = c("zao8Attended") >= limits.zao8;
      break;
    case "qiaoke":
      earned = c("skips") >= limits.skips && c("caught") <= limits.caughtMax;
      break;
    case "dianming":
      earned = c("caught") >= limits.caught;
      break;
    case "dingzi":
      earned = c("tag_study") >= limits.study;
      break;
    case "aoye":
      earned = c("allnighters") >= limits.allnighters;
      break;
    case "tuanchong":
      earned =
        state.roommates.reduce((sum, npc) => sum + state.npcs[npc].affinity, 0) >=
        limits.roommateAffinity;
      break;
    case "yueguang":
      earned = state.money < limits.poorMoney && c("spent") >= limits.spent;
      break;
    case "jinku":
      earned = state.money >= limits.savings;
      break;
    case "cike":
      earned = averageGpa >= limits.gpa;
      break;
    case "liushi":
      earned =
        averageGpa >= limits.passGpaMin && averageGpa < limits.passGpaMax && c("failed") === 0;
      break;
    case "yaxian":
      earned = c("edge") >= limits.edge;
      break;
    case "lianzhao":
      earned = comboIds(state).length >= limits.combos;
      break;
    case "ganfanwang":
      earned = c("eat") >= limits.eat;
      break;
    case "xiagu":
      earned = c("game") >= limits.game;
      break;
    case "sheniu":
      earned = state.attrs.renyuan >= limits.attr;
      break;
    case "duxing":
      earned = Object.values(state.npcs)
        .filter((npc) => npc.met)
        .every((npc) => npc.affinity < limits.lonerAffinity);
      break;
    case "yongdong":
      earned = state.attrs.tipo >= limits.attr;
      break;
    case "penquan":
      earned = state.attrs.linggan >= limits.attr;
      break;
    case "shimian":
      earned = state.attrs.yueli >= limits.attr;
      break;
    case "liubian":
      earned = ATTRS.every((attr) => state.attrs[attr] >= limits.balancedAttr);
      break;
    case "ouhuang":
      earned = c("lowWins") >= limits.luckyChecks;
      break;
    case "feiqiu":
      earned = c("highLosses") >= limits.luckyChecks;
      break;
    case "gangtie":
      earned =
        state.stress < limits.stressMax &&
        c("maxStress") < limits.stressMax &&
        state.history.every((turn) => turn.stress < limits.stressMax);
      break;
    case "bengkui":
      earned = c("breakdowns") >= limits.breakdowns;
      break;
    case "lianai":
      earned = c("dates") >= limits.dates;
      break;
    case "solo":
      earned = !state.flags.dating && !state.flags.dating_ever && !state.flags.confessed;
      break;
    case "dagong":
      earned = c("work") >= limits.work;
      break;
    case "laomo":
      earned = c("tag_club") >= limits.club;
      break;
    case "foxi":
      earned = c("idle") >= limits.idle;
      break;
    case "juanwang":
      earned =
        state.attrs.xueshi >= limits.attr &&
        state.history.length > 0 &&
        state.history.reduce((sum, turn) => sum + turn.stress, 0) / state.history.length >=
          limits.meanStress;
      break;
    case "shijian":
      earned = state.history.filter((turn) => turn.full).length >= limits.fullTurns;
      break;
    case "shihuai":
      earned =
        state.regrets.length === BALANCE.outcomes.regretCount &&
        state.regrets.every((regret) => regretDone(state, regret));
      break;
  }
  return earned ? 1 : 0;
}

export function titleIds(state: RunState): TitleId[] {
  return TITLE_ORDER.filter((id) => titleScore(state, id) > 0).slice(
    0,
    BALANCE.outcomes.titleLimit,
  );
}
