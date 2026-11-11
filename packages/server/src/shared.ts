// Runtime constants shared by server and web (`@relife/server/shared`).

export const ATTR_IDS = ["xueshi", "renyuan", "tipo", "linggan", "yueli"] as const;

export const SCENE_IDS = [
  "dorm",
  "classroom",
  "library",
  "canteen",
  "playground",
  "clubroom",
  "gate",
  "rooftop",
  "exam",
  "fair",
  "station",
  "graduation",
  "lab",
  "phone",
] as const;

export const NPCS = {
  ziheng: { name: "周自横", persona: "室友，卷王，五点半起床，嘴上说不卷其实最怕落后" },
  duoduo: { name: "许多多", persona: "室友，夜猫子，游戏打得好，梦想打职业，白天总在睡觉" },
  xiaoman: { name: "白小满", persona: "室友，家里有钱的社牛，出手大方，其实很怕被当成只有钱" },
  yiwei: { name: "江一苇", persona: "室友，弹吉他，搞乐队，说话慢悠悠，深夜最清醒" },
  tangguo: { name: "唐果", persona: "室友，搞钱小能手，宿舍小卖部老板，拼命攒钱有自己的理由" },
  shenmo: { name: "沈默", persona: "室友，话少的学霸，私下在写匿名树洞，文字比说话温柔" },
  xinghe: { name: "顾星河", persona: "常坐在图书馆对面的人，安静，爱看书，冬天总围着围巾" },
  xiazhi: { name: "夏栀", persona: "社团前辈，热情爽朗，什么活动都张罗，快毕业了" },
  laoqin: { name: "老秦", persona: "专业课老师，端着保温杯，说话严厉，心很软" },
  juzuo: { name: "橘座", persona: "食堂门口的胖橘猫，只会喵，用动作回应一切" },
} as const;

export type SharedNpcId = keyof typeof NPCS;

export interface Brief {
  name: string;
  major: string;
  sem: number;
  talents: string[];
  attrs: Record<(typeof ATTR_IDS)[number], number>;
  stress: number;
  money: number;
  gpa: number;
  track: string | null;
  clubs: string[];
  npcs: { id: SharedNpcId; name: string; affinity: number }[];
  recent: string[];
  regrets: string[];
  callback?: { line: string };
}

export interface BioInput extends Brief {
  ending: { name: string; subtitle: string };
  titles: string[];
  npcLines: string[];
  log: string[];
}

export const ENDING_IDS = [
  "loop_awake",
  "lottery",
  "dropout_founder",
  "dropout_fail",
  "expelled",
  "delayed",
  "paper_star",
  "canteen_partner",
  "band_debut",
  "esports_pro",
  "influencer",
  "novelist",
  "standup",
  "indie_dev",
  "cat_guardian",
  "soldier",
  "teach_west",
  "follow_love",
  "inherit",
  "milk_tea",
  "counselor",
  "phd_direct",
  "baoyan_top",
  "baoyan_home",
  "baoyan_edge",
  "kaoyan_top",
  "kaoyan_ok",
  "kaoyan_adjust",
  "kaoyan_again",
  "med_plus_one",
  "bio_to_code",
  "offer_bigtech",
  "freelance",
  "soe",
  "offer_good",
  "civil_run",
  "offer_small",
  "unemployed",
  "gongwu_xuandiao",
  "gongwu_ok",
  "shiye",
  "gongwu_again",
  "abroad_top",
  "abroad_ok",
  "abroad_water",
  "abroad_scam",
  "gap_year",
  "startup_funded",
  "startup_alive",
  "startup_debt",
  "lying_flat",
  "late_bloomer",
  "ordinary",
] as const;

export const MAJOR_IDS = [
  "cs",
  "med",
  "chinese",
  "finance",
  "civil",
  "design",
  "law",
  "math",
  "journalism",
  "bio",
  "edu",
  "philosophy",
] as const;

export const DESK_WORD_COUNTS = { N: 30, V: 30, T: 8 } as const;
export const DESK_TEMPLATE_SLOTS = [
  ["N", "N"],
  ["V", "V"],
  ["N", "N"],
  ["V"],
  ["V"],
  ["T", "V"],
  ["N", "N"],
  ["V"],
  ["V"],
  ["N"],
  ["N", "N"],
  ["N"],
] as const;

// String limits count UTF-16 units; collection limits count entries.
export const CALLBACK_LINE_MAX = 80;

export const BRIEF_LIMITS = {
  name: 16,
  major: 12,
  talent: 12,
  track: 12,
  club: 12,
  npcName: 8,
  recent: 40,
  regret: 24,
  talents: 8,
  clubs: 10,
  npcs: 10,
  recentCount: 8,
  regrets: 4,
  chars: 2000,
} as const;

export const BIO_LIMITS = {
  endingName: 24,
  endingSubtitle: 32,
  title: 16,
  npcLine: 64,
  logLine: 48,
  titles: 4,
  npcLines: 10,
  log: 30,
} as const;

export const AI_LIMITS = {
  attr: 6,
  stress: 12,
  money: 500,
  npc: 8,
  effectsPerChoice: 3,
  messageMax: 60,
  daily: { semester: 16, chat: 40, bio: 6, global: 4000 },
} as const;
