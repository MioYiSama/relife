import { BALANCE } from "./balance";
import { shuffle } from "./rng";
import type { LastRun, RegretId, RunState } from "./types";

export const REGRET_ORDER: readonly RegretId[] = [
  "no_fail",
  "love",
  "farewell",
  "sea",
  "scholarship",
  "instrument",
  "marathon",
  "say_no",
  "call_home",
  "sunrise",
  "club_stay",
  "sleep",
  "save",
  "stage",
  "thanks",
  "own_choice",
];
const limits = BALANCE.outcomes.regrets;
const count = (state: Pick<RunState, "counters">, key: string) => state.counters[key] ?? 0;

/** Read-only: historical achievements remain true after a breakup or direction change. */
export function regretDone(state: RunState, id: RegretId): boolean {
  const f = state.flags;
  switch (id) {
    case "no_fail":
      return count(state, "failed") === 0;
    case "love":
      return !!(f.dating_ever || f.dating);
    case "farewell":
      return !!f.farewell_dinner;
    case "sea":
      return !!f.saw_sea;
    case "scholarship":
      return !!(f.scholarship_ever || f.scholarship);
    case "instrument":
      return (
        state.npcs.yiwei.beat >= limits.instrumentBeat ||
        (state.clubs.some((club) => club.id === "band") &&
          state.attrs.linggan >= limits.instrumentAttr)
      );
    case "marathon":
      return !!f.marathon;
    case "say_no":
      return !!f.said_no;
    case "call_home":
      return count(state, "callHome") >= limits.callHome;
    case "sunrise":
      return !!f.sunrise;
    case "club_stay":
      return state.clubs.some((club) => club.beat >= limits.clubBeat);
    case "sleep":
      return count(state, "allnighters") <= limits.sleepMax;
    case "save":
      return !!f.saved_10000;
    case "stage":
      return !!f.on_stage;
    case "thanks":
      return !!f.thanked;
    case "own_choice":
      return !!f.own_choice && !f.track_switched && !f.baoyan_lost;
  }
}

/** C8 priority is not simply !done: calls, sleep and changing direction have distinct cutoffs. */
export function derivedRegrets(previous: LastRun | null): RegretId[] {
  if (!previous) return [];
  const f = previous.flags;
  const c = (key: string) => previous.counters[key] ?? 0;
  const missing = (id: RegretId, ...flags: string[]) =>
    !f[`regret_${id}`] && !flags.some((flag) => f[flag]);
  return REGRET_ORDER.filter((id) => {
    switch (id) {
      case "no_fail":
        return c("failed") > 0;
      case "love":
        return missing(id, "dating_ever", "dating");
      case "farewell":
        return missing(id, "farewell_dinner");
      case "sea":
        return missing(id, "saw_sea");
      case "scholarship":
        return missing(id, "scholarship_ever", "scholarship");
      case "instrument":
        return missing(id);
      case "marathon":
        return missing(id, "marathon");
      case "say_no":
        return missing(id, "said_no");
      case "call_home":
        return c("callHome") < limits.priorCallHome;
      case "sunrise":
        return missing(id, "sunrise");
      case "club_stay":
        return missing(id);
      case "sleep":
        return c("allnighters") >= limits.priorAllnighters;
      case "save":
        return missing(id, "saved_10000");
      case "stage":
        return missing(id, "on_stage");
      case "thanks":
        return missing(id, "thanked");
      case "own_choice":
        return previous.track === "none" || !!f.track_switched;
    }
  });
}

/** Mutates only the engine-owned clone, consuming no stream except intake. */
export function pickRegrets(state: RunState): void {
  const preferred = shuffle(state, "intake", derivedRegrets(state.meta.lastRun));
  const selected = preferred.slice(0, BALANCE.outcomes.regretCount);
  if (selected.length < BALANCE.outcomes.regretCount) {
    const remaining = REGRET_ORDER.filter((id) => !selected.includes(id));
    selected.push(
      ...shuffle(state, "intake", remaining).slice(
        0,
        BALANCE.outcomes.regretCount - selected.length,
      ),
    );
  }
  state.regrets = selected;
}
