import { BALANCE, gpa, SLOTS } from "./balance";
import { int } from "./rng";
import type { CardId, RunState, Tier, TrackId } from "./types";

const T = BALANCE.track;

function replaceTrack(state: RunState, id: TrackId): void {
  const old = state.track;
  if (old && old !== "none") {
    const removed = new Set<CardId>([`${old}_1`, `${old}_2`, `${old}_3`]);
    state.deck = state.deck.filter((card) => !removed.has(card));
    state.discard = state.discard.filter((card) => !removed.has(card));
    state.hand = state.hand.map((card) => (card && removed.has(card) ? null : card));
    for (const slot of SLOTS) {
      const card = state.board[slot].card;
      if (card && removed.has(card)) {
        delete state.board[slot].card;
        delete state.placedFrom[slot];
      }
    }
  }
  state.track = id;
  state.trackTier = null;
  if (id !== "none") state.deck.push(`${id}_1`, `${id}_2`, `${id}_3`);
}

export function setTrack(state: RunState, id: TrackId): void {
  if (state.track === id || state.sem < T.chooseSem) return;
  if (state.track !== null) {
    if (state.sem !== T.switchSem || state.flags.track_switched) return;
    state.trackProgress *= T.switchMul;
    state.flags.track_switched = true;
  }
  replaceTrack(state, id);
  if (state.sem === T.switchSem) checkTrack(state);
}

export function checkTrack(state: RunState): void {
  if (state.sem !== T.switchSem || state.track !== "baoyan") return;
  if (
    gpa(state) >= T.baoyanGpa &&
    (state.counters.failed ?? 0) === 0 &&
    (state.counters.chufen ?? 0) === 0
  )
    return;
  replaceTrack(state, "kaoyan");
  state.trackProgress = T.fallbackProgress;
  state.flags.baoyan_lost = true;
}

export function rollTrackResult(state: RunState): void {
  if (state.sem !== BALANCE.finals.defenseSem || state.turn !== 0 || state.trackTier !== null)
    return;
  if (!state.track || state.track === "none") {
    state.trackTier = "F";
    return;
  }
  let key = state.attrs.xueshi;
  if (state.track === "job") key = state.attrs.yueli;
  else if (state.track === "gongwu") key = (state.attrs.xueshi + state.attrs.renyuan) / 2;
  else if (state.track === "startup")
    key = (state.attrs.yueli + state.attrs.linggan + state.attrs.renyuan) / 3;
  const total =
    T.progress * state.trackProgress +
    T.attr * key +
    T.gpa * gpa(state) * T.gpaScale +
    T.luck * state.luck +
    int(state, "finals", -T.random, T.random);
  let tier: Tier =
    total >= T.tiers[0] ? "S" : total >= T.tiers[1] ? "A" : total >= T.tiers[2] ? "B" : "F";
  if (state.track === "abroad" && state.money < T.abroadMoney && tier === "S") tier = "A";
  state.trackTier = tier;
}

export function trackTier(state: RunState): Tier {
  return state.trackTier ?? "F";
}
