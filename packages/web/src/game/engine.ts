import { BASE_DECK } from "../content/cards";
import nightTopics from "../content/events/nighttalk";
import { MAJORS } from "../content/majors";
import { mutatorFor } from "../content/mutators";
import { NAMES } from "../content/names";
import { NPCS, ROOMMATE_IDS } from "../content/npcs";
import { TALENTS } from "../content/talents";
import { BALANCE, ATTRS, clamp, gpa } from "./balance";
import {
  prepareBoard,
  emptyBoard,
  placeTargets,
  commitWeek,
  canCommit,
  refreshForesight,
} from "./board";
import { buyItem, prepareBreak, takeBreak } from "./breaks";
import { redraw } from "./deck";
import { applyEffects } from "./effects";
import { evaluateEnding } from "./endings";
import {
  milestone,
  pickEvent,
  pickPing,
  resolveChoice,
  choiceViews,
  takeDueForcedEvent,
  availableCallback,
} from "./events";
import { prepareFinals, takeFinals } from "./finals";
import { goalBase, goalOffer } from "./goals";
import { applyLegacy } from "./legacy";
import { mods, hasMod } from "./mods";
import { pickRegrets } from "./regrets";
import { createRng, int, pick, shuffle, weighted } from "./rng";
import { checkTrack } from "./track";
import type {
  Action,
  FamilyId,
  MajorId,
  MetaSnapshot,
  NpcId,
  RoommateId,
  RunState,
  TalentId,
} from "./types";
export { evaluateEnding, choiceViews, placeTargets, canCommit };
export { cardPreview, comboPreview } from "./board";
export { fill, semLabel, turnLabel, wrappedData } from "./summary";
export const NEUTRAL_META: MetaSnapshot = {
  runs: 0,
  lastRun: null,
  legacy: [],
  regretsResolved: 0,
};

export function newRun(
  seed: string,
  meta: MetaSnapshot,
  opts: { daily: boolean; runId?: string; aiEnabled?: boolean },
): RunState {
  const s: RunState = {
    v: 1,
    runId: opts.runId ?? seed,
    seed,
    daily: opts.daily,
    mutator: opts.daily ? mutatorFor(seed) : null,
    meta: structuredClone(opts.daily ? NEUTRAL_META : meta),
    phase: "letter",
    sem: 0,
    turn: 0,
    name: "",
    majorOptions: [],
    adjustMajor: "cs",
    adjusted: false,
    talentOptions: [],
    roommates: [] as unknown as [RoommateId, RoommateId, RoommateId],
    majorId: "cs",
    family: "normal",
    talents: [],
    items: [],
    attrs: { xueshi: 20, renyuan: 20, tipo: 20, linggan: 20, yueli: 20 },
    stress: BALANCE.start.stress,
    money: 0,
    luck: 0,
    track: null,
    trackProgress: 0,
    trackTier: null,
    gpaBySem: [],
    flags: { promise_active: false },
    counters: { goal_night_cards: 0, goal_card_spent: 0, goals_kept: 0, goals_missed: 0 },
    sem_: { classes: 0, attended: 0, skips: 0, caught: 0, thesisCards: 0, finalsBonus: 0 },
    npcs: Object.fromEntries(
      (Object.keys(NPCS) as NpcId[]).map((id) => [
        id,
        { met: false, affinity: 0, beat: 0, lastArcSem: -1 },
      ]),
    ) as RunState["npcs"],
    crush: null,
    clubs: [],
    deck: [],
    discard: [],
    hand: [],
    redrawsLeft: 0,
    board: emptyBoard(),
    placedFrom: {},
    resolve: [],
    deskNote: null,
    nightTalk: null,
    promise: null,
    goal: null,
    event: null,
    finals: null,
    breakState: null,
    pendingBlocks: 0,
    forcedQueue: [],
    seen: [],
    marks: [],
    ai: {},
    aiEnabled: opts.aiEnabled ?? true,
    desk: [],
    regrets: [],
    log: [],
    rng: createRng(seed),
    history: [],
    closestCheck: null,
    nightLines: [],
    scoresBySem: [],
    dossier: null,
  };
  s.name = pick(s, "intake", NAMES);
  const majors = shuffle(s, "intake", Object.keys(MAJORS) as MajorId[]);
  s.majorOptions = majors.slice(0, 3);
  s.adjustMajor = majors[3]!;
  s.family = weighted(
    s,
    "intake",
    ["poor", "normal", "comfy", "rich"] as FamilyId[],
    (id) => BALANCE.start.familyWeights[["poor", "normal", "comfy", "rich"].indexOf(id)]!,
  );
  s.money = BALANCE.start.money[["poor", "normal", "comfy", "rich"].indexOf(s.family)]!;
  for (const attr of ATTRS)
    s.attrs[attr] =
      BALANCE.start.attr + int(s, "intake", -BALANCE.start.spread, BALANCE.start.spread);
  s.roommates = shuffle(s, "intake", ROOMMATE_IDS).slice(0, 3) as RunState["roommates"];
  for (const id of s.roommates)
    s.npcs[id] = { met: true, affinity: BALANCE.start.affinity, beat: 0, lastArcSem: -1 };
  const available = (Object.keys(TALENTS) as TalentId[]).filter(
    (id) => id !== "deja_vu" || s.meta.runs >= 1,
  );
  while (s.talentOptions.length < BALANCE.start.options) {
    const remaining = available.filter((id) => !s.talentOptions.includes(id));
    const id = weighted(
      s,
      "intake",
      remaining,
      (id) =>
        BALANCE.start.talentWeights[TALENTS[id].rarity] /
        remaining.filter((other) => TALENTS[other].rarity === TALENTS[id].rarity).length,
    );
    s.talentOptions.push(id);
  }
  s.forcedQueue.push({ id: "crisis_home", due: { sem: 3, turn: 1 } });
  applyLegacy(s);
  pickRegrets(s);
  return s;
}
function semesterIntro(s: RunState): void {
  s.phase = "semIntro";
  s.event = null;
  s.finals = null;
  s.breakState = null;
  s.sem_ = { classes: 0, attended: 0, skips: 0, caught: 0, thesisCards: 0, finalsBonus: 0 };
  if (s.flags.scholarship_pending) {
    applyEffects(s, [{ money: BALANCE.economy.scholarship }]);
    s.flags.scholarship_pending = false;
  }
  if (s.family === "poor" && s.sem % 2 === 0 && gpa(s) >= BALANCE.economy.aidGpa)
    applyEffects(s, [{ money: BALANCE.economy.aid }]);
  for (const m of mods(s))
    if (m.k === "semLowestBoost") {
      const low = [...ATTRS].sort((a, b) => s.attrs[a] - s.attrs[b])[0]!;
      applyEffects(s, [{ attr: low, add: m.add }]);
    }
  if (s.sem === 6) checkTrack(s);
  if (s.sem === 7) s.deck.push("thesis", "thesis");
  const ms: Record<number, string> = {
    1: "ms_first_result",
    2: "ms_transfer",
    4: "ms_track",
    6: "ms_recheck",
  };
  if (ms[s.sem]) s.event = { def: milestone(s, ms[s.sem]!) };
}
function continueSemesterIntro(s: RunState): void {
  if (s.event) s.phase = "event";
  else startPlan(s);
}
function startPlan(s: RunState): void {
  prepareBoard(s);
  s.phase = "plan";
}
function afterWeek(s: RunState): void {
  if (s.turn < 2) {
    s.turn++;
    startPlan(s);
  } else {
    prepareFinals(s);
    s.phase = "finals";
  }
}
export function reduce(state: RunState, a: Action): RunState {
  if (a.t === "setAi") {
    if (state.aiEnabled === a.enabled) return state;
    return { ...state, aiEnabled: a.enabled };
  }
  if (a.t === "setName") {
    if (!["letter", "talents", "dorm"].includes(state.phase)) return state;
    const name = a.name.trim();
    if (!name || Array.from(name).length > 6 || name === state.name) return state;
    return { ...state, name };
  }
  if (a.t === "aiContent") {
    if (a.sem < 1 || a.sem > 7 || (!a.scene && !a.ping)) return state;
    const scene =
      a.scene && (a.callbackMarkId === undefined || availableCallback(state, a.callbackMarkId))
        ? a.scene
        : undefined;
    if (!scene && !a.ping) return state;
    const s = structuredClone(state);
    s.ai[a.sem] = {
      ...s.ai[a.sem],
      ...(scene ? { scene: structuredClone(scene) } : {}),
      ...(a.ping ? { ping: structuredClone(a.ping) } : {}),
    };
    if (scene) {
      if (a.callbackMarkId === undefined) delete s.ai[a.sem]!.callbackMarkId;
      else s.ai[a.sem]!.callbackMarkId = a.callbackMarkId;
    }
    return s;
  }
  if (a.t === "deskLoaded") {
    const s = structuredClone(state);
    s.desk = structuredClone(a.items.slice(0, 24));
    return s;
  }
  const s = structuredClone(state);
  switch (a.t) {
    case "pickMajor": {
      if (s.phase !== "letter" || (a.major !== "adjust" && !s.majorOptions.includes(a.major)))
        return state;
      s.adjusted = a.major === "adjust";
      s.majorId = s.adjusted ? s.adjustMajor : (a.major as MajorId);
      s.deck = shuffle(s, "deck", [...BASE_DECK, ...MAJORS[s.majorId].cards]);
      for (const attr of ATTRS) s.attrs[attr] += MAJORS[s.majorId].start[attr] ?? 0;
      s.phase = "talents";
      return s;
    }
    case "pickTalents": {
      if (
        s.phase !== "talents" ||
        a.ids.length !== (s.adjusted ? BALANCE.start.adjustedTalents : BALANCE.start.talents) ||
        new Set(a.ids).size !== a.ids.length ||
        a.ids.some((id) => !s.talentOptions.includes(id))
      )
        return state;
      s.talents = [...new Set([...a.ids, ...s.talents])];
      for (const m of mods(s)) {
        if (m.k === "startAttr") applyEffects(s, [{ attr: m.attr, add: m.add }]);
        if (m.k === "luckAdd") applyEffects(s, [{ luck: m.add }]);
        if (m.k === "forceFamily") {
          s.money +=
            BALANCE.start.money[["poor", "normal", "comfy", "rich"].indexOf(m.family)]! -
            BALANCE.start.money[["poor", "normal", "comfy", "rich"].indexOf(s.family)]!;
          s.family = m.family;
        }
        if (m.k === "inheritAttr" && s.meta.lastRun) {
          const attr = [...ATTRS].sort(
            (a, b) => s.meta.lastRun!.attrs[b] - s.meta.lastRun!.attrs[a],
          )[0]!;
          s.attrs[attr] = Math.max(BALANCE.start.attr, Math.floor(s.meta.lastRun.attrs[attr] / 2));
        }
      }
      s.phase = "dorm";
      s.event = { def: milestone(s, "ms_checkin") };
      return s;
    }
    case "place": {
      if (!placeTargets(s, a.hand).includes(a.slot)) return state;
      s.board[a.slot].card = s.hand[a.hand]!;
      s.hand[a.hand] = null;
      s.placedFrom[a.slot] = a.hand;
      return s;
    }
    case "unplace": {
      if (s.phase !== "plan" || !s.board[a.slot].card) return state;
      const index = s.placedFrom[a.slot];
      if (index === undefined) return state;
      s.hand[index] = s.board[a.slot].card!;
      delete s.board[a.slot].card;
      delete s.placedFrom[a.slot];
      return s;
    }
    case "skipClass": {
      if (
        s.phase !== "plan" ||
        !s.board[a.slot].class ||
        s.board[a.slot].class!.skipped ||
        s.board[a.slot].block
      )
        return state;
      s.board[a.slot].class!.skipped = true;
      refreshForesight(s);
      return s;
    }
    case "unskip": {
      if (s.phase !== "plan" || !s.board[a.slot].class?.skipped || s.board[a.slot].card)
        return state;
      s.board[a.slot].class!.skipped = false;
      refreshForesight(s);
      return s;
    }
    case "redraw":
      return redraw(s) ? s : state;
    case "commitWeek":
      if (!canCommit(s)) return state;
      commitWeek(s);
      return s;
    case "choose": {
      if (!["dorm", "event", "ping"].includes(s.phase) || s.event?.def.special === "clubs")
        return state;
      if (hasMod(s, "reroll") && !s.counters.rerollsUsed && s.event?.def.choices[a.index]?.check)
        s.event.rerollBase = structuredClone(state);
      return resolveChoice(s, a.index) ? s : state;
    }
    case "joinClubs": {
      if (
        s.phase !== "event" ||
        s.event?.def.id !== "ms_clubs" ||
        a.ids.length > BALANCE.events.clubMax ||
        new Set(a.ids).size !== a.ids.length ||
        a.ids.some(
          (id) =>
            !s.event!.def.choices.some((c) =>
              c.ok.effects.some((e) => "joinClub" in e && e.joinClub === id),
            ),
        )
      )
        return state;
      const effects = a.ids.map((joinClub) => ({ joinClub }));
      const deltas = applyEffects(s, [
        ...effects,
        { meet: "xiazhi" },
        ...(!a.ids.length ? [{ stress: BALANCE.events.noneClubStress }] : []),
      ]);
      s.seen.push("ms_clubs");
      if (!a.ids.length) s.flags.said_no = true;
      s.event.result = {
        ok: true,
        text: ["摊位的喇叭还在响，你把传单折好。夏栀记下你的名字，约你下次见。"],
        deltas,
      };
      s.phase = "outcome";
      return s;
    }
    case "reroll": {
      if (
        s.phase !== "outcome" ||
        !s.event?.result?.canReroll ||
        !s.event.rerollBase ||
        s.event.picked === undefined
      )
        return state;
      const base = structuredClone(s.event.rerollBase);
      base.rng = structuredClone(s.rng);
      base.counters.rerollsUsed = 1;
      for (const key of ["checksWon", "checksLost", "lowWins", "highLosses"])
        base.counters[key] = s.counters[key] ?? 0;
      return resolveChoice(base, s.event.picked) ? base : state;
    }
    case "finalsStrategy":
      return takeFinals(s, a.id) ? s : state;
    case "pickBreak":
      return takeBreak(s, a.id, a.sub) ? s : state;
    case "buyItem":
      return buyItem(s, a.id) ? s : state;
    case "nightTalkResult": {
      if (s.phase !== "nighttalk" || !s.nightTalk || s.nightTalk.npc !== a.npc) return state;
      const affinity = clamp(a.affinity, BALANCE.night.affinityMin, BALANCE.night.affinityMax),
        stress = clamp(a.stress, BALANCE.night.stressMin, BALANCE.night.stressMax);
      applyEffects(s, [{ npc: a.npc, add: affinity }, { stress }]);
      s.nightTalk.result = { affinity, stress, line: a.line.slice(0, 30) };
      s.nightLines.push(a.line.slice(0, 30));
      pickEvent(s);
      return s;
    }
    case "takeGoal":
      if (s.phase !== "semIntro" || s.goal !== null || !goalOffer(s).includes(a.id)) return state;
      s.goal = { id: a.id, base: goalBase(s) };
      continueSemesterIntro(s);
      return s;
    case "ack": {
      switch (s.phase) {
        case "semIntro":
          continueSemesterIntro(s);
          break;
        case "resolve":
          if (s.history.at(-1)?.cards.includes("nighttalk")) {
            const npc = weighted(s, "misc", s.roommates, (id) => Math.max(1, s.npcs[id].affinity));
            s.nightTalk = { npc, topic: pick(s, "misc", nightTopics).id };
            s.phase = "nighttalk";
          } else pickEvent(s);
          break;
        case "outcome": {
          const id = s.event!.def.id;
          if (s.flags.event_was_dorm) {
            s.flags.event_was_dorm = false;
            semesterIntro(s);
          } else if (["ms_first_result", "ms_transfer", "ms_track", "ms_recheck"].includes(id)) {
            startPlan(s);
          } else if (s.flags.event_was_ping) {
            s.flags.event_was_ping = false;
            afterWeek(s);
          } else {
            const forced =
              s.sem === 7 && ["ms_result", "ms_thesis", "ms_farewell"].includes(id)
                ? takeDueForcedEvent(s)
                : undefined;
            if (forced) {
              s.event = { def: forced };
              s.phase = "event";
            } else if (!pickPing(s)) afterWeek(s);
          }
          break;
        }
        case "finalsResult":
          if (s.money >= 10000) s.flags.saved_10000 = true;
          if (s.sem === 7) {
            s.phase = "wrapped";
            s.dossier = evaluateEnding(s);
          } else {
            prepareBreak(s);
            s.phase = "break";
          }
          break;
        case "breakResult":
          s.sem++;
          s.turn = 0;
          semesterIntro(s);
          break;
        case "wrapped":
          s.phase = "ending";
          break;
        default:
          return state;
      }
      return s;
    }
    default:
      return state;
  }
}
