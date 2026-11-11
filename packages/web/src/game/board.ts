import { CARDS } from "../content/cards";
import { COMBOS } from "../content/combos";
import { DESK_BUILTIN } from "../content/desk";
import { NPCS } from "../content/npcs";
import { BALANCE, SLOTS, clamp } from "./balance";
import { combos } from "./combos";
import { drawHand } from "./deck";
import { applyEffects, count, queue } from "./effects";
import { mods, mulMod, hasMod, sumMod } from "./mods";
import { random, weighted, pick } from "./rng";
import type {
  Board,
  CardDef,
  CardId,
  CardTag,
  ComboId,
  Delta,
  Effect,
  RunState,
  SlotId,
  StickerId,
} from "./types";
const PROMISE_STICKERS: Record<CardTag, StickerId> = {
  study: "books",
  rest: "bed",
  sport: "running-shoe",
  eat: "cooked-rice",
  phone: "mobile-phone",
  game: "video-game",
  fun: "shopping-bags",
  work: "page-facing-up",
  social: "shopping-bags",
  club: "guitar",
  track: "memo",
  date: "love-letter",
};
export function emptyBoard(): Board {
  return { zao8: {}, am: {}, pm: {}, eve: {}, night: {}, weekend: {} };
}
export function rollcallProbability(s: RunState, skips = s.sem_.skips): number {
  return (
    clamp(BALANCE.board.rollBase + BALANCE.board.rollPerSkip * skips, 0, BALANCE.board.rollCap) *
      mulMod(s, "rollcallMul") -
    BALANCE.board.rollLuck * s.luck
  );
}
export function refreshForesight(s: RunState): void {
  if (!hasMod(s, "foresight")) return;
  let skipped = s.sem_.skips;
  for (const slot of SLOTS) {
    const c = s.board[slot].class;
    if (!c) continue;
    c.rollcall = (s.counters["roll_" + slot] ?? 0) < rollcallProbability(s, skipped);
    if (c.skipped) skipped++;
  }
}
export function prepareBoard(s: RunState): void {
  s.board = emptyBoard();
  s.placedFrom = {};
  s.resolve = [];
  s.deskNote = null;
  s.event = null;
  s.nightTalk = null;
  for (const k of Object.keys(s.flags)) if (k.startsWith("played_")) delete s.flags[k];
  if (s.sem === 0 && s.turn === 0) {
    for (const slot of ["zao8", "am", "pm"] as SlotId[]) s.board[slot].block = "junxun";
    s.hand = ["rest", "eat", "game"];
    for (const card of s.hand) {
      const index = s.deck.indexOf(card!);
      if (index >= 0) s.deck.splice(index, 1);
    }
    s.redrawsLeft = 0;
    return;
  }
  if (s.sem === 7) s.board.pm.block = "biyeshe";
  else {
    const slots = SLOTS.slice(0, 4);
    const n = Math.min(
      slots.length,
      BALANCE.board.classes[Math.floor(s.sem / 2)]! + (s.counters.retakePending ? 1 : 0),
    );
    for (let i = 0; i < n; i++) {
      const slot = weighted(s, "class", slots, (k) => BALANCE.board.weights[SLOTS.indexOf(k)]!);
      slots.splice(slots.indexOf(slot), 1);
      s.board[slot].class = { skipped: false };
      if (i >= BALANCE.board.classes[Math.floor(s.sem / 2)]!) s.board[slot].class!.retake = true;
    }
  }
  // Roll-call draws are reserved now, whether or not the player has foresight.
  for (const slot of SLOTS)
    if (s.board[slot].class) {
      const roll = random(s, "roll");
      s.flags["roll_" + slot] = false;
      s.counters["roll_" + slot] = roll;
      if (hasMod(s, "foresight")) s.board[slot].class!.rollcall = roll < rollcallProbability(s);
    }
  let remaining = s.pendingBlocks;
  for (const slot of SLOTS) {
    if (remaining <= 0) break;
    if (!s.board[slot].class && !s.board[slot].block) {
      s.board[slot].block = "tangping";
      remaining--;
    }
  }
  s.pendingBlocks = remaining;
  drawHand(s);
}
export function cardCost(c: CardDef): number {
  return (
    (c.cost ?? 0) + c.effects.reduce((n, e) => n + ("money" in e ? Math.max(0, -e.money) : 0), 0)
  );
}
export function placeTargets(s: RunState, hand: number): SlotId[] {
  const id = s.hand[hand];
  if (s.phase !== "plan" || !id) return [];
  const c = CARDS[id];
  const reserved = SLOTS.reduce(
    (n, k) => n + (s.board[k].card ? cardCost(CARDS[s.board[k].card!]) : 0),
    0,
  );
  if (cardCost(c) > 0 && s.money - reserved < cardCost(c)) return [];
  return SLOTS.filter((k) => {
    const b = s.board[k];
    return !b.block && !b.card && (!b.class || b.class.skipped) && (!c.only || c.only.includes(k));
  }).sort((a, b) => Number(!!c.fit?.includes(b)) - Number(!!c.fit?.includes(a)));
}
export function canCommit(s: RunState): boolean {
  return s.phase === "plan";
}
function cardEffects(s: RunState, c: CardDef, slot: SlotId | undefined, coffee: number): Effect[] {
  const fit = slot !== undefined && !!c.fit?.includes(slot);
  const transform = (effects: Effect[], bonus = coffee): Effect[] =>
    effects.map((e) => {
      if ("chance" in e)
        return {
          ...e,
          then: transform(e.then, bonus),
          ...(e.else ? { else: transform(e.else, bonus) } : {}),
        };
      if ("when" in e)
        return {
          ...e,
          then: transform(e.then, bonus),
          ...(e.else ? { else: transform(e.else, bonus) } : {}),
        };
      if ("attr" in e && e.add > 0) {
        let n = e.add * (e.attr === "xueshi" ? BALANCE.board.studyGainMul : 1);
        for (const m of mods(s)) {
          if (m.k === "cardGainMul" && m.attr === e.attr && (!m.tag || c.tags.includes(m.tag)))
            n *= m.mul;
          if (
            m.k === "earlyStudyMul" &&
            s.turn < 2 &&
            c.tags.includes("study") &&
            e.attr === "xueshi"
          )
            n *= m.mul;
        }
        if (e.attr === "xueshi" && c.tags.includes("study")) {
          n += bonus;
          if (s.flags.dating) n *= mulMod(s, "datingStudyMul");
        }
        if (fit) n = Math.ceil(n * BALANCE.board.fit);
        if (s.stress >= BALANCE.board.stressThreshold)
          n = Math.max(1, Math.floor(n * BALANCE.board.stressedMul));
        return { ...e, add: Math.ceil(n) };
      }
      if ("money" in e && e.money > 0) {
        let n = e.money;
        for (const m of mods(s))
          if (m.k === "cardGainMul" && m.attr === "money" && (!m.tag || c.tags.includes(m.tag)))
            n *= m.mul;
        return { money: Math.ceil(n * (fit ? BALANCE.board.fit : 1)) };
      }
      return e;
    });
  const transformed = transform(c.effects);
  if (
    coffee > 0 &&
    c.tags.includes("study") &&
    !c.effects.some((e) => "attr" in e && e.attr === "xueshi")
  )
    transformed.push(...transform([{ attr: "xueshi", add: coffee }], 0));
  return transformed;
}
function effectiveCardEffects(
  s: RunState,
  c: CardDef,
  slot: SlotId | undefined,
  coffee: number,
): Effect[] {
  const effects: Effect[] = [];
  if (c.cost) effects.push({ money: -c.cost });
  effects.push(...cardEffects(s, c, slot, coffee));
  const primary = effects.find((e) => "attr" in e && e.add > 0);
  for (const m of mods(s)) {
    if (m.k === "tagBonus" && c.tags.includes(m.tag)) effects.push(...m.effects);
    if (m.k === "slotBonus" && m.slot === slot && primary && "attr" in primary)
      effects.push({ attr: primary.attr, add: m.add });
  }
  if (slot === "night" && !hasMod(s, "nightFree") && c.special !== "noNightStress")
    effects.push({ stress: BALANCE.board.nightStress });
  return effects;
}
/** UI preview uses the primary chance branch and never advances the actual run. */
export function cardPreview(s: RunState, id: CardId, slot?: SlotId): Delta[] {
  const clone = structuredClone(s);
  const coffee =
    slot === undefined
      ? 0
      : SLOTS.slice(0, SLOTS.indexOf(slot)).filter(
          (k) => s.board[k].card && CARDS[s.board[k].card!].special === "coffee",
        ).length;
  const primary = (effects: Effect[]): Effect[] =>
    effects.flatMap((e) =>
      "chance" in e
        ? primary(e.then)
        : "when" in e
          ? [{ ...e, then: primary(e.then), ...(e.else ? { else: primary(e.else) } : {}) }]
          : [e],
    );
  return applyEffects(clone, primary(effectiveCardEffects(clone, CARDS[id], slot, coffee)));
}
/** Board-condition delta for a legal placement; no effects, persistent changes or RNG. */
export function comboPreview(state: RunState, hand: number, slot: SlotId): ComboId[] {
  if (!placeTargets(state, hand).includes(slot)) return [];
  const active = combos(state);
  const next = {
    ...state,
    board: {
      ...state.board,
      [slot]: { ...state.board[slot], card: state.hand[hand]! },
    },
  };
  return combos(next).filter((id) => !active.includes(id));
}

export function commitWeek(s: RunState): void {
  let coffee = 0;
  const played: CardId[] = [];
  const night = !!s.board.night.card;
  let full = true;
  for (const slot of SLOTS) {
    const b = s.board[slot];
    if (b.block) {
      const effects: Effect[] =
        b.block === "junxun"
          ? [
              { attr: "tipo", add: BALANCE.board.militaryTipo },
              { stress: BALANCE.board.militaryStress },
            ]
          : [];
      s.resolve.push({
        slot,
        kind: "block",
        label: b.block === "junxun" ? "军训" : b.block === "biyeshe" ? "毕设" : "躺平",
        sticker: "books",
        deltas: applyEffects(s, effects),
      });
      continue;
    }
    if (b.class) {
      s.sem_.classes++;
      if (b.class.skipped) {
        const caught = (s.counters["roll_" + slot] ?? random(s, "roll")) < rollcallProbability(s);
        s.sem_.skips++;
        count(s, "skips");
        const effects: Effect[] = [];
        if (caught) {
          s.sem_.caught++;
          count(s, "caught");
          effects.push({ stress: BALANCE.board.caughtStress });
        }
        if (slot === "zao8") effects.push({ stress: BALANCE.board.skipEarlyRelief });
        s.resolve.push({
          slot,
          kind: "skip",
          label: caught ? "点到你了" : "翘课",
          sticker: "megaphone",
          caught,
          deltas: applyEffects(s, effects),
        });
      } else {
        count(s, "attended");
        s.sem_.attended++;
        if (slot === "zao8") count(s, "zao8Attended");
        const asleep = slot === "zao8" && night;
        let gain = asleep ? 0 : BALANCE.board.classGain;
        if (!asleep)
          for (const m of mods(s)) {
            if (m.k === "slotBonus" && m.slot === slot) gain += m.add;
            if (m.k === "classBonusChance" && random(s, "misc") < m.chance) gain++;
          }
        s.resolve.push({
          slot,
          kind: "class",
          label: asleep ? "睡着也算出勤" : "上课",
          sticker: "books",
          asleep,
          deltas: applyEffects(s, gain ? [{ attr: "xueshi", add: gain }] : []),
        });
      }
    }
    if (b.card) {
      const c = CARDS[b.card];
      played.push(b.card);
      const effects = effectiveCardEffects(s, c, slot, coffee);
      if (c.special === "coffee") coffee++;
      if (slot === "night") {
        count(s, "allnighters");
        count(s, "goal_night_cards");
      }
      if (c.thesis) s.sem_.thesisCards++;
      for (const tag of c.tags) {
        count(s, "tag_" + tag);
        s.flags["played_" + tag] = true;
      }
      count(s, "card_" + c.id);
      const spentBefore = s.counters.spent ?? 0;
      const deltas = applyEffects(s, effects);
      count(s, "goal_card_spent", Math.max(0, (s.counters.spent ?? 0) - spentBefore));
      s.resolve.push({
        slot,
        kind: "card",
        label: c.name,
        sticker: c.sticker,
        fit: !!c.fit?.includes(slot),
        deltas,
      });
    } else if (!b.class || b.class.skipped) {
      full = false;
      count(s, "idle");
      const idle = mods(s).find((m) => m.k === "idleRelief");
      const relief =
        slot === "night"
          ? idle?.k === "idleRelief"
            ? -Math.abs(idle.night)
            : BALANCE.board.nightRelief
          : idle?.k === "idleRelief"
            ? -Math.abs(idle.idle)
            : BALANCE.board.idleRelief;
      s.resolve.push({
        slot,
        kind: "idle",
        label: "留一点空白",
        sticker: "zzz",
        deltas: applyEffects(s, [{ stress: relief }]),
      });
    }
  }
  for (const id of combos(s)) {
    count(s, "combo_" + id);
    s.resolve.push({
      kind: "combo",
      combo: id,
      label: COMBOS[id].name,
      sticker: COMBOS[id].sticker,
      deltas: applyEffects(
        s,
        COMBOS[id].effects.map((e) =>
          "attr" in e && e.attr === "xueshi" && e.add > 0
            ? { ...e, add: Math.ceil(e.add * BALANCE.board.studyGainMul) }
            : e,
        ),
      ),
    });
  }
  const allowance =
    BALANCE.economy.allowance[s.family] +
    sumMod(s, "allowanceAdd") +
    mods(s).reduce((n, m) => (m.k === "forceFamily" ? n + m.allowanceAdd : n), 0);
  const expense = BALANCE.economy.cost + sumMod(s, "costAdd");
  s.resolve.push({
    kind: "allowance",
    label: "生活费与开销",
    sticker: "money-bag",
    deltas: applyEffects(s, [{ money: allowance }, { money: -expense }]),
  });
  if (s.money < 0) {
    applyEffects(s, [{ stress: BALANCE.board.brokeStress }]);
    queue(s, s.seen.includes("crisis_broke_1") ? "crisis_broke_2" : "crisis_broke_1", 0);
  }
  if (s.stress >= BALANCE.bounds.stress) {
    count(s, "breakdowns");
    s.pendingBlocks += BALANCE.board.breakdownBlocks;
    s.stress = BALANCE.board.breakdownReset;
    queue(s, "crisis_breakdown", 0);
  }
  if (s.sem_.caught >= BALANCE.board.counselorCaught && !s.flags["counselor_" + s.sem]) {
    s.flags["counselor_" + s.sem] = true;
    queue(s, "crisis_counselor", 0);
  }
  if (s.attrs.tipo <= BALANCE.board.sickTipo) queue(s, "crisis_sick", 0);
  if (s.roommates.some((id) => s.npcs[id].affinity <= BALANCE.board.dormAffinity))
    queue(s, "crisis_dorm", 0);
  if (s.flags.dating && s.crush && s.npcs[s.crush].affinity < BALANCE.board.breakupAffinity)
    queue(s, "crisis_breakup", 0);
  if (
    (played.some((id) => CARDS[id].tags.includes("study")) || s.sem_.attended > 0) &&
    random(s, "misc") < BALANCE.board.deskChance
  )
    s.deskNote = pick(s, "misc", s.desk.length >= 12 ? s.desk : [...s.desk, ...DESK_BUILTIN]);
  s.history.push({ sem: s.sem, turn: s.turn, stress: s.stress, full, cards: played });
  s.discard.push(...s.hand.filter((x) => x !== null), ...played);
  s.hand = s.hand.map(() => null);
  if (s.promise) {
    const { tag, npc } = s.promise;
    const kept = !!s.flags["played_" + tag];
    const deltas = applyEffects(s, [
      { npc, add: kept ? BALANCE.promise.keep : -BALANCE.promise.miss },
    ]);
    count(s, kept ? "promises_kept" : "promises_broken");
    count(
      s,
      "promise_affinity_net",
      deltas.reduce((sum, delta) => sum + ("npc" in delta ? delta.value : 0), 0),
    );
    s.resolve.push({
      kind: "promise",
      label: `${NPCS[npc].name}：${kept ? "赴约了" : "没等到你"}`,
      sticker: PROMISE_STICKERS[tag],
      deltas,
    });
    s.promise = null;
    s.flags.promise_active = false;
  }
  s.phase = "resolve";
}
