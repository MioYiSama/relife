import { CLUBS } from "../content/clubs";
import { MAJORS } from "../content/majors";
import { NPCS } from "../content/npcs";
import { BALANCE, clamp } from "./balance";
import { matches } from "./cond";
import { mulMod, sumMod } from "./mods";
import { pick, random } from "./rng";
import { setTrack } from "./track";
import type { Delta, Effect, NpcId, RunState } from "./types";
export function count(s: RunState, key: string, add = 1): void {
  s.counters[key] = (s.counters[key] ?? 0) + add;
}
export function queue(s: RunState, id: string, delay = 1): void {
  if (s.forcedQueue.some((x) => x.id === id)) return;
  const n = s.sem * 3 + s.turn + delay;
  s.forcedQueue.push({ id, due: { sem: Math.floor(n / 3), turn: n % 3 } });
}
export function applyEffects(s: RunState, effects: Effect[]): Delta[] {
  const deltas: Delta[] = [];
  const add = (key: "stress" | "money" | "luck" | "track", n: number) => {
    const field = key === "track" ? "trackProgress" : key;
    const before = s[field];
    const bounds =
      key === "stress"
        ? [0, BALANCE.bounds.stress]
        : key === "money"
          ? [BALANCE.bounds.minMoney, Infinity]
          : key === "luck"
            ? [-BALANCE.bounds.luck, BALANCE.bounds.luck]
            : [0, BALANCE.bounds.progress];
    s[field] = clamp(before + n, bounds[0]!, bounds[1]!);
    if (s[field] !== before) deltas.push({ key, value: s[field] - before });
  };
  for (const e of effects) {
    if ("when" in e) {
      deltas.push(...applyEffects(s, matches(s, e.when) ? e.then : (e.else ?? [])));
    } else if ("chance" in e) {
      deltas.push(
        ...applyEffects(
          s,
          random(s, "misc") < clamp(e.chance + s.luck * BALANCE.checks.chanceLuck, 0, 1)
            ? e.then
            : (e.else ?? []),
        ),
      );
    } else if ("attr" in e) {
      const before = s.attrs[e.attr];
      s.attrs[e.attr] = clamp(before + e.add, 0, BALANCE.bounds.attr);
      if (before !== s.attrs[e.attr]) deltas.push({ key: e.attr, value: s.attrs[e.attr] - before });
    } else if ("stress" in e) {
      add("stress", e.stress > 0 ? Math.ceil(e.stress * mulMod(s, "stressMul")) : e.stress);
      s.counters.maxStress = Math.max(s.counters.maxStress ?? BALANCE.start.stress, s.stress);
      if (s.stress >= BALANCE.board.stressThreshold) s.flags.stress_70 = true;
    } else if ("money" in e) {
      add("money", e.money);
      if (e.money < 0) count(s, "spent", -e.money);
    } else if ("luck" in e) add("luck", e.luck);
    else if ("track" in e) add("track", e.track);
    else if ("promise" in e) {
      if (s.promise) continue;
      const npc = e.npc === "roommate_random" ? pick(s, "misc", s.roommates) : e.npc;
      s.promise = { tag: e.promise, npc };
      s.flags.promise_active = true;
    } else if ("npc" in e) {
      const ids: NpcId[] =
        e.npc === "crush"
          ? s.crush
            ? [s.crush]
            : []
          : e.npc === "roommates"
            ? [...s.roommates]
            : e.npc === "roommate_random"
              ? [pick(s, "misc", s.roommates)]
              : [e.npc];
      for (const id of ids) {
        const npc = s.npcs[id];
        const before = npc.affinity;
        let n = e.add;
        if (n > 0) {
          n += sumMod(s, "affinityAdd");
          if (id === s.crush) n = Math.ceil(n * mulMod(s, "crushMul"));
        }
        npc.affinity = clamp(before + n, 0, BALANCE.bounds.affinity);
        if (npc.affinity !== before) deltas.push({ npc: id, value: npc.affinity - before });
        if (
          npc.met &&
          npc.affinity >= BALANCE.events.unlockAffinity &&
          !s.flags["npc_card_" + id]
        ) {
          s.flags["npc_card_" + id] = true;
          s.deck.push(NPCS[id].card);
        }
      }
    } else if ("meet" in e) {
      s.npcs[e.meet].met = true;
      s.npcs[e.meet].affinity = Math.max(s.npcs[e.meet].affinity, BALANCE.start.affinity);
    } else if ("flag" in e) {
      s.flags[e.flag] = e.value ?? true;
      if (e.flag === "dating" && e.value !== false) s.flags.dating_ever = true;
      if (e.flag === "scholarship" && e.value !== false) s.flags.scholarship_ever = true;
    } else if ("counter" in e) count(s, e.counter, e.add);
    else if ("addCard" in e) s.deck.push(e.addCard);
    else if ("removeCard" in e) {
      s.deck = s.deck.filter((x) => x !== e.removeCard);
      s.discard = s.discard.filter((x) => x !== e.removeCard);
      s.hand = s.hand.map((x) => (x === e.removeCard ? null : x));
    } else if ("joinClub" in e) {
      if (!s.clubs.some((c) => c.id === e.joinClub)) {
        s.clubs.push({ id: e.joinClub, beat: 0 });
        s.deck.push(...CLUBS[e.joinClub].cards);
      }
    } else if ("setTrack" in e) {
      setTrack(s, e.setTrack);
      if (s.sem === BALANCE.track.chooseSem && e.setTrack !== "none") s.flags.own_choice = true;
    } else if ("setMajor" in e) {
      for (const id of MAJORS[s.majorId].cards) applyEffects(s, [{ removeCard: id }]);
      s.majorId = e.setMajor;
      s.deck.push(...MAJORS[e.setMajor].cards);
      s.flags.transferred = true;
    } else if ("queue" in e) queue(s, e.queue, e.delay);
    else if ("blockSlots" in e) s.pendingBlocks += e.blockSlots;
    else if ("finals" in e) s.sem_.finalsBonus += e.finals;
    else if ("beat" in e) {
      if (e.beat in s.npcs) s.npcs[e.beat as NpcId].beat++;
      else {
        const c = s.clubs.find((c) => c.id === e.beat);
        if (c) c.beat++;
      }
    }
  }
  return deltas;
}
