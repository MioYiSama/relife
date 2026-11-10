import type { RegretDef, RegretId } from "@/game/types";

export const REGRETS: Record<RegretId, RegretDef> = {
  no_fail: { id: "no_fail", text: "这次别再挂科", sticker: "memo" },
  love: { id: "love", text: "认真喜欢一个人", sticker: "growing-heart" },
  farewell: { id: "farewell", text: "和室友吃一顿散伙饭", sticker: "steaming-bowl" },
  sea: { id: "sea", text: "去看一次海", sticker: "water-wave" },
  scholarship: { id: "scholarship", text: "拿一次奖学金", sticker: "trophy" },
  instrument: { id: "instrument", text: "学会一样乐器", sticker: "musical-notes" },
  marathon: { id: "marathon", text: "跑完一次校园马拉松", sticker: "running-shoe" },
  say_no: { id: "say_no", text: "学会拒绝一次", sticker: "shield" },
  call_home: { id: "call_home", text: "多给家里打几个电话", sticker: "mobile-phone" },
  sunrise: { id: "sunrise", text: "看一次日出", sticker: "sunrise" },
  club_stay: { id: "club_stay", text: "把一个社团待到最后", sticker: "handshake" },
  sleep: { id: "sleep", text: "好好睡觉", sticker: "bed" },
  save: { id: "save", text: "攒下第一笔钱", sticker: "money-bag" },
  stage: { id: "stage", text: "上一次台", sticker: "confetti-ball" },
  thanks: { id: "thanks", text: "跟老师说声谢谢", sticker: "speech-balloon" },
  own_choice: { id: "own_choice", text: "自己选一次方向", sticker: "compass" },
};
