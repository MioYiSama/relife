import type { StickerId, TrackId } from "@/game/types";

export const TRACKS: Record<TrackId, { name: string; sticker: StickerId }> = {
  baoyan: { name: "保研", sticker: "graduation-cap" },
  kaoyan: { name: "考研", sticker: "books" },
  job: { name: "就业", sticker: "briefcase" },
  gongwu: { name: "考公", sticker: "classical-building" },
  abroad: { name: "留学", sticker: "airplane" },
  startup: { name: "创业", sticker: "rocket" },
  none: { name: "再看看", sticker: "compass" },
};
