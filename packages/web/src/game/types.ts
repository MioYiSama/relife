// Shared contract for the Re:LIFE engine, content and UI.
// Engine code (game/*) is pure: no React, DOM or network.
import type { MutatorId } from "../content/mutators";
import type { StickerId } from "../content/stickers.gen";
import type { GoalBase, GoalId, GoalResult } from "./goals";

export type { StickerId };

// ---------- ids ----------
export type AttrId = "xueshi" | "renyuan" | "tipo" | "linggan" | "yueli";
export type SlotId = "zao8" | "am" | "pm" | "eve" | "night" | "weekend";
export type Rarity = "n" | "r" | "sr" | "ssr";
export type TrackId = "baoyan" | "kaoyan" | "job" | "gongwu" | "abroad" | "startup" | "none";
export type FamilyId = "poor" | "normal" | "comfy" | "rich";
export type CardTag =
  | "study"
  | "rest"
  | "sport"
  | "eat"
  | "phone"
  | "game"
  | "fun"
  | "work"
  | "social"
  | "club"
  | "track"
  | "date";
export type Pool =
  | "milestone"
  | "arc"
  | "club"
  | "major"
  | "track"
  | "crisis"
  | "rare"
  | "daily"
  | "ping";
export type Tier = "S" | "A" | "B" | "F";

export type MajorId =
  | "cs"
  | "med"
  | "chinese"
  | "finance"
  | "civil"
  | "design"
  | "law"
  | "math"
  | "journalism"
  | "bio"
  | "edu"
  | "philosophy";

export type ClubId =
  | "band"
  | "esports"
  | "debate"
  | "union"
  | "literary"
  | "volunteer"
  | "startup"
  | "basketball"
  | "media"
  | "astro";

export type RoommateId = "ziheng" | "duoduo" | "xiaoman" | "yiwei" | "tangguo" | "shenmo";
export type NpcId = RoommateId | "xinghe" | "xiazhi" | "laoqin" | "juzuo";
export type CrushId = "xinghe" | "xiazhi";

export type TalentId =
  | "zuotijia"
  | "zilaishu"
  | "tiyusheng"
  | "wenyi"
  | "jianshi"
  | "ganfan"
  | "tiewei"
  | "zaoqi"
  | "yemao"
  | "shengqian"
  | "linghua"
  | "jixing"
  | "lianpihou"
  | "kangya"
  | "shousu"
  | "fangxianggan"
  | "guomu"
  | "sheniu"
  | "dungan"
  | "ouhuang"
  | "kaoshixing"
  | "shijianguanli"
  | "tuoyan"
  | "gaoqian"
  | "yinshen"
  | "lianainao"
  | "songchi"
  | "haoqi"
  | "tianxuan"
  | "dierci"
  | "liubianxing"
  | "youkuang"
  | "yuzhimeng"
  | "kazu"
  | "jinli"
  | "deja_vu";

/**
 * Card ids:
 * - base: lib rest run eat phone game shop flyer
 * - reward: mooc milktea coffee date gym teashop nighttalk callhome thesis
 * - major: `${MajorId}_a` / `${MajorId}_b` (column A / B of plan C1)
 * - club: `${ClubId}_a` / `${ClubId}_b` (column A / B of plan C4)
 * - npc: `npc_${NpcId}` (unlock card of plan C3)
 * - track: `${Exclude<TrackId,"none">}_1..3` (plan C5 track table)
 */
export type BaseCardId = "lib" | "rest" | "run" | "eat" | "phone" | "game" | "shop" | "flyer";
export type RewardCardId =
  | "mooc"
  | "milktea"
  | "coffee"
  | "date"
  | "gym"
  | "teashop"
  | "nighttalk"
  | "callhome"
  | "thesis";
export type CardId =
  | BaseCardId
  | RewardCardId
  | `${MajorId}_${"a" | "b"}`
  | `${ClubId}_${"a" | "b"}`
  | `npc_${NpcId}`
  | `${Exclude<TrackId, "none">}_${1 | 2 | 3}`;

export type ComboId =
  | "junxun"
  | "juan"
  | "zilv"
  | "sanjiantao"
  | "bailan"
  | "dagongren"
  | "yexing"
  | "quanqin"
  | "wenyi"
  | "hudie"
  | "yuehui"
  | "jianshen"
  | "chitu"
  | "baofojiao"
  | "ganfan2"
  | "dianjing"
  | "tiantai"
  | "xuebacp"
  | "lianzhou"
  | "laomo"
  | "maonu"
  | "yangsheng"
  | "tezhongbing"
  | "huiben"
  | "fanhou"
  | "xianku"
  | "zaoshui";

export type TitleId =
  | "zao8"
  | "qiaoke"
  | "dianming"
  | "dingzi"
  | "aoye"
  | "tuanchong"
  | "yueguang"
  | "jinku"
  | "cike"
  | "liushi"
  | "yaxian"
  | "lianzhao"
  | "ganfanwang"
  | "xiagu"
  | "sheniu"
  | "duxing"
  | "yongdong"
  | "penquan"
  | "shimian"
  | "liubian"
  | "ouhuang"
  | "feiqiu"
  | "gangtie"
  | "bengkui"
  | "lianai"
  | "solo"
  | "dagong"
  | "laomo"
  | "foxi"
  | "juanwang"
  | "shijian"
  | "shihuai";

export type RegretId =
  | "no_fail"
  | "love"
  | "farewell"
  | "sea"
  | "scholarship"
  | "instrument"
  | "marathon"
  | "say_no"
  | "call_home"
  | "sunrise"
  | "club_stay"
  | "sleep"
  | "save"
  | "stage"
  | "thanks"
  | "own_choice";

export type EndingId =
  | "loop_awake"
  | "lottery"
  | "dropout_founder"
  | "dropout_fail"
  | "expelled"
  | "delayed"
  | "paper_star"
  | "canteen_partner"
  | "band_debut"
  | "esports_pro"
  | "influencer"
  | "novelist"
  | "standup"
  | "indie_dev"
  | "cat_guardian"
  | "soldier"
  | "teach_west"
  | "follow_love"
  | "inherit"
  | "milk_tea"
  | "counselor"
  | "phd_direct"
  | "baoyan_top"
  | "baoyan_home"
  | "baoyan_edge"
  | "kaoyan_top"
  | "kaoyan_ok"
  | "kaoyan_adjust"
  | "kaoyan_again"
  | "med_plus_one"
  | "bio_to_code"
  | "offer_bigtech"
  | "freelance"
  | "soe"
  | "offer_good"
  | "civil_run"
  | "offer_small"
  | "unemployed"
  | "gongwu_xuandiao"
  | "gongwu_ok"
  | "shiye"
  | "gongwu_again"
  | "abroad_top"
  | "abroad_ok"
  | "abroad_water"
  | "abroad_scam"
  | "gap_year"
  | "startup_funded"
  | "startup_alive"
  | "startup_debt"
  | "lying_flat"
  | "late_bloomer"
  | "ordinary";

export type BreakId =
  | "home"
  | "parttime"
  | "travel"
  | "intern"
  | "lab"
  | "drive"
  | "zhijiao"
  | "bootcamp"
  | "tour"
  | "cramcamp"
  | "language"
  | "hack"
  | "selfstudy"
  | "gaming";

export type StrategyId = "cram" | "ask" | "zen" | "cheat";

export type SceneId =
  | "dorm"
  | "classroom"
  | "library"
  | "canteen"
  | "playground"
  | "clubroom"
  | "gate"
  | "rooftop"
  | "exam"
  | "fair"
  | "station"
  | "graduation"
  | "lab"
  | "phone";

// ---------- conditions & effects ----------
export type StatKey =
  | "stress"
  | "money"
  | "gpa"
  | "luck"
  | "trackProgress"
  | "sem"
  | "turn"
  | "year" // 1..4, = floor(sem / 2) + 1
  | "runs"; // meta.runs at run start

export type Cond =
  | { all: Cond[] }
  | { any: Cond[] }
  | { not: Cond }
  | { attr: AttrId; gte?: number; lte?: number }
  | { stat: StatKey; gte?: number; lte?: number; eq?: number }
  | { flag: string }
  | { counter: string; gte?: number; lte?: number }
  | { major: MajorId | MajorId[] }
  | { club: ClubId }
  | { track: TrackId | TrackId[] }
  | { talent: TalentId }
  | { family: FamilyId | FamilyId[] }
  /** `crush` resolves to state.crush; fails when no crush yet. `roommate` = is one of this run's roommates. */
  | { npc: NpcId | "crush"; met?: boolean; gte?: number; lte?: number; roommate?: boolean }
  /** a card with this tag was played this turn */
  | { played: CardTag }
  /** NPC arc progress: beats completed (0..4) */
  | { beat: NpcId | "crush"; gte?: number; lte?: number }
  /** club arc progress: beats completed (0..3); fails when not a member */
  | { clubBeat: ClubId; gte?: number; lte?: number };

export type Effect =
  | { attr: AttrId; add: number }
  | { stress: number }
  | { money: number }
  | { luck: number }
  | { track: number }
  | { promise: CardTag; npc: NpcId | "roommate_random" }
  | { npc: NpcId | "crush" | "roommate_random" | "roommates"; add: number }
  | { meet: NpcId }
  | { flag: string; value?: boolean }
  | { counter: string; add: number }
  | { addCard: CardId }
  | { removeCard: CardId }
  | { joinClub: ClubId }
  | { setTrack: TrackId }
  | { setMajor: MajorId }
  /** force event `queue` (an event id) after `delay` turns, default 1 */
  | { queue: string; delay?: number }
  /** block N free slots next turn with "躺平" */
  | { blockSlots: number }
  /** add to this semester's finals score */
  | { finals: number }
  /** advance an arc: marks beat done (engine also does this automatically for arc/club events, see EventDef.beat) */
  | { beat: NpcId | ClubId }
  /** misc stream; probability + luck × 0.002 */
  | { chance: number; then: Effect[]; else?: Effect[] }
  | { when: Cond; then: Effect[]; else?: Effect[] };

// ---------- content definitions ----------
export interface CardDef {
  id: CardId;
  name: string;
  sticker: StickerId;
  tags: CardTag[];
  rarity: Rarity;
  effects: Effect[];
  cost?: number;
  fit?: SlotId[];
  only?: SlotId[];
  /** nighttalk opens the night-talk screen; coffee buffs later study cards; noNightStress skips the +5 night stress (观星) */
  special?: "nighttalk" | "coffee" | "noNightStress";
  /** counts toward 毕设相关牌 (改论文) */
  thesis?: boolean;
}

export interface Outcome {
  text: string[];
  effects: Effect[];
}

/** `check` and `chance` are exclusive; both require `fail`. */
export interface ChoiceDef {
  label: string;
  when?: Cond;
  cost?: number;
  check?: { attr: AttrId; dc: number };
  chance?: number;
  /** marks a "refuse" option; engine sets flag said_no when picked */
  sayNo?: boolean;
  ok: Outcome;
  fail?: Outcome;
}

export interface EventDef {
  id: string;
  kind: "scene" | "ping";
  pool: Pool;
  title: string;
  sticker?: StickerId;
  scene?: SceneId;
  speaker?: NpcId;
  /** render in indigo night palette (rooftop) */
  night?: boolean;
  /** AI generated (sparkles badge) */
  ai?: boolean;
  when?: Cond;
  weight?: number;
  /** default true */
  once?: boolean;
  tags?: CardTag[];
  /** arc / club beat index this event represents (1-based); engine marks it done on resolution */
  beat?: number;
  /** for arc pool: whose arc. for club pool: which club. */
  arc?: NpcId | ClubId;
  /** multi-select or engine-driven screens */
  special?: "clubs";
  text: string[];
  /** Replacement body after an earlier resolution of the same id in this run. */
  again?: string[];
  choices: ChoiceDef[];
}

export interface NightTopic {
  id: string;
  opener: string;
  options: { label: string; reply: string; affinity: number; stress: number; line: string }[];
}

export interface MajorDef {
  id: MajorId;
  name: string;
  sticker: StickerId;
  start: Partial<Record<AttrId, number>>;
  difficulty: number;
  cards: [CardId, CardId];
}

export type ItemId =
  | "focus_headphones"
  | "desk_lamp"
  | "used_textbooks"
  | "exam_notes"
  | "project_keyboard"
  | "planner"
  | "ergonomic_chair"
  | "thermos"
  | "bed_curtain"
  | "gamepad";

export interface ItemDef {
  id: ItemId;
  name: string;
  sticker: StickerId;
  price: number;
  mods: Mod[];
}

export interface TalentDef {
  id: TalentId;
  name: string;
  rarity: Exclude<Rarity, "ssr">;
  sticker: StickerId;
  desc: string;
  mods: Mod[];
}

export interface NpcDef {
  id: NpcId;
  name: string;
  role: string;
  sticker: StickerId;
  color: "sky" | "pink" | "orange" | "teal" | "green" | "brown";
  roommate: boolean;
  card: CardId;
  /** one-liner shown at dorm check-in (roommates) */
  intro: string;
  /** ending lines by affinity tier <35 / <60 / <80 / ≥80 */
  endLines: [string, string, string, string];
}

export interface ClubDef {
  id: ClubId;
  name: string;
  sticker: StickerId;
  cards: [CardId, CardId];
  pitch: string;
}

export interface ComboDef {
  id: ComboId;
  name: string;
  text?: string;
  sticker: StickerId;
  effects: Effect[];
}

export interface EndingDef {
  id: EndingId;
  name: string;
  rarity: Rarity;
  sticker: StickerId;
  subtitle: string;
  text: string;
  /** short phrase for 学长学姐 event: 听说后来{phrase} */
  phrase: string;
}

export interface TitleDef {
  id: TitleId;
  name: string;
  sticker: StickerId;
  /** sentence used in the template biography */
  line: string;
}

export interface RegretDef {
  id: RegretId;
  text: string;
  sticker: StickerId;
}

export interface BreakDef {
  id: BreakId;
  name: string;
  sticker: StickerId;
  when?: Cond;
  effects: Effect[];
  cost?: number;
  text: string;
}

export interface StrategyDef {
  id: StrategyId;
  name: string;
  sticker: StickerId;
}

export interface DeskMessage {
  id: string;
  templateId: number;
  words: number[];
  majorId: string;
  endingId: string;
  likes: number;
  /** built-in fallback message */
  local?: boolean;
}

// ---------- modifiers (talents & legacy) ----------
export type Mod =
  | { k: "startAttr"; attr: AttrId; add: number }
  | { k: "cardGainMul"; attr: AttrId | "money"; mul: number; tag?: CardTag }
  | { k: "tagBonus"; tag: CardTag; effects: Effect[] }
  | { k: "slotBonus"; slot: SlotId; add: number }
  | { k: "nightFree" }
  | { k: "costAdd"; add: number }
  | { k: "allowanceAdd"; add: number }
  | { k: "classBonusChance"; chance: number }
  | { k: "checkBonus"; add: number; attr?: AttrId }
  | { k: "stressMul"; mul: number }
  | { k: "luckAdd"; add: number }
  | { k: "finalsAdd"; add: number }
  | { k: "handAdd"; add: number }
  | { k: "redrawAdd"; add: number }
  | { k: "cramMul"; mul: number }
  | { k: "earlyStudyMul"; mul: number }
  | { k: "rollcallMul"; mul: number }
  | { k: "affinityAdd"; add: number }
  | { k: "crushMul"; mul: number }
  | { k: "datingStudyMul"; mul: number }
  | { k: "idleRelief"; idle: number; night: number }
  | { k: "rareMul"; mul: number }
  | { k: "reroll" }
  | { k: "semLowestBoost"; add: number }
  | { k: "forceFamily"; family: FamilyId; allowanceAdd: number }
  | { k: "foresight" }
  | { k: "breakMul"; id: BreakId; mul: number }
  | { k: "inheritAttr" };

// ---------- run state ----------
export type Phase =
  | "letter"
  | "talents"
  | "dorm"
  | "semIntro"
  | "plan"
  | "resolve"
  | "nighttalk"
  | "event"
  | "outcome"
  | "ping"
  | "finals"
  | "finalsResult"
  | "break"
  | "breakResult"
  | "wrapped"
  | "ending";

export type RngState = [number, number, number, number];
export type RngStream =
  | "intake"
  | "deck"
  | "class"
  | "roll"
  | "events"
  | "checks"
  | "finals"
  | "misc";

export type DeltaKey = AttrId | "stress" | "money" | "luck" | "track";
export type Delta = { key: DeltaKey; value: number } | { npc: NpcId; value: number };

export type BlockId = "junxun" | "tangping" | "biyeshe";

export interface BoardSlot {
  /** a class in this slot */
  class?: {
    retake?: boolean;
    skipped: boolean;
    /** foresight talent: whether roll call will happen if skipped */
    rollcall?: boolean;
  };
  /** unremovable block */
  block?: BlockId;
  /** placed card */
  card?: CardId;
}

export type Board = Record<SlotId, BoardSlot>;

export interface ResolveStep {
  slot?: SlotId;
  kind: "class" | "skip" | "card" | "block" | "idle" | "combo" | "allowance" | "warn" | "promise";
  label: string;
  sticker: StickerId;
  deltas: Delta[];
  fit?: boolean;
  caught?: boolean;
  asleep?: boolean;
  combo?: ComboId;
}

export interface NpcState {
  met: boolean;
  affinity: number;
  /** arc beats completed 0..4 */
  beat: number;
  /** sem in which the last arc beat fired (-1 none) */
  lastArcSem: number;
}

export interface ClubState {
  id: ClubId;
  /** arc beats completed 0..3 */
  beat: number;
}

export interface ChoiceView {
  index: number;
  label: string;
  available: boolean;
  /** 0..1, rounded to 0.05 for display; present when the choice has check or chance */
  prob?: number;
  cost?: number;
}

export interface ActiveEvent {
  /** Pre-choice snapshot retained only for the once-per-run reroll talent. */
  rerollBase?: RunState;
  def: EventDef;
  /** set in outcome phase */
  picked?: number;
  result?: {
    ok: boolean;
    prob?: number;
    text: string[];
    deltas: Delta[];
    /** a failed check that can be rerolled (第二次机会) */
    canReroll?: boolean;
  };
}

export interface FinalsState {
  options: StrategyId[];
  /** foresight: score range before strategy */
  foresight?: [number, number];
  /** ask strategy target */
  askNpc?: NpcId;
  result?: {
    strategy: StrategyId;
    goal: GoalResult | null;
    score: number;
    gp: number;
    caught?: boolean;
    defense?: boolean;
  };
}

export interface BreakState {
  options: BreakId[];
  shopItems: ItemId[];
  winter: boolean;
  result?: { id: BreakId; sub?: "mountain" | "sea" | "city"; deltas: Delta[]; text: string };
}

export interface NightTalkState {
  npc: NpcId;
  /** fallback topic id from content/events/nighttalk.ts */
  topic: string;
  result?: { affinity: number; stress: number; line: string };
}

export interface LogEntry {
  sem: number;
  turn: number;
  text: string;
  sticker: StickerId;
}

export interface TurnHistory {
  sem: number;
  turn: number;
  stress: number;
  full: boolean;
  cards: CardId[];
}

export interface SemStats {
  classes: number;
  attended: number;
  skips: number;
  caught: number;
  thesisCards: number;
  finalsBonus: number;
}

export interface LastRun {
  name: string;
  majorId: MajorId;
  endingId: EndingId;
  topCardId: CardId;
  track: TrackId;
  attrs: Record<AttrId, number>;
  flags: Record<string, boolean>;
  counters: Record<string, number>;
}

export type LegacyPick =
  | { kind: "talent"; id: TalentId }
  | { kind: "money"; amount: number }
  | { kind: "attr"; attr: AttrId };

export interface MetaSnapshot {
  runs: number;
  lastRun: LastRun | null;
  legacy: LegacyPick[];
  regretsResolved: number;
}

export interface RunState {
  v: 1;
  runId: string;
  seed: string;
  daily: boolean;
  mutator: MutatorId | null;
  meta: MetaSnapshot;
  phase: Phase;
  sem: number;
  turn: number;
  name: string;

  /** intake */
  majorOptions: MajorId[];
  /** 4th random major used for 服从调剂 */
  adjustMajor: MajorId;
  adjusted: boolean;
  talentOptions: TalentId[];
  roommates: [RoommateId, RoommateId, RoommateId];

  majorId: MajorId;
  family: FamilyId;
  talents: TalentId[];
  items: ItemId[];
  attrs: Record<AttrId, number>;
  stress: number;
  money: number;
  luck: number;
  track: TrackId | null;
  trackProgress: number;
  /** Result rolled at the final semester milestone. */
  trackTier: Tier | null;
  gpaBySem: number[];
  flags: Record<string, boolean>;
  /**
   * Run counters. Well-known keys: skips caught attended allnighters idle eat game work callHome dates
   * breakdowns failed edge retakePending chufen checksWon checksLost lowWins highLosses zao8Attended
   * rerollsUsed spent viral_seed selfcode gigs, `tag_<CardTag>` cards played per tag, `card_<CardId>` plays per card,
   * `combo_<ComboId>` triggers per combo; promises_kept / promises_broken settlements,
   * promise_affinity_net signed actual affinity change from promises;
   * goal_night_cards / goal_card_spent measure resolved cards, goals_kept / goals_missed settlements.
   */
  counters: Record<string, number>;
  sem_: SemStats;
  npcs: Record<NpcId, NpcState>;
  crush: CrushId | null;
  clubs: ClubState[];

  deck: CardId[];
  discard: CardId[];
  hand: (CardId | null)[];
  redrawsLeft: number;
  board: Board;
  /** cards currently placed, by slot, with the hand index they came from */
  placedFrom: Partial<Record<SlotId, number>>;
  resolve: ResolveStep[];
  /** desk note shown at end of resolve */
  deskNote: DeskMessage | null;
  nightTalk: NightTalkState | null;
  /** Accepted after settlement; due at the end of the next planning week. */
  promise: { tag: CardTag; npc: NpcId } | null;
  goal: { id: GoalId; base: GoalBase } | null;
  event: ActiveEvent | null;
  finals: FinalsState | null;
  breakState: BreakState | null;
  /** pending tangping blocks for next turn */
  pendingBlocks: number;
  forcedQueue: { id: string; due: { sem: number; turn: number } }[];
  seen: string[];
  marks: { id: string; sem: number; line: string }[];
  /** AI content per semester */
  ai: Record<
    number,
    {
      scene?: EventDef;
      ping?: EventDef;
      usedScene?: boolean;
      usedPing?: boolean;
      callbackMarkId?: string;
    }
  >;
  aiEnabled: boolean;
  desk: DeskMessage[];
  regrets: RegretId[];
  log: LogEntry[];
  rng: Record<RngStream, RngState>;
  history: TurnHistory[];
  /** lowest-probability check won so far (for wrapped screen 4) */
  closestCheck: { prob: number; label: string } | null;
  /** night-talk summary lines in order */
  nightLines: string[];
  /** finals score per semester */
  scoresBySem: number[];
  /** set on entering wrapped */
  dossier: Dossier | null;
}

export interface Dossier {
  endingId: EndingId;
  rarity: Rarity;
  titles: TitleId[];
  npcLines: { npc: NpcId; tier: 0 | 1 | 2 | 3 }[];
  regrets: { id: RegretId; done: boolean }[];
  stats: {
    gpa: number;
    skips: number;
    caught: number;
    allnighters: number;
    money: number;
    combos: number;
    turnsFull: number;
  };
  /** distinct combos triggered this run, for the archive */
  combos: ComboId[];
  tier: Tier | null;
  track: TrackId | null;
  seed: string;
  daily: boolean;
  name: string;
  majorId: MajorId;
}

// ---------- actions ----------
export type Action =
  | { t: "pickMajor"; major: MajorId | "adjust" }
  | { t: "pickTalents"; ids: TalentId[] }
  | { t: "setName"; name: string }
  | { t: "place"; hand: number; slot: SlotId }
  | { t: "unplace"; slot: SlotId }
  | { t: "skipClass"; slot: SlotId }
  | { t: "unskip"; slot: SlotId }
  | { t: "redraw" }
  | { t: "commitWeek" }
  | { t: "choose"; index: number }
  | { t: "joinClubs"; ids: ClubId[] }
  | { t: "reroll" }
  | { t: "ack" }
  | { t: "takeGoal"; id: GoalId }
  | { t: "finalsStrategy"; id: StrategyId }
  | { t: "pickBreak"; id: BreakId; sub?: "mountain" | "sea" | "city" }
  | { t: "buyItem"; id: ItemId }
  | { t: "aiContent"; sem: number; scene?: EventDef; ping?: EventDef; callbackMarkId?: string }
  | { t: "nightTalkResult"; npc: NpcId; affinity: number; stress: number; line: string }
  | { t: "deskLoaded"; items: DeskMessage[] }
  | { t: "setAi"; enabled: boolean };

/**
 * Engine surface (game/engine.ts):
 *   newRun(seed, meta, { daily, runId, aiEnabled }): RunState
 *   reduce(state, action): RunState        pure; illegal actions return `state` unchanged (same reference)
 *   evaluateEnding(state, meta): Dossier
 *   choiceViews(state): ChoiceView[]        for state.event in phase "event"/"dorm"/"ping"
 *   placeTargets(state, hand): SlotId[]     legal slots for a hand card, fit slots first
 *   canCommit(state): boolean
 *   cardPreview(state, cardId, slot?): Delta[]  effective primary-branch preview; never consumes run RNG
 *   comboPreview(state, hand, slot): ComboId[]  newly active board combos for a legal placement; pure, no RNG
 *   fill(text, state): string               placeholder substitution ({name} {major} {r1} {r2} {r3} {crush})
 *   semLabel(sem): string                   "大一 · 上学期" …
 *   turnLabel(sem, turn): string            "9月" …
 *   wrappedData(state): WrappedData
 */
export interface WrappedData {
  attended: number;
  skips: number;
  caught: number;
  topTags: { tag: CardTag; count: number }[];
  topNpc: { npc: NpcId; affinity: number } | null;
  closest:
    | { kind: "check"; prob: number; label: string }
    | { kind: "finals"; score: number; sem: number }
    | null;
  allnighters: number;
  nightLine: string | null;
  regrets: { id: RegretId; done: boolean }[];
}
