import { BALANCE, SLOTS } from "./balance";
import { sumMod } from "./mods";
import { shuffle } from "./rng";
import type { RunState } from "./types";
export function draw(s: RunState, n: number): void {
  s.hand = [];
  for (let i = 0; i < n; i++) {
    if (!s.deck.length) {
      s.deck = shuffle(s, "deck", s.discard);
      s.discard = [];
    }
    s.hand.push(s.deck.pop() ?? null);
  }
}
export function drawHand(s: RunState): void {
  draw(s, BALANCE.start.hand + sumMod(s, "handAdd"));
  s.redrawsLeft = BALANCE.start.redraws + sumMod(s, "redrawAdd");
}
export function redraw(s: RunState): boolean {
  if (s.phase !== "plan" || s.redrawsLeft <= 0) return false;
  s.discard.push(...s.hand.filter((x) => x !== null));
  for (const slot of SLOTS) {
    const card = s.board[slot].card;
    if (card) s.discard.push(card);
    delete s.board[slot].card;
  }
  s.placedFrom = {};
  draw(s, BALANCE.start.hand + sumMod(s, "handAdd"));
  s.redrawsLeft--;
  return true;
}
