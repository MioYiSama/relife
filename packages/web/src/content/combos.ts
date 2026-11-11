import { BALANCE } from "@/game/balance";
import type { ComboDef, ComboId } from "@/game/types";

const C = BALANCE.combos.ordered;

export const COMBOS: Record<ComboId, ComboDef> = {
  junxun: {
    id: "junxun",
    name: "军训三件套",
    sticker: "military-helmet",
    effects: [{ stress: -6 }],
  },
  juan: { id: "juan", name: "卷王之路", sticker: "books", effects: [{ attr: "xueshi", add: 3 }] },
  zilv: {
    id: "zilv",
    name: "自律的一天",
    sticker: "running-shoe",
    effects: [{ attr: "tipo", add: 2 }, { stress: -4 }],
  },
  sanjiantao: {
    id: "sanjiantao",
    name: "宿舍三件套",
    sticker: "bed",
    effects: [{ stress: -8 }, { npc: "roommates", add: 2 }],
  },
  bailan: {
    id: "bailan",
    name: "摆烂宣言",
    sticker: "melting-face",
    effects: [{ stress: -12 }, { attr: "xueshi", add: -1 }],
  },
  dagongren: {
    id: "dagongren",
    name: "打工人",
    sticker: "briefcase",
    effects: [{ money: 200 }, { attr: "yueli", add: 2 }],
  },
  yexing: {
    id: "yexing",
    name: "夜行动物",
    sticker: "owl",
    effects: [{ stress: -4 }, { attr: "linggan", add: 2 }],
  },
  quanqin: {
    id: "quanqin",
    name: "全勤奖",
    sticker: "check-mark-button",
    effects: [{ attr: "xueshi", add: 2 }, { luck: 1 }],
  },
  wenyi: {
    id: "wenyi",
    name: "文艺青年",
    sticker: "artist-palette",
    effects: [{ attr: "linggan", add: 3 }],
  },
  hudie: {
    id: "hudie",
    name: "社交蝴蝶",
    sticker: "butterfly",
    effects: [{ attr: "renyuan", add: 3 }],
  },
  yuehui: {
    id: "yuehui",
    name: "约会日",
    sticker: "love-letter",
    effects: [{ npc: "crush", add: 3 }, { stress: -4 }],
  },
  jianshen: {
    id: "jianshen",
    name: "健身达人",
    sticker: "flexed-biceps",
    effects: [{ attr: "tipo", add: 3 }],
  },
  chitu: {
    id: "chitu",
    name: "吃土套餐",
    sticker: "money-with-wings",
    effects: [{ stress: -3 }, { attr: "yueli", add: 2 }],
  },
  baofojiao: {
    id: "baofojiao",
    name: "临时抱佛脚",
    sticker: "alarm-clock",
    effects: [{ finals: 4 }],
  },
  ganfan2: {
    id: "ganfan2",
    name: "干饭双响",
    sticker: "cooked-rice",
    effects: [{ stress: -6 }, { attr: "tipo", add: 1 }],
  },
  dianjing: {
    id: "dianjing",
    name: "电竞之夜",
    sticker: "video-game",
    effects: [
      { attr: "renyuan", add: 2 },
      { counter: "game", add: 1 },
    ],
  },
  tiantai: {
    id: "tiantai",
    name: "天台时间",
    sticker: "crescent-moon",
    effects: [{ attr: "linggan", add: 3 }, { stress: -6 }],
  },
  xuebacp: {
    id: "xuebacp",
    name: "学霸情侣",
    sticker: "heart-with-arrow",
    effects: [
      { attr: "xueshi", add: 2 },
      { npc: "crush", add: 2 },
    ],
  },
  lianzhou: {
    id: "lianzhou",
    name: "连轴转",
    sticker: "gear",
    effects: [{ track: 5 }, { stress: 5 }],
  },
  laomo: {
    id: "laomo",
    name: "社团劳模",
    sticker: "sports-medal",
    effects: [
      { attr: "renyuan", add: 2 },
      { attr: "yueli", add: 1 },
    ],
  },
  maonu: {
    id: "maonu",
    name: "猫奴",
    sticker: "cat",
    effects: [{ npc: "juzuo", add: 3 }, { stress: -4 }],
  },
  yangsheng: {
    id: "yangsheng",
    name: "养生局",
    sticker: "herb",
    effects: [{ stress: -10 }, { attr: "tipo", add: 2 }],
  },
  tezhongbing: {
    id: "tezhongbing",
    name: "特种兵",
    sticker: "hiking-boot",
    effects: [{ attr: "yueli", add: 3 }, { stress: 4 }],
  },
  huiben: {
    id: "huiben",
    name: "学费回本",
    sticker: "graduation-cap",
    effects: [{ attr: "xueshi", add: 2 }],
  },
  fanhou: {
    id: "fanhou",
    name: "饭后自习",
    sticker: "cooked-rice",
    effects: [{ attr: "tipo", add: C.fanhou.physique }],
    text: "吃完饭，下一格接着自习或上课。",
  },
  xianku: {
    id: "xianku",
    name: "先苦后甜",
    sticker: "video-game",
    effects: [{ attr: "renyuan", add: C.xianku.social }],
    text: "连着四格自习或上课，下一格再玩。",
  },
  zaoshui: {
    id: "zaoshui",
    name: "早点睡",
    sticker: "sleeping-face",
    effects: [{ attr: "tipo", add: C.zaoshui.physique }],
    text: "下午或晚上运动，深夜留空。",
  },
};
