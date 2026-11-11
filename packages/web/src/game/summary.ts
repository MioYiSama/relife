import { BIO_LIMITS, BRIEF_LIMITS, type BioInput, type Brief } from "@relife/server/shared";

import { CLUBS } from "@/content/clubs";
import { ENDINGS } from "@/content/endings";
import { CALLBACK_MARKS } from "@/content/events/callback";
import { MAJORS } from "@/content/majors";
import { NPCS } from "@/content/npcs";
import { REGRETS } from "@/content/regrets";
import { TALENTS } from "@/content/talents";
import { TITLES } from "@/content/titles";

import { BALANCE, gpa } from "./balance";
import { evaluateEnding } from "./endings";
import { REGRET_ORDER, regretDone } from "./regrets";
import type { CardId, CardTag, Dossier, LastRun, NpcId, RunState, WrappedData } from "./types";

const TAG_ORDER: readonly CardTag[] = [
  "study",
  "rest",
  "sport",
  "eat",
  "phone",
  "game",
  "fun",
  "work",
  "social",
  "club",
  "track",
  "date",
];
const TRACK_NAMES = {
  baoyan: "保研",
  kaoyan: "考研",
  job: "就业",
  gongwu: "考公",
  abroad: "留学",
  startup: "创业",
  none: "再看看",
} as const;

export function fill(text: string, state: RunState): string {
  const values: Record<string, string> = {
    name: state.name,
    major: MAJORS[state.majorId].name,
    r1: NPCS[state.roommates[0]].name,
    r2: NPCS[state.roommates[1]].name,
    r3: NPCS[state.roommates[2]].name,
    crush: state.crush ? NPCS[state.crush].name : "心动的人",
  };
  return text.replace(/\{(name|major|r1|r2|r3|crush)\}/g, (_, key: string) => values[key]!);
}

export function semLabel(sem: number): string {
  const year = ["大一", "大二", "大三", "大四"][Math.floor(sem / 2)];
  return `${year} · ${sem % 2 === 0 ? "上学期" : "下学期"}`;
}

export function turnLabel(sem: number, turn: number): string {
  return (sem % 2 === 0 ? ["9月", "11月", "12月", "1月"] : ["3月", "5月", "6月", "7月"])[turn]!;
}

/** All six wrapped screens are derived without consuming randomness or changing the run. */
export function wrappedData(state: RunState): WrappedData {
  const topTags = TAG_ORDER.map((tag) => ({ tag, count: state.counters[`tag_${tag}`] ?? 0 }))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, BALANCE.outcomes.summary.topTags);
  let topNpc: WrappedData["topNpc"] = null;
  for (const npc of Object.keys(state.npcs) as NpcId[]) {
    const person = state.npcs[npc];
    if (person.met && (!topNpc || person.affinity > topNpc.affinity))
      topNpc = { npc, affinity: person.affinity };
  }
  let closest: WrappedData["closest"] = null;
  if (state.closestCheck) closest = { kind: "check", ...state.closestCheck };
  else {
    for (let sem = 0; sem < state.scoresBySem.length; sem++) {
      const score = state.scoresBySem[sem]!;
      if (closest === null || score < closest.score) closest = { kind: "finals", score, sem };
    }
  }
  return {
    attended: state.counters.attended ?? 0,
    skips: state.counters.skips ?? 0,
    caught: state.counters.caught ?? 0,
    topTags,
    topNpc,
    closest,
    allnighters: state.counters.allnighters ?? 0,
    nightLine: state.nightLines.at(-1) ?? null,
    regrets: state.regrets.map((id) => ({ id, done: regretDone(state, id) })),
  };
}

/** Select one authored fact without reserving it or advancing any random stream. */
export function callbackMark(state: RunState): RunState["marks"][number] | undefined {
  let oldest: RunState["marks"][number] | undefined;
  for (const mark of state.marks) {
    const entry = CALLBACK_MARKS.find((entry) => entry.id === mark.id);
    if (
      !entry ||
      state.sem - mark.sem < BALANCE.callbacks.aiDelay ||
      state.seen.includes(entry.callbackId) ||
      Object.values(state.ai).some(
        (slot) => slot.scene && !slot.usedScene && slot.callbackMarkId === mark.id,
      )
    )
      continue;
    if (!oldest || mark.sem < oldest.sem) oldest = { ...mark, line: entry.line };
  }
  return oldest;
}

export function brief(state: RunState, callback?: Brief["callback"]): Brief {
  const limits = BALANCE.outcomes.summary;
  const result: Brief = {
    ...(callback ? { callback } : {}),
    name: state.name.slice(0, BRIEF_LIMITS.name),
    major: MAJORS[state.majorId].name.slice(0, BRIEF_LIMITS.major),
    sem: state.sem,
    talents: state.talents
      .slice(0, BRIEF_LIMITS.talents)
      .map((id) => TALENTS[id].name.slice(0, BRIEF_LIMITS.talent)),
    attrs: { ...state.attrs },
    stress: state.stress,
    money: state.money,
    gpa: gpa(state),
    track: state.track ? TRACK_NAMES[state.track].slice(0, BRIEF_LIMITS.track) : null,
    clubs: state.clubs
      .slice(0, BRIEF_LIMITS.clubs)
      .map((club) => CLUBS[club.id].name.slice(0, BRIEF_LIMITS.club)),
    npcs: (Object.keys(state.npcs) as NpcId[])
      .filter((id) => state.npcs[id].met)
      .slice(0, BRIEF_LIMITS.npcs)
      .map((id) => ({
        id,
        name: NPCS[id].name.slice(0, BRIEF_LIMITS.npcName),
        affinity: state.npcs[id].affinity,
      })),
    recent: state.log
      .slice(-Math.min(limits.recent, BRIEF_LIMITS.recentCount))
      .map((entry) =>
        fill(entry.text, state).slice(0, Math.min(limits.recentChars, BRIEF_LIMITS.recent)),
      ),
    regrets: state.regrets
      .slice(0, BRIEF_LIMITS.regrets)
      .map((id) => REGRETS[id].text.slice(0, BRIEF_LIMITS.regret)),
  };
  // The fixed fields fit within the wire limit; discard the oldest optional context first.
  while (result.recent.length > 0 && JSON.stringify(result).length > BRIEF_LIMITS.chars)
    result.recent.shift();
  return result;
}

export function bioInput(
  state: RunState,
  dossier: Dossier = state.dossier ?? evaluateEnding(state),
): BioInput {
  const ending = ENDINGS[dossier.endingId];
  return {
    ...brief(state),
    ending: {
      name: ending.name.slice(0, BIO_LIMITS.endingName),
      subtitle: ending.subtitle.slice(0, BIO_LIMITS.endingSubtitle),
    },
    titles: dossier.titles
      .slice(0, BIO_LIMITS.titles)
      .map((id) => TITLES[id].name.slice(0, BIO_LIMITS.title)),
    npcLines: dossier.npcLines
      .slice(0, BIO_LIMITS.npcLines)
      .map(({ npc, tier }) => fill(NPCS[npc].endLines[tier], state).slice(0, BIO_LIMITS.npcLine)),
    log: state.log
      .slice(-Math.min(BALANCE.outcomes.summary.log, BIO_LIMITS.log))
      .map((entry) => fill(entry.text, state).slice(0, BIO_LIMITS.logLine)),
  };
}

/** Offline biography: the same facts as the AI input, with no invented achievements. */
export function templateBiography(
  state: RunState,
  dossier: Dossier = state.dossier ?? evaluateEnding(state),
): string {
  const pieces = [fill(ENDINGS[dossier.endingId].text, state)];
  for (const title of dossier.titles) pieces.push(fill(TITLES[title].line, state));
  let closest: Dossier["npcLines"][number] | undefined;
  for (const person of dossier.npcLines) {
    if (!closest || state.npcs[person.npc].affinity > state.npcs[closest.npc].affinity)
      closest = person;
  }
  if (closest) pieces.push(fill(NPCS[closest.npc].endLines[closest.tier], state));
  for (const regret of dossier.regrets)
    pieces.push(
      `${REGRETS[regret.id].text}——${regret.done ? "这次，你做到了。" : "这件事，留给下一次。"}`,
    );
  const later = "十年后，你还记得在鹿鸣大学度过的这个夏天。";
  const text = pieces.join("\n\n");
  return `${text.slice(0, BALANCE.outcomes.summary.biographyChars - later.length - 2)}\n\n${later}`;
}

/** Persist regret evidence missing from LastRun's intentionally compact arc-free shape. */
export function lastRun(
  state: RunState,
  dossier: Dossier = state.dossier ?? evaluateEnding(state),
): LastRun {
  let topCardId: CardId = "lib";
  let topCount = 0;
  for (const [key, count] of Object.entries(state.counters)) {
    if (key.startsWith("card_") && count > topCount) {
      topCardId = key.slice("card_".length) as CardId;
      topCount = count;
    }
  }
  const flags = { ...state.flags };
  for (const id of REGRET_ORDER) flags[`regret_${id}`] = regretDone(state, id);
  return {
    name: state.name,
    majorId: state.majorId,
    endingId: dossier.endingId,
    topCardId,
    track: state.track ?? "none",
    attrs: { ...state.attrs },
    flags,
    counters: { ...state.counters },
  };
}
