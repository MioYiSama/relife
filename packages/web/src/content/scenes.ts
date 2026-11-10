import type { SceneId } from "@/game/types";

// Placeholder colours match each scene's flat sticker palette; callers reserve
// the final 3:2 aspect ratio and fade the image in without moving the layout.
export const SCENES = {
  dorm: {
    sticker: "bed",
    color: "#62aef0",
    src: new URL("../assets/art/scenes/dorm.webp", import.meta.url).href,
  },
  classroom: {
    sticker: "school",
    color: "#dd5b00",
    src: new URL("../assets/art/scenes/classroom.webp", import.meta.url).href,
  },
  library: {
    sticker: "books",
    color: "#1aae39",
    src: new URL("../assets/art/scenes/library.webp", import.meta.url).href,
  },
  canteen: {
    sticker: "fork-and-knife-with-plate",
    color: "#dd5b00",
    src: new URL("../assets/art/scenes/canteen.webp", import.meta.url).href,
  },
  playground: {
    sticker: "running-shoe",
    color: "#1aae39",
    src: new URL("../assets/art/scenes/playground.webp", import.meta.url).href,
  },
  clubroom: {
    sticker: "guitar",
    color: "#ff64c8",
    src: new URL("../assets/art/scenes/clubroom.webp", import.meta.url).href,
  },
  gate: {
    sticker: "school",
    color: "#2a9d99",
    src: new URL("../assets/art/scenes/gate.webp", import.meta.url).href,
  },
  rooftop: {
    sticker: "crescent-moon",
    color: "#213183",
    src: new URL("../assets/art/scenes/rooftop.webp", import.meta.url).href,
  },
  exam: {
    sticker: "memo",
    color: "#62aef0",
    src: new URL("../assets/art/scenes/exam.webp", import.meta.url).href,
  },
  fair: {
    sticker: "briefcase",
    color: "#2a9d99",
    src: new URL("../assets/art/scenes/fair.webp", import.meta.url).href,
  },
  station: {
    sticker: "locomotive",
    color: "#62aef0",
    src: new URL("../assets/art/scenes/station.webp", import.meta.url).href,
  },
  graduation: {
    sticker: "graduation-cap",
    color: "#ff64c8",
    src: new URL("../assets/art/scenes/graduation.webp", import.meta.url).href,
  },
  lab: {
    sticker: "microscope",
    color: "#2a9d99",
    src: new URL("../assets/art/scenes/lab.webp", import.meta.url).href,
  },
  phone: {
    sticker: "mobile-phone",
    color: "#ff64c8",
    src: new URL("../assets/art/scenes/phone.webp", import.meta.url).href,
  },
} as const satisfies Record<SceneId, { sticker: string; color: string; src: string }>;

export const NPC_ART = {
  ziheng: new URL("../assets/art/npc/ziheng.webp", import.meta.url).href,
  duoduo: new URL("../assets/art/npc/duoduo.webp", import.meta.url).href,
  xiaoman: new URL("../assets/art/npc/xiaoman.webp", import.meta.url).href,
  yiwei: new URL("../assets/art/npc/yiwei.webp", import.meta.url).href,
  tangguo: new URL("../assets/art/npc/tangguo.webp", import.meta.url).href,
  shenmo: new URL("../assets/art/npc/shenmo.webp", import.meta.url).href,
  xinghe: new URL("../assets/art/npc/xinghe.webp", import.meta.url).href,
  xiazhi: new URL("../assets/art/npc/xiazhi.webp", import.meta.url).href,
  laoqin: new URL("../assets/art/npc/laoqin.webp", import.meta.url).href,
  juzuo: new URL("../assets/art/npc/juzuo.webp", import.meta.url).href,
  wangyi: new URL("../assets/art/npc/wangyi.webp", import.meta.url).href,
} as const;

export const KEY_ART: string = new URL("../assets/art/key.webp", import.meta.url).href;
