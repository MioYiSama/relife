import { BREAKS } from "@/content/breaks";
import { CARDS } from "@/content/cards";
import { CLUBS } from "@/content/clubs";
import { COMBOS } from "@/content/combos";
import { deskText } from "@/content/desk";
import { ENDINGS } from "@/content/endings";
import { MAJORS } from "@/content/majors";
import { NPCS } from "@/content/npcs";
import {
  EVENT_IDS,
  GOAL_IDS,
  ITEM_IDS,
  MUTATOR_IDS,
  NIGHT_TOPIC_IDS,
} from "@/content/reference-ids";
import { REGRETS } from "@/content/regrets";
import { SCENES } from "@/content/scenes";
import { STRATEGIES } from "@/content/strategies";
import { TALENTS } from "@/content/talents";
import { TITLES } from "@/content/titles";
import { TRACKS } from "@/content/tracks";

import { ATTRS, BALANCE, SLOTS } from "./balance";
import type { DeskMessage, MetaSnapshot, RunState } from "./types";

type SavedRecord = Record<string, unknown>;
const record = (value: unknown): value is SavedRecord =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const own = (registry: object, id: unknown): boolean =>
  typeof id === "string" && Object.hasOwn(registry, id);
const member = (values: readonly string[], id: unknown): boolean =>
  typeof id === "string" && values.includes(id);
const array = (value: unknown, valid: (item: unknown) => boolean): boolean =>
  Array.isArray(value) && value.every(valid);
const optional = (value: unknown, valid: (item: unknown) => boolean): boolean =>
  value === undefined || valid(value);
const nullable = (value: unknown, valid: (item: unknown) => boolean): boolean =>
  value === null || valid(value);
const tier = (value: unknown): boolean => member(["S", "A", "B", "F"], value);
const track = (value: unknown): boolean => own(TRACKS, value);
const npc = (value: unknown): boolean => own(NPCS, value);
const attr = (value: unknown): boolean => member(ATTRS, value);
const card = (value: unknown): boolean => own(CARDS, value);
const cardTags = new Set<string>(Object.values(CARDS).flatMap((card) => card.tags));
const attrs = (value: unknown): boolean =>
  record(value) && Object.keys(value).every(attr) && ATTRS.every((id) => Object.hasOwn(value, id));
const counters = (value: unknown): boolean =>
  record(value) &&
  Object.keys(value).every((key) =>
    key.startsWith("card_")
      ? card(key.slice(5))
      : key.startsWith("combo_")
        ? own(COMBOS, key.slice(6))
        : true,
  );
const legacyPick = (value: unknown): boolean => {
  if (!record(value)) return false;
  if (value.kind === "talent") return own(TALENTS, value.id);
  if (value.kind === "attr") return attr(value.attr);
  return (
    value.kind === "money" &&
    typeof value.amount === "number" &&
    Number.isFinite(value.amount) &&
    value.amount >= 0 &&
    value.amount <= BALANCE.outcomes.legacyMoneyCap
  );
};
const lastRun = (value: unknown): boolean =>
  record(value) &&
  own(MAJORS, value.majorId) &&
  own(ENDINGS, value.endingId) &&
  card(value.topCardId) &&
  track(value.track) &&
  attrs(value.attrs) &&
  counters(value.counters);
const deskMessage = (value: unknown): boolean =>
  record(value) &&
  own(MAJORS, value.majorId) &&
  own(ENDINGS, value.endingId) &&
  Array.isArray(value.words) &&
  deskText(value as unknown as DeskMessage) !== null;
const delta = (value: unknown): boolean =>
  record(value) &&
  (Object.hasOwn(value, "npc")
    ? npc(value.npc)
    : attr(value.key) || member(["stress", "money", "luck", "track"], value.key));
const oneOrMany = (value: unknown, valid: (id: unknown) => boolean): boolean =>
  Array.isArray(value) ? value.every(valid) : valid(value);

function condition(value: unknown): boolean {
  if (!record(value)) return false;
  return (
    optional(value.all, (items) => array(items, condition)) &&
    optional(value.any, (items) => array(items, condition)) &&
    optional(value.not, condition) &&
    optional(value.attr, attr) &&
    optional(value.major, (id) => oneOrMany(id, (item) => own(MAJORS, item))) &&
    optional(value.club, (id) => own(CLUBS, id)) &&
    optional(value.track, (id) => oneOrMany(id, track)) &&
    optional(value.talent, (id) => own(TALENTS, id)) &&
    optional(value.family, (id) => oneOrMany(id, (item) => own(BALANCE.economy.allowance, item))) &&
    optional(value.npc, (id) => id === "crush" || npc(id)) &&
    optional(value.beat, (id) => id === "crush" || npc(id)) &&
    optional(value.clubBeat, (id) => own(CLUBS, id)) &&
    optional(value.counter, (key) => typeof key === "string" && counters({ [key]: 0 }))
  );
}

function effect(value: unknown): boolean {
  if (!record(value)) return false;
  return (
    optional(value.attr, attr) &&
    optional(value.promise, (tag) => typeof tag === "string" && cardTags.has(tag)) &&
    (Object.hasOwn(value, "promise")
      ? value.npc === "roommate_random" || npc(value.npc)
      : optional(
          value.npc,
          (id) => member(["crush", "roommate_random", "roommates"], id) || npc(id),
        )) &&
    optional(value.meet, npc) &&
    optional(value.addCard, card) &&
    optional(value.removeCard, card) &&
    optional(value.joinClub, (id) => own(CLUBS, id)) &&
    optional(value.setTrack, track) &&
    optional(value.setMajor, (id) => own(MAJORS, id)) &&
    optional(value.beat, (id) => npc(id) || own(CLUBS, id)) &&
    optional(value.queue, (id) => own(EVENT_IDS, id)) &&
    optional(value.when, condition) &&
    optional(value.then, (items) => array(items, effect)) &&
    optional(value.else, (items) => array(items, effect)) &&
    optional(value.counter, (key) => typeof key === "string" && counters({ [key]: 0 }))
  );
}

const outcome = (value: unknown): boolean => record(value) && array(value.effects, effect);
function eventDef(value: unknown): boolean {
  return (
    record(value) &&
    own(BALANCE.events.pool, value.pool) &&
    optional(value.speaker, npc) &&
    optional(value.scene, (id) => own(SCENES, id)) &&
    optional(value.arc, (id) =>
      value.pool === "arc" ? npc(id) : value.pool === "club" && own(CLUBS, id),
    ) &&
    optional(value.when, condition) &&
    array(
      value.choices,
      (choice) =>
        record(choice) &&
        optional(choice.when, condition) &&
        optional(choice.check, (check) => record(check) && attr(check.attr)) &&
        outcome(choice.ok) &&
        optional(choice.fail, outcome),
    )
  );
}

const dossier = (value: unknown): boolean =>
  record(value) &&
  own(ENDINGS, value.endingId) &&
  own(MAJORS, value.majorId) &&
  member(["n", "r", "sr", "ssr"], value.rarity) &&
  nullable(value.tier, tier) &&
  nullable(value.track, track) &&
  array(value.titles, (id) => own(TITLES, id)) &&
  array(value.combos, (id) => own(COMBOS, id)) &&
  array(value.regrets, (item) => record(item) && own(REGRETS, item.id)) &&
  array(
    value.npcLines,
    (item) => record(item) && npc(item.npc) && [0, 1, 2, 3].includes(item.tier as number),
  );

/** Saved references only: valid saves are never repaired or advanced. */
export function validRun(state: RunState): boolean {
  const value: unknown = state;
  if (!record(value)) return false;
  return (
    own(MAJORS, value.majorId) &&
    optional(value.mutator, (id) => nullable(id, (id) => own(MUTATOR_IDS, id))) &&
    array(value.majorOptions, (id) => own(MAJORS, id)) &&
    own(MAJORS, value.adjustMajor) &&
    array(value.talents, (id) => own(TALENTS, id)) &&
    optional(value.items, (items) => array(items, (id) => own(ITEM_IDS, id))) &&
    array(value.talentOptions, (id) => own(TALENTS, id)) &&
    own(BALANCE.economy.allowance, value.family) &&
    nullable(value.track, track) &&
    nullable(value.trackTier, tier) &&
    attrs(value.attrs) &&
    counters(value.counters) &&
    array(value.roommates, (id) => npc(id) && NPCS[id as keyof typeof NPCS].roommate) &&
    record(value.npcs) &&
    Object.keys(value.npcs).every(npc) &&
    Object.keys(NPCS).every(
      (id) => record(value.npcs) && Object.hasOwn(value.npcs, id) && record(value.npcs[id]),
    ) &&
    optional(value.promise, (promise) =>
      nullable(
        promise,
        (promise) =>
          record(promise) &&
          typeof promise.tag === "string" &&
          cardTags.has(promise.tag) &&
          npc(promise.npc),
      ),
    ) &&
    optional(value.goal, (goal) =>
      nullable(
        goal,
        (goal) =>
          record(goal) &&
          own(GOAL_IDS, goal.id) &&
          record(goal.base) &&
          array(
            goal.base.roommates,
            (roommate) =>
              record(roommate) &&
              npc(roommate.id) &&
              NPCS[roommate.id as keyof typeof NPCS].roommate,
          ) &&
          record(goal.base.combos) &&
          Object.keys(goal.base.combos).every((id) => own(COMBOS, id)),
      ),
    ) &&
    nullable(value.crush, (id) => member(["xinghe", "xiazhi"], id)) &&
    array(value.clubs, (item) => record(item) && own(CLUBS, item.id)) &&
    array(value.deck, card) &&
    array(value.discard, card) &&
    array(value.hand, (id) => nullable(id, card)) &&
    record(value.board) &&
    Object.keys(value.board).every((slot) => member(SLOTS, slot)) &&
    SLOTS.every((slot) => {
      if (!record(value.board) || !Object.hasOwn(value.board, slot)) return false;
      const entry = value.board[slot];
      return (
        record(entry) &&
        optional(entry.card, card) &&
        optional(entry.block, (id) => member(["junxun", "tangping", "biyeshe"], id))
      );
    }) &&
    record(value.placedFrom) &&
    Object.keys(value.placedFrom).every((slot) => member(SLOTS, slot)) &&
    array(
      value.resolve,
      (step) =>
        record(step) &&
        optional(step.slot, (slot) => member(SLOTS, slot)) &&
        optional(step.combo, (id) => own(COMBOS, id)) &&
        array(step.deltas, delta),
    ) &&
    array(value.history, (item) => record(item) && array(item.cards, card)) &&
    array(value.regrets, (id) => own(REGRETS, id)) &&
    array(value.forcedQueue, (item) => record(item) && own(EVENT_IDS, item.id)) &&
    record(value.meta) &&
    nullable(value.meta.lastRun, lastRun) &&
    array(value.meta.legacy, legacyPick) &&
    nullable(value.dossier, dossier) &&
    array(value.desk, deskMessage) &&
    nullable(value.deskNote, deskMessage) &&
    nullable(
      value.nightTalk,
      (talk) => record(talk) && npc(talk.npc) && own(NIGHT_TOPIC_IDS, talk.topic),
    ) &&
    nullable(
      value.finals,
      (finals) =>
        record(finals) &&
        array(finals.options, (id) => own(STRATEGIES, id)) &&
        optional(finals.askNpc, npc) &&
        optional(
          finals.result,
          (result) =>
            record(result) &&
            own(STRATEGIES, result.strategy) &&
            optional(result.goal, (goal) =>
              nullable(
                goal,
                (goal) => record(goal) && own(GOAL_IDS, goal.id) && typeof goal.kept === "boolean",
              ),
            ),
        ),
    ) &&
    nullable(
      value.breakState,
      (state) =>
        record(state) &&
        array(state.options, (id) => own(BREAKS, id)) &&
        optional(state.shopItems, (items) => array(items, (id) => own(ITEM_IDS, id))) &&
        optional(
          state.result,
          (result) => record(result) && own(BREAKS, result.id) && array(result.deltas, delta),
        ),
    ) &&
    nullable(
      value.event,
      (event) =>
        record(event) &&
        eventDef(event.def) &&
        optional(event.rerollBase, (base) => validRun(base as RunState)) &&
        optional(event.result, (result) => record(result) && array(result.deltas, delta)),
    ) &&
    record(value.ai) &&
    Object.values(value.ai).every(
      (entry) => record(entry) && optional(entry.scene, eventDef) && optional(entry.ping, eventDef),
    )
  );
}

/** Structural game-layer contract; store settings and other fields pass through. */
interface SavedMeta extends MetaSnapshot {
  endings: object;
  titles: string[];
  combos: string[];
  dailyDone: Record<string, string>;
  deskSeen: DeskMessage[];
  legacySlots: number;
}

export function sanitizeMeta<T extends SavedMeta>(meta: T): T {
  return {
    ...meta,
    lastRun: meta.lastRun !== null && lastRun(meta.lastRun) ? meta.lastRun : null,
    legacy: meta.legacy.filter(legacyPick).slice(0, meta.legacySlots),
    endings: Object.fromEntries(Object.entries(meta.endings).filter(([id]) => own(ENDINGS, id))),
    titles: meta.titles.filter((id) => own(TITLES, id)),
    combos: meta.combos.filter((id) => own(COMBOS, id)),
    dailyDone: Object.fromEntries(
      Object.entries(meta.dailyDone).filter(([, id]) => own(ENDINGS, id)),
    ),
    deskSeen: meta.deskSeen.filter(deskMessage),
  };
}
