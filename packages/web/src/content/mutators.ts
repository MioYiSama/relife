import { BALANCE } from "../game/balance";
import { xmur3 } from "../game/rng";
import type { Mod, StickerId } from "../game/types";

export type MutatorId =
  | "rollcall"
  | "subsidy"
  | "fitness"
  | "social"
  | "rest"
  | "library"
  | "weekend";

export interface MutatorDef {
  id: MutatorId;
  name: string;
  sticker: StickerId;
  mods: Mod[];
}

// The order is part of the daily seed contract; never reorder for presentation.
export const MUTATOR_IDS: readonly MutatorId[] = [
  "rollcall",
  "subsidy",
  "fitness",
  "social",
  "rest",
  "library",
  "weekend",
];

const tuning = BALANCE.mutators;
export const MUTATORS: Record<MutatorId, MutatorDef> = {
  rollcall: {
    id: "rollcall",
    name: "点名周",
    sticker: "megaphone",
    mods: [
      { k: "slotBonus", slot: "zao8", add: tuning.slotShift },
      { k: "slotBonus", slot: "night", add: -tuning.slotShift },
    ],
  },
  subsidy: {
    id: "subsidy",
    name: "补贴到账",
    sticker: "money-bag",
    mods: [
      { k: "cardGainMul", attr: "money", mul: tuning.workMul, tag: "work" },
      { k: "tagBonus", tag: "work", effects: [{ stress: tuning.tagStress }] },
    ],
  },
  fitness: {
    id: "fitness",
    name: "体测月",
    sticker: "flexed-biceps",
    mods: [
      {
        k: "tagBonus",
        tag: "sport",
        effects: [{ attr: "tipo", add: tuning.tagAttr }, { stress: tuning.tagStress }],
      },
    ],
  },
  social: {
    id: "social",
    name: "联谊周",
    sticker: "handshake",
    mods: [
      {
        k: "tagBonus",
        tag: "social",
        effects: [{ attr: "renyuan", add: tuning.tagAttr }, { stress: tuning.tagStress }],
      },
    ],
  },
  rest: {
    id: "rest",
    name: "休整周",
    sticker: "bed",
    mods: [
      {
        k: "tagBonus",
        tag: "rest",
        effects: [{ attr: "linggan", add: tuning.tagAttr }, { stress: tuning.tagStress }],
      },
    ],
  },
  library: {
    id: "library",
    name: "开馆周",
    sticker: "books",
    mods: [
      {
        k: "tagBonus",
        tag: "study",
        effects: [{ attr: "xueshi", add: tuning.tagAttr }, { stress: tuning.tagStress }],
      },
    ],
  },
  weekend: {
    id: "weekend",
    name: "周末采风",
    sticker: "compass",
    mods: [
      { k: "slotBonus", slot: "weekend", add: tuning.slotShift },
      { k: "slotBonus", slot: "pm", add: -tuning.slotShift },
    ],
  },
};

export const MUTATOR_RULE_TEXT: Record<MutatorId, string> = {
  rollcall: `早八的首项属性增益多 ${tuning.slotShift}，夜间少 ${tuning.slotShift}；清醒上课的学识也按此增减。`,
  subsidy: `打工牌收入多 ${Math.round((tuning.workMul - 1) * 100)}%，每张多 ${tuning.tagStress} 压力。`,
  fitness: `运动牌多 ${tuning.tagAttr} 体魄，也多 ${tuning.tagStress} 压力。`,
  social: `社交牌多 ${tuning.tagAttr} 人缘，也多 ${tuning.tagStress} 压力。`,
  rest: `休息牌多 ${tuning.tagAttr} 灵感，少缓解 ${tuning.tagStress} 压力。`,
  library: `学习牌多 ${tuning.tagAttr} 学识，也多 ${tuning.tagStress} 压力。`,
  weekend: `周末的首项属性增益多 ${tuning.slotShift}，下午少 ${tuning.slotShift}；清醒上课的学识也按此增减。`,
};

export function mutatorFor(seed: string): MutatorId {
  return MUTATOR_IDS[xmur3(seed)() % MUTATOR_IDS.length]!;
}
