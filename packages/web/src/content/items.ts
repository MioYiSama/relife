import { BALANCE } from "@/game/balance";
import type { ItemDef, ItemId } from "@/game/types";

const { prices, effects } = BALANCE.items;

export const ITEMS: Record<ItemId, ItemDef> = {
  focus_headphones: {
    id: "focus_headphones",
    name: "降噪耳机",
    sticker: "headphone",
    price: prices.standard,
    mods: [
      { k: "tagBonus", tag: "study", effects: [{ attr: "xueshi", add: effects.focusKnowledge }] },
    ],
  },
  desk_lamp: {
    id: "desk_lamp",
    name: "台灯",
    sticker: "light-bulb",
    price: prices.cheap,
    mods: [{ k: "slotBonus", slot: "eve", add: effects.eveningGain }],
  },
  used_textbooks: {
    id: "used_textbooks",
    name: "二手教材",
    sticker: "books",
    price: prices.premium,
    mods: [{ k: "cardGainMul", attr: "xueshi", tag: "study", mul: effects.studyMultiplier }],
  },
  exam_notes: {
    id: "exam_notes",
    name: "复习笔记",
    sticker: "notebook",
    price: prices.standard,
    mods: [{ k: "finalsAdd", add: effects.finalsAdd }],
  },
  project_keyboard: {
    id: "project_keyboard",
    name: "项目键盘",
    sticker: "keyboard",
    price: prices.premium,
    mods: [{ k: "tagBonus", tag: "track", effects: [{ track: effects.trackGain }] }],
  },
  planner: {
    id: "planner",
    name: "周计划本",
    sticker: "calendar",
    price: prices.standard,
    mods: [{ k: "redrawAdd", add: effects.redrawAdd }],
  },
  ergonomic_chair: {
    id: "ergonomic_chair",
    name: "靠背椅",
    sticker: "chair",
    price: prices.premium,
    mods: [{ k: "stressMul", mul: effects.stressMultiplier }],
  },
  thermos: {
    id: "thermos",
    name: "保温杯",
    sticker: "teacup-without-handle",
    price: prices.cheap,
    mods: [{ k: "tagBonus", tag: "rest", effects: [{ stress: effects.restStress }] }],
  },
  bed_curtain: {
    id: "bed_curtain",
    name: "床帘",
    sticker: "bed",
    price: prices.standard,
    mods: [{ k: "nightFree" }],
  },
  gamepad: {
    id: "gamepad",
    name: "游戏手柄",
    sticker: "joystick",
    price: prices.cheap,
    mods: [{ k: "tagBonus", tag: "game", effects: [{ stress: effects.gameStress }] }],
  },
};

export const ITEM_RULE_TEXT: Record<ItemId, string> = {
  focus_headphones: `学习牌学识 +${effects.focusKnowledge}。`,
  desk_lamp: `晚间牌的主要正向属性 +${effects.eveningGain}，晚间到课收益也 +${effects.eveningGain}。`,
  used_textbooks: `学习牌的学识收益 ×${effects.studyMultiplier}。`,
  exam_notes: `期末成绩 +${effects.finalsAdd}。`,
  project_keyboard: `方向牌的进度 +${effects.trackGain}。`,
  planner: `每回合换牌次数 +${effects.redrawAdd}。`,
  ergonomic_chair: `新增压力 ×${effects.stressMultiplier}，向上取整；不减少已有压力。`,
  thermos: `休息牌额外减压 ${-effects.restStress}。`,
  bed_curtain: "夜间牌不再增加时段附加的压力，牌本身的压力照常结算。",
  gamepad: `游戏牌额外减压 ${-effects.gameStress}。`,
};
