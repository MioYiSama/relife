import { gpa } from "./balance";
import type { Cond, RunState } from "./types";
const range = (n: number, c: { gte?: number; lte?: number; eq?: number }) =>
  (c.gte === undefined || n >= c.gte) &&
  (c.lte === undefined || n <= c.lte) &&
  (c.eq === undefined || n === c.eq);
const includes = <T>(a: T | T[], v: T) => (Array.isArray(a) ? a.includes(v) : a === v);
export function matches(s: RunState, c?: Cond): boolean {
  if (!c) return true;
  if ("all" in c) return c.all.every((x) => matches(s, x));
  if ("any" in c) return c.any.some((x) => matches(s, x));
  if ("not" in c) return !matches(s, c.not);
  if ("attr" in c) return range(s.attrs[c.attr], c);
  if ("stat" in c) {
    const n =
      c.stat === "gpa"
        ? gpa(s)
        : c.stat === "year"
          ? Math.floor(s.sem / 2) + 1
          : c.stat === "runs"
            ? s.meta.runs
            : s[c.stat];
    return range(n, c);
  }
  if ("flag" in c) return !!s.flags[c.flag];
  if ("counter" in c) return range(s.counters[c.counter] ?? 0, c);
  if ("major" in c) return includes(c.major, s.majorId);
  if ("track" in c) return s.track !== null && includes(c.track, s.track);
  if ("family" in c) return includes(c.family, s.family);
  if ("talent" in c) return s.talents.includes(c.talent);
  if ("club" in c) return s.clubs.some((x) => x.id === c.club);
  if ("played" in c) return !!s.flags["played_" + c.played];
  if ("clubBeat" in c) {
    const club = s.clubs.find((x) => x.id === c.clubBeat);
    return !!club && range(club.beat, c);
  }
  if ("beat" in c) {
    const id = c.beat === "crush" ? s.crush : c.beat;
    return !!id && range(s.npcs[id].beat, c);
  }
  const id = c.npc === "crush" ? s.crush : c.npc;
  if (!id) return false;
  const npc = s.npcs[id];
  return (
    (c.met === undefined || npc.met === c.met) &&
    (!c.roommate || s.roommates.includes(id as never)) &&
    range(npc.affinity, c)
  );
}
