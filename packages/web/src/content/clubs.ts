import type { ClubDef, ClubId } from "@/game/types";

export const CLUBS: Record<ClubId, ClubDef> = {
  band: {
    id: "band",
    name: "乐队",
    sticker: "guitar",
    cards: ["band_a", "band_b"],
    pitch: "不会乐器也能来，先帮忙把音箱抬上楼。",
  },
  esports: {
    id: "esports",
    name: "电竞社",
    sticker: "video-game",
    cards: ["esports_a", "esports_b"],
    pitch: "训练赛准时开，挂科补习班也准时开。",
  },
  debate: {
    id: "debate",
    name: "辩论队",
    sticker: "microphone",
    cards: ["debate_a", "debate_b"],
    pitch: "先别急着反驳，来听完这句话。",
  },
  union: {
    id: "union",
    name: "学生会",
    sticker: "clipboard",
    cards: ["union_a", "union_b"],
    pitch: "办活动、搬桌子，偶尔也能坐下来。",
  },
  literary: {
    id: "literary",
    name: "文学社",
    sticker: "open-book",
    cards: ["literary_a", "literary_b"],
    pitch: "写不出来的时候，我们一起出门走走。",
  },
  volunteer: {
    id: "volunteer",
    name: "志愿者协会",
    sticker: "heart-hands",
    cards: ["volunteer_a", "volunteer_b"],
    pitch: "周末一起去，带双方便走路的鞋。",
  },
  startup: {
    id: "startup",
    name: "创业协会",
    sticker: "light-bulb",
    cards: ["startup_a", "startup_b"],
    pitch: "先说说你的点子，再算算房租。",
  },
  basketball: {
    id: "basketball",
    name: "篮球队",
    sticker: "basketball",
    cards: ["basketball_a", "basketball_b"],
    pitch: "球传给你了，别光站在招新摊前。",
  },
  media: {
    id: "media",
    name: "新媒体社",
    sticker: "movie-camera",
    cards: ["media_a", "media_b"],
    pitch: "第一条视频的十二个赞，咱们一起凑。",
  },
  astro: {
    id: "astro",
    name: "天文社",
    sticker: "telescope",
    cards: ["astro_a", "astro_b"],
    pitch: "今晚看土星，记得多带一件外套。",
  },
};
