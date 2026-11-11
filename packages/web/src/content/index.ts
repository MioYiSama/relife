import { BALANCE } from "@/game/balance";
import type { Cond, Effect, EventDef, ItemDef, NpcId, Outcome } from "@/game/types";

import { BREAKS } from "./breaks";
import { CARDS } from "./cards";
import { CLUBS } from "./clubs";
import { COMBOS } from "./combos";
import { ENDINGS } from "./endings";
import duoduo from "./events/arc-duoduo";
import juzuo from "./events/arc-juzuo";
import laoqin from "./events/arc-laoqin";
import shenmo from "./events/arc-shenmo";
import tangguo from "./events/arc-tangguo";
import xiaoman from "./events/arc-xiaoman";
import xiazhi from "./events/arc-xiazhi";
import xinghe from "./events/arc-xinghe";
import yiwei from "./events/arc-yiwei";
import ziheng from "./events/arc-ziheng";
import callbacks from "./events/callback";
import club from "./events/club";
import crisis from "./events/crisis";
import body from "./events/daily-body";
import campus from "./events/daily-campus";
import canteen from "./events/daily-canteen";
import classroom from "./events/daily-class";
import course from "./events/daily-course";
import dorm from "./events/daily-dorm";
import library from "./events/daily-library";
import money from "./events/daily-money";
import major from "./events/major";
import milestone, {
  FIRST_RESULT_TEXT,
  MIDWAY_COPY,
  SPRINT_COPY,
  getTrackMilestone,
} from "./events/milestone";
import nightTopics from "./events/nighttalk";
import pings from "./events/pings";
import rare from "./events/rare";
import track from "./events/track";
import { ITEMS, ITEM_RULE_TEXT } from "./items";
import { MAJORS } from "./majors";
import { NPCS } from "./npcs";
import { REGRETS } from "./regrets";
import { STICKER_IDS } from "./stickers.gen";
import { STRATEGIES } from "./strategies";
import { TALENTS } from "./talents";
import { TITLES } from "./titles";
import { TRACKS } from "./tracks";

export {
  CARDS,
  ITEMS,
  MAJORS,
  TALENTS,
  NPCS,
  CLUBS,
  COMBOS,
  ENDINGS,
  TITLES,
  REGRETS,
  BREAKS,
  STRATEGIES,
  TRACKS,
};
export const NIGHT_TOPICS = nightTopics;
export const EVENTS: EventDef[] = [
  ...milestone,
  ...crisis,
  ...ziheng,
  ...duoduo,
  ...xiaoman,
  ...yiwei,
  ...tangguo,
  ...shenmo,
  ...xinghe,
  ...xiazhi,
  ...laoqin,
  ...juzuo,
  ...club,
  ...major,
  ...track,
  ...rare,
  ...dorm,
  ...classroom,
  ...canteen,
  ...library,
  ...campus,
  ...course,
  ...money,
  ...body,
  ...callbacks,
  ...pings,
];
export const EVENT_BY_ID: Record<string, EventDef> = Object.fromEntries(
  EVENTS.map((event) => [event.id, event]),
);

/** Only flags set by documented engine transitions, never a wildcard exemption. */
export const ENGINE_GENERATED_FLAGS: Record<string, true> = {
  promise_active: true, // accepted ping promise; cleared at next week's settlement, derived again on load
  scholarship: true,
  scholarship_ever: true, // finals score >= 3.7
  dating_ever: true, // effect interpreter preserves a past relationship
  saved_10000: true, // semester-end savings
  own_choice: true, // an active direction selected in semester four
  defense_failed: true, // graduation defense score < 60
  saw_sea: true, // travel's sea destination
  contest_win: true, // synthesized roommate contest
  farewell_dinner: true,
  follow_love: true, // synthesized farewell choices
  track_switched: true,
  baoyan_lost: true, // semester-six direction transitions
  crush_xinghe: true,
  crush_xiazhi: true, // first completed romance beat two
};

export const REQUIRED_CONTENT_FLAGS = [
  // C8 flags (counter-, attribute-, and arc-based regrets need no artificial flag).
  "dating",
  "dating_ever",
  "farewell_dinner",
  "saw_sea",
  "scholarship",
  "scholarship_ever",
  "marathon",
  "said_no",
  "sunrise",
  "on_stage",
  "thanked",
  "saved_10000",
  "own_choice",
  "track_switched",
  "baoyan_lost",
  // C9 flag-based endings, in priority order.
  "deja_vu_3",
  "lottery_win",
  "dropout",
  "startup_hit",
  "defense_failed",
  "paper_accepted",
  "canteen_invest",
  "band_signed",
  "tryout_pass",
  "viral",
  "manuscript_done",
  "openmic",
  "game_jam",
  "adopt_cat",
  "enlist",
  "zhijiao_apply",
  "follow_love",
  "inherit",
  "tangguo_shop",
  "counselor_offer",
  "learned_code",
  "freelance_gig",
] as const;

/** G9/G7 explicitly synthesize these choice lists; all other events retain C11's quota. */
export const DYNAMIC_MILESTONE_IDS: Record<string, true> = {
  ms_clubs: true,
  ms_transfer: true,
  ms_track: true,
  ms_recheck: true,
  ms_contest: true,
  ms_farewell: true,
};

const limits = BALANCE.content;
const length = (value: string) => [...value].length;
const npcIds = Object.keys(NPCS) as NpcId[];

type Budget = {
  attrs: number;
  stress: number;
  money: number;
  affinity: Partial<Record<NpcId, number>>;
};
function setsRefusalFlag(effects: readonly Effect[]): boolean {
  return effects.some(
    (effect) =>
      ("flag" in effect && effect.flag === "said_no" && effect.value !== false) ||
      ("then" in effect && (setsRefusalFlag(effect.then) || setsRefusalFlag(effect.else ?? []))),
  );
}

/** Validate original arrays, not EVENT_BY_ID: a map would hide duplicate event ids. */
export function validateContent(
  events: readonly EventDef[] = EVENTS,
  itemDefs: readonly ItemDef[] = Object.values(ITEMS),
): string[] {
  const errors: string[] = [];
  const eventIds = new Set(events.map((event) => event.id));
  const producedFlags = new Set(Object.keys(ENGINE_GENERATED_FLAGS));
  const seenEvents = new Set<string>();
  let refusedEvents = 0;
  const error = (path: string, message: string) => errors.push(`${path}: ${message}`);
  const ref = (path: string, value: string, registry: object, domain: string) => {
    if (!Object.prototype.hasOwnProperty.call(registry, value))
      error(path, `unknown ${domain} ${value}`);
  };
  const prose = (path: string, value: string) => {
    if (/[他她]/u.test(value)) error(path, "contains forbidden pronoun");
  };
  const lines = (path: string, values: readonly string[], max: number, paragraphMax?: number) => {
    if (length(values.join("")) > max) error(path, `text exceeds ${max} characters`);
    if (paragraphMax !== undefined && values.length > paragraphMax)
      error(path, `text exceeds ${paragraphMax} paragraphs`);
    values.forEach((value, index) => prose(`${path}[${index}]`, value));
  };
  const condition = (path: string, cond: Cond | undefined): void => {
    if (!cond) return;
    if ("all" in cond) cond.all.forEach((part, index) => condition(`${path}.all[${index}]`, part));
    else if ("any" in cond)
      cond.any.forEach((part, index) => condition(`${path}.any[${index}]`, part));
    else if ("not" in cond) condition(`${path}.not`, cond.not);
    else if ("npc" in cond && cond.npc !== "crush") ref(path, cond.npc, NPCS, "NPC");
    else if ("beat" in cond && cond.beat !== "crush") ref(path, cond.beat, NPCS, "NPC");
    else if ("club" in cond) ref(path, cond.club, CLUBS, "club");
    else if ("clubBeat" in cond) ref(path, cond.clubBeat, CLUBS, "club");
    else if ("major" in cond)
      (Array.isArray(cond.major) ? cond.major : [cond.major]).forEach((id) =>
        ref(path, id, MAJORS, "major"),
      );
    else if ("talent" in cond) ref(path, cond.talent, TALENTS, "talent");
    else if ("track" in cond)
      (Array.isArray(cond.track) ? cond.track : [cond.track]).forEach((id) =>
        ref(path, id, TRACKS, "track"),
      );
  };
  const effects = (path: string, values: readonly Effect[]): void => {
    values.forEach((effect, index) => {
      const at = `${path}[${index}]`;
      if ("when" in effect) condition(`${at}.when`, effect.when);
      if ("then" in effect) {
        effects(`${at}.then`, effect.then);
        if (effect.else) effects(`${at}.else`, effect.else);
      } else if ("promise" in effect) {
        if (effect.npc !== "roommate_random") ref(at, effect.npc, NPCS, "NPC");
        if (!Object.values(CARDS).some((card) => card.tags.includes(effect.promise)))
          error(at, `unknown promise tag ${effect.promise}`);
      } else if ("npc" in effect && !["crush", "roommate_random", "roommates"].includes(effect.npc))
        ref(at, effect.npc, NPCS, "NPC");
      else if ("meet" in effect) ref(at, effect.meet, NPCS, "NPC");
      else if ("addCard" in effect) ref(at, effect.addCard, CARDS, "card");
      else if ("removeCard" in effect) ref(at, effect.removeCard, CARDS, "card");
      else if ("joinClub" in effect) ref(at, effect.joinClub, CLUBS, "club");
      else if ("setMajor" in effect) ref(at, effect.setMajor, MAJORS, "major");
      else if ("setTrack" in effect) ref(at, effect.setTrack, TRACKS, "track");
      else if ("beat" in effect && !(effect.beat in NPCS) && !(effect.beat in CLUBS))
        error(at, `unknown NPC or club ${effect.beat}`);
      else if ("queue" in effect && !eventIds.has(effect.queue))
        error(at, `unknown event ${effect.queue}`);
      else if ("flag" in effect && effect.value !== false) producedFlags.add(effect.flag);
    });
  };
  // Branches are separate possible outcomes, not additive rewards.
  const budgetPaths = (
    values: readonly Effect[],
    initial: Budget[],
    allowLottery: boolean,
  ): Budget[] => {
    let paths = initial;
    for (const effect of values) {
      if ("then" in effect) {
        paths = paths.flatMap((budget) => [
          ...budgetPaths(effect.then, [budget], allowLottery),
          ...budgetPaths(effect.else ?? [], [budget], allowLottery),
        ]);
        continue;
      }
      paths = paths.map((previous) => {
        const budget: Budget = { ...previous, affinity: { ...previous.affinity } };
        if ("attr" in effect) budget.attrs += Math.max(0, effect.add);
        if ("stress" in effect) budget.stress += effect.stress;
        // C9's lottery payout is the sole static monetary exception to C11.
        if ("money" in effect && !(allowLottery && effect.money === limits.lotteryPayout))
          budget.money += effect.money;
        if ("npc" in effect && "add" in effect) {
          const recipients =
            effect.npc === "roommates" || effect.npc === "roommate_random"
              ? npcIds.filter((id) => NPCS[id].roommate)
              : effect.npc === "crush"
                ? npcIds.filter((id) => id === "xinghe" || id === "xiazhi")
                : [effect.npc];
          for (const id of recipients)
            budget.affinity[id] = (budget.affinity[id] ?? 0) + effect.add;
        }
        return budget;
      });
    }
    return paths;
  };
  const outcome = (
    path: string,
    value: Outcome,
    event: EventDef,
    cost: number,
    allowLottery = false,
  ) => {
    lines(`${path}.text`, value.text, limits.outcomeMax);
    effects(`${path}.effects`, value.effects);
    const extended =
      event.pool === "milestone" ||
      ((event.pool === "arc" || event.pool === "club") && (event.beat === 3 || event.beat === 4));
    const mul = extended ? limits.extendedMultiplier : 1;
    // C3's canteen partnership commits the stated investment, not an ordinary story reward.
    const investment =
      event.id === "daily_canteen_wangyi_3" &&
      cost === limits.investmentCost &&
      value.effects.some((effect) => "flag" in effect && effect.flag === "canteen_invest");
    const paths = budgetPaths(
      value.effects,
      [{ attrs: 0, stress: 0, money: investment ? 0 : -cost, affinity: {} }],
      allowLottery,
    );
    if (paths.some((budget) => budget.attrs > limits.attrMax * mul))
      error(path, "attribute budget exceeded");
    if (paths.some((budget) => Math.abs(budget.stress) > limits.stressMax * mul))
      error(path, "stress budget exceeded");
    if (paths.some((budget) => Math.abs(budget.money) > limits.moneyMax * mul))
      error(path, "money budget exceeded");
    if (
      paths.some((budget) =>
        Object.values(budget.affinity).some((value) => Math.abs(value) > limits.affinityMax * mul),
      )
    )
      error(path, "affinity budget exceeded");
  };

  for (const event of events) {
    const at = event.id;
    if (seenEvents.has(at)) error(at, "duplicate event id");
    seenEvents.add(at);
    prose(`${at}.title`, event.title);
    lines(`${at}.text`, event.text, limits.bodyMax, limits.paragraphMax);
    if (event.again !== undefined) {
      if (!event.again.join("").trim()) error(`${at}.again`, "requires non-empty repeat body");
      lines(`${at}.again`, event.again, limits.bodyMax, limits.paragraphMax);
    }
    condition(`${at}.when`, event.when);
    if (event.speaker) ref(`${at}.speaker`, event.speaker, NPCS, "NPC");
    if (event.arc)
      ref(
        `${at}.arc`,
        event.arc,
        event.pool === "club" ? CLUBS : NPCS,
        event.pool === "club" ? "club" : "NPC",
      );
    if (
      !(event.pool === "milestone" && DYNAMIC_MILESTONE_IDS[at]) &&
      (event.choices.length < limits.choiceMin || event.choices.length > limits.choiceMax)
    )
      error(at, "requires 2–3 choices");
    if (
      event.choices.some(
        (choice) =>
          choice.sayNo ||
          setsRefusalFlag(choice.ok.effects) ||
          setsRefusalFlag(choice.fail?.effects ?? []),
      )
    )
      refusedEvents++;
    event.choices.forEach((choice, index) => {
      const path = `${at}.choices[${index}]`;
      prose(`${path}.label`, choice.label);
      if (length(choice.label) > limits.labelMax)
        error(path, `label exceeds ${limits.labelMax} characters`);
      condition(`${path}.when`, choice.when);
      if (choice.check && choice.chance !== undefined)
        error(path, "check and chance are exclusive");
      if ((choice.check || choice.chance !== undefined) && !choice.fail)
        error(path, "check/chance requires fail");
      if (choice.sayNo) producedFlags.add("said_no");
      outcome(
        `${path}.ok`,
        choice.ok,
        event,
        choice.cost ?? 0,
        event.id === "rare_lottery" &&
          choice.cost === limits.lotteryCost &&
          choice.chance === limits.lotteryChance,
      );
      if (choice.fail) outcome(`${path}.fail`, choice.fail, event, choice.cost ?? 0);
    });
  }

  const tables = {
    CARDS,
    ITEMS,
    MAJORS,
    TALENTS,
    NPCS,
    CLUBS,
    COMBOS,
    ENDINGS,
    TITLES,
    REGRETS,
    BREAKS,
    STRATEGIES,
  };
  for (const [name, table] of Object.entries(tables)) {
    const seen = new Set<string>();
    for (const [key, value] of Object.entries(table)) {
      if (key !== value.id) error(`${name}.${key}`, `key does not match id ${value.id}`);
      if (seen.has(value.id)) error(`${name}.${key}`, "duplicate id");
      seen.add(value.id);
      for (const [field, text] of Object.entries(value)) {
        if (typeof text === "string") prose(`${name}.${key}.${field}`, text);
        else if (Array.isArray(text))
          text.forEach((line, index) => {
            if (typeof line === "string") prose(`${name}.${key}.${field}[${index}]`, line);
          });
      }
    }
  }
  const seenItems = new Set<string>();
  for (const item of itemDefs) {
    const at = `ITEMS.${item.id}`;
    if (seenItems.has(item.id)) error(at, "duplicate item id");
    seenItems.add(item.id);
    prose(`${at}.name`, item.name);
    if (!STICKER_IDS.includes(item.sticker)) error(at, `unknown sticker ${item.sticker}`);
    if (!Number.isFinite(item.price) || item.price <= 0)
      error(at, "price must be finite and positive");
    if (item.mods.length === 0) error(at, "requires non-empty mods");
    for (const mod of item.mods) {
      if (mod.k === "tagBonus") effects(`${at}.mods`, mod.effects);
      if (mod.k === "breakMul") ref(`${at}.mods`, mod.id, BREAKS, "break");
    }
  }
  for (const [id, text] of Object.entries(ITEM_RULE_TEXT)) prose(`ITEM_RULE_TEXT.${id}`, text);
  for (const card of Object.values(CARDS)) effects(`CARDS.${card.id}.effects`, card.effects);
  for (const combo of Object.values(COMBOS)) effects(`COMBOS.${combo.id}.effects`, combo.effects);
  for (const value of Object.values(BREAKS)) {
    condition(`BREAKS.${value.id}.when`, value.when);
    effects(`BREAKS.${value.id}.effects`, value.effects);
  }
  for (const talent of Object.values(TALENTS))
    for (const mod of talent.mods) {
      if (mod.k === "tagBonus") effects(`TALENTS.${talent.id}.mods`, mod.effects);
      if (mod.k === "breakMul") ref(`TALENTS.${talent.id}.mods`, mod.id, BREAKS, "break");
    }
  for (const value of [...Object.values(MAJORS), ...Object.values(CLUBS)])
    for (const id of value.cards) ref(`${value.id}.cards`, id, CARDS, "card");
  for (const npc of Object.values(NPCS)) ref(`NPCS.${npc.id}.card`, npc.card, CARDS, "card");
  for (const ending of Object.values(ENDINGS)) {
    if (length(ending.subtitle) > limits.endingSubtitleMax)
      error(`ENDINGS.${ending.id}`, "subtitle too long");
    if (length(ending.text) > limits.endingMax)
      error(`ENDINGS.${ending.id}`, "ending text too long");
  }
  const topicIds = new Set<string>();
  for (const topic of NIGHT_TOPICS) {
    if (topicIds.has(topic.id) || eventIds.has(topic.id))
      error(topic.id, "duplicate night-topic id");
    topicIds.add(topic.id);
    prose(`${topic.id}.opener`, topic.opener);
    topic.options.forEach((option, index) => {
      for (const field of ["label", "reply", "line"] as const)
        prose(`${topic.id}.options[${index}].${field}`, option[field]);
      if (length(option.label) > limits.labelMax) error(topic.id, "night-topic label too long");
      if (length(option.reply) > limits.outcomeMax) error(topic.id, "night-topic reply too long");
    });
  }
  for (const [key, text] of Object.entries(FIRST_RESULT_TEXT))
    lines(`ms_first_result.${key}`, text, limits.bodyMax, limits.paragraphMax);
  for (const [key, value] of Object.entries(MIDWAY_COPY))
    lines(`ms_midway.${key}`, value.text, limits.bodyMax, limits.paragraphMax);
  for (const [key, value] of Object.entries(SPRINT_COPY))
    lines(`ms_sprint.${key}`, value.text, limits.bodyMax, limits.paragraphMax);
  for (const key of Object.keys(TRACKS) as (keyof typeof TRACKS)[])
    for (const tier of ["S", "A", "B", "F"] as const)
      lines(
        `ms_result.${key}.${tier}`,
        getTrackMilestone("ms_result", key, tier).text,
        limits.bodyMax,
        limits.paragraphMax,
      );
  for (const flag of new Set(REQUIRED_CONTENT_FLAGS))
    if (!producedFlags.has(flag)) error("flags", `no producer for ${flag}`);
  if (refusedEvents < limits.saidNoMin)
    error("said_no", `requires ${limits.saidNoMin} distinct events, found ${refusedEvents}`);
  return errors;
}
