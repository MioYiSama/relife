import { BIO_LIMITS, BRIEF_LIMITS, type BioInput } from "@relife/server/shared";
import { describe, expect, test } from "vite-plus/test";

import { CLUBS } from "@/content/clubs";
import { ENDINGS } from "@/content/endings";
import { MAJORS } from "@/content/majors";
import { NPCS } from "@/content/npcs";
import { REGRETS } from "@/content/regrets";
import { TALENTS } from "@/content/talents";
import { TITLES } from "@/content/titles";
import { TRACKS } from "@/content/tracks";

import { bioSchema, briefSchema } from "../../../../server/src/lib/ai-input.ts";
import { BALANCE, gpa } from "../balance";
import { playUntil, type Policy } from "../bot";
import { endingId, evaluateEnding } from "../endings";
import { newRun, reduce } from "../engine";
import { applyLegacy, legacySlots } from "../legacy";
import { REGRET_ORDER } from "../regrets";
import {
  bioInput,
  brief,
  fill,
  semLabel,
  templateBiography,
  turnLabel,
  wrappedData,
} from "../summary";
import type {
  AttrId,
  Dossier,
  EndingId,
  MajorId,
  MetaSnapshot,
  NpcId,
  RunState,
  Tier,
  TrackId,
} from "../types";

function base(): RunState {
  const state = newRun(
    "ending-test",
    { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 },
    { daily: false, runId: "ending-test", aiEnabled: false },
  );
  state.flags = {};
  state.counters = {};
  state.attrs = { xueshi: 50, renyuan: 50, tipo: 50, linggan: 50, yueli: 50 };
  state.majorId = "cs";
  state.track = "none";
  state.trackTier = null;
  state.gpaBySem = [3];
  state.history = [];
  state.regrets = [];
  state.clubs = [];
  state.money = 5000;
  state.luck = 0;
  for (const npc of Object.values(state.npcs))
    Object.assign(npc, { met: true, affinity: 50, beat: 0 });
  return state;
}

const CONTRACT_META: MetaSnapshot = {
  runs: 4,
  lastRun: null,
  legacy: [
    { kind: "talent", id: "wenyi" },
    { kind: "talent", id: "jianshi" },
    { kind: "talent", id: "zaoqi" },
  ],
  regretsResolved: 8,
};

/** Select gameplay facts, without any wire clipping that could conceal content drift. */
function rawSelectedInput(state: RunState, dossier: Dossier): BioInput {
  const ending = ENDINGS[dossier.endingId];
  return {
    name: state.name,
    major: MAJORS[state.majorId].name,
    sem: state.sem,
    talents: state.talents.map((id) => TALENTS[id].name),
    attrs: { ...state.attrs },
    stress: state.stress,
    money: state.money,
    gpa: gpa(state),
    track: state.track ? TRACKS[state.track].name : null,
    clubs: state.clubs.map(({ id }) => CLUBS[id].name),
    npcs: (Object.keys(state.npcs) as NpcId[])
      .filter((id) => state.npcs[id].met)
      .map((id) => ({ id, name: NPCS[id].name, affinity: state.npcs[id].affinity })),
    recent: state.log.slice(-BALANCE.outcomes.summary.recent).map(({ text }) => fill(text, state)),
    regrets: state.regrets.map((id) => REGRETS[id].text),
    ending: { name: ending.name, subtitle: ending.subtitle },
    titles: dossier.titles.map((id) => TITLES[id].name),
    npcLines: dossier.npcLines.map(({ npc, tier }) => fill(NPCS[npc].endLines[tier], state)),
    log: state.log.slice(-BALANCE.outcomes.summary.log).map(({ text }) => fill(text, state)),
  };
}

function expectRawWithinLimits(raw: BioInput): void {
  const strings = (values: string[], cap: number) => {
    for (const value of values)
      expect(value.length, JSON.stringify(value)).toBeLessThanOrEqual(cap);
  };
  strings([raw.name], BRIEF_LIMITS.name);
  strings([raw.major], BRIEF_LIMITS.major);
  strings(raw.talents, BRIEF_LIMITS.talent);
  strings(raw.track === null ? [] : [raw.track], BRIEF_LIMITS.track);
  strings(raw.clubs, BRIEF_LIMITS.club);
  strings(
    raw.npcs.map(({ name }) => name),
    BRIEF_LIMITS.npcName,
  );
  strings(raw.recent, BRIEF_LIMITS.recent);
  strings(raw.regrets, BRIEF_LIMITS.regret);
  strings([raw.ending.name], BIO_LIMITS.endingName);
  strings([raw.ending.subtitle], BIO_LIMITS.endingSubtitle);
  strings(raw.titles, BIO_LIMITS.title);
  strings(raw.npcLines, BIO_LIMITS.npcLine);
  strings(raw.log, BIO_LIMITS.logLine);
  expect(raw.talents.length).toBeLessThanOrEqual(BRIEF_LIMITS.talents);
  expect(raw.clubs.length).toBeLessThanOrEqual(BRIEF_LIMITS.clubs);
  expect(raw.npcs.length).toBeLessThanOrEqual(BRIEF_LIMITS.npcs);
  expect(raw.recent.length).toBeLessThanOrEqual(BRIEF_LIMITS.recentCount);
  expect(raw.regrets.length).toBeLessThanOrEqual(BRIEF_LIMITS.regrets);
  expect(raw.titles.length).toBeLessThanOrEqual(BIO_LIMITS.titles);
  expect(raw.npcLines.length).toBeLessThanOrEqual(BIO_LIMITS.npcLines);
  expect(raw.log.length).toBeLessThanOrEqual(BIO_LIMITS.log);
  const fixed = {
    ...raw,
    recent: [],
    ending: undefined,
    titles: undefined,
    npcLines: undefined,
    log: undefined,
  };
  expect(JSON.stringify(fixed).length).toBeLessThanOrEqual(BRIEF_LIMITS.chars);
}

function expectUnclippedInput(state: RunState, dossier: Dossier): BioInput {
  const before = JSON.stringify({ state, dossier });
  const raw = rawSelectedInput(state, dossier);
  // Check raw selected facts first: normalization must never hide a legitimate-limit mismatch.
  expectRawWithinLimits(raw);
  const input = bioInput(state, dossier);
  expect(input).toEqual({
    ...raw,
    recent: raw.recent.slice(raw.recent.length - input.recent.length),
  });
  expect(briefSchema.parse(brief(state))).toEqual(brief(state));
  expect(bioSchema.parse(input)).toEqual(input);
  expect(JSON.parse(JSON.stringify(input))).toEqual(input);
  expect(JSON.stringify({ state, dossier })).toBe(before);
  return input;
}

type EndingCase = {
  row: number;
  id: EndingId;
  flags?: string[];
  counters?: Record<string, number>;
  attrs?: Partial<Record<AttrId, number>>;
  track?: TrackId;
  tier?: Tier;
  major?: MajorId;
  luck?: number;
  runs?: number;
  mentor?: number;
};
const cases: EndingCase[] = [
  { row: 1, id: "loop_awake", runs: 4, flags: ["deja_vu_3"] },
  { row: 2, id: "lottery", flags: ["lottery_win"] },
  { row: 3, id: "dropout_founder", flags: ["dropout", "startup_hit"] },
  { row: 4, id: "dropout_fail", flags: ["dropout"] },
  { row: 5, id: "expelled", counters: { chufen: 2 } },
  { row: 6, id: "delayed", flags: ["defense_failed"] },
  { row: 7, id: "paper_star", flags: ["paper_accepted"], attrs: { xueshi: 90 } },
  { row: 8, id: "canteen_partner", flags: ["canteen_invest"] },
  { row: 9, id: "band_debut", flags: ["band_signed"] },
  { row: 10, id: "esports_pro", flags: ["tryout_pass"] },
  { row: 11, id: "influencer", flags: ["viral"], attrs: { renyuan: 70 } },
  { row: 12, id: "novelist", flags: ["manuscript_done"] },
  { row: 13, id: "standup", flags: ["openmic"], attrs: { linggan: 60 } },
  { row: 14, id: "indie_dev", flags: ["game_jam"], attrs: { linggan: 75 } },
  { row: 15, id: "cat_guardian", flags: ["adopt_cat"] },
  { row: 16, id: "soldier", flags: ["enlist"] },
  { row: 17, id: "teach_west", flags: ["zhijiao_apply"] },
  { row: 18, id: "follow_love", flags: ["follow_love"] },
  { row: 19, id: "inherit", flags: ["inherit"] },
  { row: 20, id: "milk_tea", flags: ["tangguo_shop"] },
  { row: 21, id: "counselor", flags: ["counselor_offer"] },
  { row: 22, id: "phd_direct", track: "baoyan", tier: "S", mentor: 70 },
  { row: 23, id: "baoyan_top", track: "baoyan", tier: "S" },
  { row: 24, id: "baoyan_home", track: "baoyan", tier: "A" },
  { row: 25, id: "baoyan_edge", track: "baoyan", tier: "B" },
  { row: 26, id: "kaoyan_top", track: "kaoyan", tier: "S" },
  { row: 27, id: "kaoyan_ok", track: "kaoyan", tier: "A" },
  { row: 28, id: "kaoyan_adjust", track: "kaoyan", tier: "B" },
  { row: 29, id: "kaoyan_again", track: "kaoyan", tier: "F" },
  { row: 30, id: "med_plus_one", major: "med", track: "job", tier: "S" },
  { row: 31, id: "bio_to_code", major: "bio", track: "job", tier: "S", flags: ["learned_code"] },
  { row: 32, id: "offer_bigtech", track: "job", tier: "S" },
  {
    row: 33,
    id: "freelance",
    track: "job",
    tier: "A",
    flags: ["freelance_gig"],
    attrs: { linggan: 70 },
  },
  { row: 34, id: "soe", track: "job", tier: "A" },
  { row: 35, id: "offer_good", track: "job", tier: "A", attrs: { renyuan: 49 } },
  { row: 36, id: "civil_run", track: "job", tier: "B", major: "civil" },
  { row: 37, id: "offer_small", track: "job", tier: "B" },
  { row: 38, id: "unemployed", track: "job", tier: "F" },
  { row: 39, id: "gongwu_xuandiao", track: "gongwu", tier: "S" },
  { row: 40, id: "gongwu_ok", track: "gongwu", tier: "A" },
  { row: 41, id: "shiye", track: "gongwu", tier: "B" },
  { row: 42, id: "gongwu_again", track: "gongwu", tier: "F" },
  { row: 43, id: "abroad_top", track: "abroad", tier: "S" },
  { row: 44, id: "abroad_ok", track: "abroad", tier: "A" },
  { row: 45, id: "abroad_water", track: "abroad", tier: "B" },
  { row: 46, id: "abroad_scam", track: "abroad", tier: "F", luck: -5 },
  { row: 47, id: "gap_year", track: "abroad", tier: "F" },
  { row: 48, id: "startup_funded", track: "startup", tier: "S" },
  { row: 49, id: "startup_alive", track: "startup", tier: "A" },
  { row: 50, id: "milk_tea", track: "startup", tier: "B" },
  { row: 51, id: "startup_debt", track: "startup", tier: "F" },
  { row: 52, id: "lying_flat", track: "none", counters: { tag_rest: 30 } },
  { row: 53, id: "late_bloomer", track: "none", attrs: { yueli: 70 } },
  { row: 54, id: "ordinary" },
];
function apply(state: RunState, item: EndingCase): void {
  for (const flag of item.flags ?? []) state.flags[flag] = true;
  Object.assign(state.counters, item.counters);
  Object.assign(state.attrs, item.attrs);
  if (item.track) state.track = item.track;
  if (item.tier) state.trackTier = item.tier;
  if (item.major) state.majorId = item.major;
  if (item.luck !== undefined) state.luck = item.luck;
  if (item.runs !== undefined) state.meta.runs = item.runs;
  if (item.mentor !== undefined) state.npcs.laoqin.affinity = item.mentor;
}

describe("C9 every row", () => {
  for (const item of cases) {
    test(`#${item.row} ${item.id}`, () => {
      const state = base();
      apply(state, item);
      const dossier = evaluateEnding(state);
      expect(dossier.endingId).toBe(item.id);
      expect(dossier.rarity).toBe(ENDINGS[item.id].rarity);
    });
  }
  test("the 54 rows cover all 53 distinct endings", () => {
    expect(new Set(cases.map((item) => item.id)).size).toBe(53);
    expect(new Set(cases.map((item) => item.id))).toEqual(new Set(Object.keys(ENDINGS)));
  });
});

describe("C9 exact priority", () => {
  for (const item of cases.filter((item) => item.row <= 21)) {
    test(`#${item.row} precedes a big-tech offer`, () => {
      const state = base();
      state.track = "job";
      state.trackTier = "S";
      apply(state, item);
      expect(endingId(state)).toBe(item.id);
    });
  }
  for (let i = 0; i < 20; i++) {
    const earlier = cases[i]!;
    const later = cases[i + 1]!;
    test(`#${earlier.row} precedes #${later.row}`, () => {
      const state = base();
      apply(state, later);
      apply(state, earlier);
      expect(endingId(state)).toBe(earlier.id);
    });
  }
  test("#9 overrides #32", () => {
    const state = base();
    state.flags.band_signed = true;
    state.track = "job";
    state.trackTier = "S";
    expect(endingId(state)).toBe("band_debut");
  });
  test("#32 overrides freelance, which overrides SOE and civil B", () => {
    const state = base();
    state.track = "job";
    state.flags.freelance_gig = true;
    state.attrs.linggan = 70;
    state.trackTier = "S";
    expect(endingId(state)).toBe("offer_bigtech");
    state.trackTier = "A";
    expect(endingId(state)).toBe("freelance");
    state.majorId = "civil";
    state.trackTier = "B";
    expect(endingId(state)).toBe("freelance");
    state.attrs.linggan = 69;
    expect(endingId(state)).toBe("civil_run");
    state.trackTier = "F";
    expect(endingId(state)).toBe("civil_run");
  });
  test("rest comes before late blooming; medicine only intercepts job/none", () => {
    const state = base();
    state.counters.tag_rest = 30;
    state.attrs.yueli = 70;
    expect(endingId(state)).toBe("lying_flat");
    state.majorId = "med";
    expect(endingId(state)).toBe("med_plus_one");
    state.track = "kaoyan";
    state.trackTier = "A";
    expect(endingId(state)).toBe("kaoyan_ok");
  });
  test("bio conversion intercepts A and S but not B", () => {
    const state = base();
    state.majorId = "bio";
    state.track = "job";
    state.flags.learned_code = true;
    state.trackTier = "A";
    expect(endingId(state)).toBe("bio_to_code");
    state.trackTier = "B";
    expect(endingId(state)).toBe("offer_small");
  });
  test("both alternative disciplinary and delay conditions", () => {
    const state = base();
    state.counters.failed = 5;
    expect(endingId(state)).toBe("expelled");
    state.counters.failed = 4;
    state.counters.retakePending = 2;
    expect(endingId(state)).toBe("delayed");
    state.counters.retakePending = 1;
    expect(endingId(state)).toBe("ordinary");
    state.track = "baoyan";
    state.trackTier = "F";
    expect(endingId(state)).toBe("kaoyan_again");
  });
  test("exceptional attribute, run, mentor, and luck boundaries", () => {
    const state = base();
    state.flags.deja_vu_3 = true;
    state.meta.runs = 3;
    expect(endingId(state)).toBe("ordinary");
    expect(evaluateEnding(state, { ...state.meta, runs: 4 }).endingId).toBe("loop_awake");
    for (const [flag, attr, below] of [
      ["paper_accepted", "xueshi", 89],
      ["viral", "renyuan", 69],
      ["openmic", "linggan", 59],
      ["game_jam", "linggan", 74],
    ] as const) {
      state.flags = { [flag]: true };
      state.attrs[attr] = below;
      expect(endingId(state)).toBe("ordinary");
    }
    state.flags = {};
    state.track = "baoyan";
    state.trackTier = "S";
    state.npcs.laoqin.affinity = 69;
    expect(endingId(state)).toBe("baoyan_top");
    state.npcs.laoqin.affinity = 70;
    expect(endingId(state)).toBe("phd_direct");
    state.track = "abroad";
    state.trackTier = "F";
    state.luck = -4;
    expect(endingId(state)).toBe("gap_year");
    state.luck = -5;
    expect(endingId(state)).toBe("abroad_scam");
  });
});

describe("summary wire contract", () => {
  test("preserves six astral characters, all NPCs/clubs and six talents including three inherited", () => {
    let state = base();
    state = reduce(state, { t: "setName", name: "\u{1f680}".repeat(6) });
    expect(Array.from(state.name)).toHaveLength(6);
    expect(state.name).toHaveLength(12);
    state.meta = structuredClone(CONTRACT_META);
    expect(legacySlots(state.meta.regretsResolved)).toBe(3);
    state.talents = ["zuotijia", "zilaishu", "tiyusheng"];
    applyLegacy(state);
    expect(state.talents).toHaveLength(6);
    state.clubs = Object.values(CLUBS).map(({ id }) => ({ id, beat: 3 }));
    state.regrets = ["no_fail", "sea"];
    state.track = "startup";
    const input = expectUnclippedInput(state, evaluateEnding(state));
    expect(input.name).toBe(state.name);
    expect(input.talents).toEqual(state.talents.map((id) => TALENTS[id].name));
    expect(input.npcs).toHaveLength(10);
    expect(input.clubs).toHaveLength(10);
    expect(input.track).toBe(TRACKS.startup.name);
    for (const track of Object.keys(TRACKS) as TrackId[]) {
      state.track = track;
      expect(expectUnclippedInput(state, evaluateEnding(state)).track).toBe(TRACKS[track].name);
    }
    state.track = null;
    expect(expectUnclippedInput(state, evaluateEnding(state)).track).toBeNull();
  });

  test("preserves every authored ending, title and NPC line tier, including the longest strings", () => {
    const state = base();
    const dossier = evaluateEnding(state);
    expect(Math.max(...Object.values(ENDINGS).map(({ name }) => name.length))).toBe(11);
    expect(Math.max(...Object.values(ENDINGS).map(({ subtitle }) => subtitle.length))).toBe(11);
    expect(Math.max(...Object.values(TITLES).map(({ name }) => name.length))).toBe(6);
    expect(
      Math.max(
        ...Object.values(NPCS).flatMap(({ endLines }) => endLines.map((line) => line.length)),
      ),
    ).toBe(28);
    for (const ending of Object.values(ENDINGS)) {
      const input = expectUnclippedInput(state, { ...dossier, endingId: ending.id });
      expect(input.ending).toEqual({ name: ending.name, subtitle: ending.subtitle });
    }
    for (const title of Object.values(TITLES)) {
      expect(expectUnclippedInput(state, { ...dossier, titles: [title.id] }).titles).toEqual([
        title.name,
      ]);
    }
    for (const tier of [0, 1, 2, 3] as const) {
      const npcLines = Object.values(NPCS).map(({ id }) => ({ npc: id, tier }));
      expect(expectUnclippedInput(state, { ...dossier, npcLines }).npcLines).toEqual(
        Object.values(NPCS).map(({ endLines }) => fill(endLines[tier], state)),
      );
    }
    for (const major of Object.values(MAJORS)) {
      state.majorId = major.id;
      expect(expectUnclippedInput(state, dossier).major).toBe(major.name);
    }
    for (const talent of Object.values(TALENTS)) {
      state.talents = [talent.id];
      expect(expectUnclippedInput(state, dossier).talents).toEqual([talent.name]);
    }
    for (const id of REGRET_ORDER) {
      state.regrets = [id];
      expect(expectUnclippedInput(state, dossier).regrets).toEqual([REGRETS[id].text]);
    }
  });

  test.each([0, 1])("clips synthetic name and expanded recent/log strings at cap + %i", (extra) => {
    const state = base();
    state.name = "n".repeat(BRIEF_LIMITS.name + extra);
    state.log = [
      {
        sem: 0,
        turn: 0,
        sticker: "books",
        text: `${"r".repeat(BRIEF_LIMITS.recent - state.name.length + extra)}{name}`,
      },
    ];
    const before = JSON.stringify(state);
    const input = brief(state);
    expect(input.name).toBe(state.name.slice(0, BRIEF_LIMITS.name));
    expect(input.recent).toEqual([fill(state.log[0]!.text, state).slice(0, BRIEF_LIMITS.recent)]);
    expect(briefSchema.parse(input)).toEqual(input);
    expect(JSON.stringify(state)).toBe(before);
    state.log[0]!.text = `${"l".repeat(BIO_LIMITS.logLine - state.name.length + extra)}{name}`;
    const bioBefore = JSON.stringify(state);
    const bio = bioInput(state);
    expect(bio.log).toEqual([fill(state.log[0]!.text, state).slice(0, BIO_LIMITS.logLine)]);
    expect(bioSchema.parse(bio)).toEqual(bio);
    expect(JSON.stringify(state)).toBe(bioBefore);
  });

  test("clips cap-plus-one registry text, including filled NPC lines, without mutating the dossier", () => {
    const state = base();
    state.talents = ["wenyi"];
    state.clubs = [{ id: "band", beat: 0 }];
    state.regrets = ["sea"];
    const dossier = evaluateEnding(state);
    dossier.endingId = "ordinary";
    dossier.titles = ["zao8"];
    dossier.npcLines = [{ npc: "ziheng", tier: 0 }];
    const restores: (() => void)[] = [];
    function patch<T, K extends keyof T>(target: T, key: K, value: T[K]): void {
      const original = target[key];
      restores.push(() => {
        target[key] = original;
      });
      target[key] = value;
    }
    const over = (cap: number) => "x".repeat(cap + 1);
    try {
      patch(MAJORS.cs, "name", over(BRIEF_LIMITS.major));
      patch(TALENTS.wenyi, "name", over(BRIEF_LIMITS.talent));
      patch(CLUBS.band, "name", over(BRIEF_LIMITS.club));
      patch(NPCS.ziheng, "name", over(BRIEF_LIMITS.npcName));
      patch(REGRETS.sea, "text", over(BRIEF_LIMITS.regret));
      patch(ENDINGS.ordinary, "name", over(BIO_LIMITS.endingName));
      patch(ENDINGS.ordinary, "subtitle", over(BIO_LIMITS.endingSubtitle));
      patch(TITLES.zao8, "name", over(BIO_LIMITS.title));
      patch(
        NPCS.ziheng.endLines,
        0,
        `${"x".repeat(BIO_LIMITS.npcLine - state.name.length + 1)}{name}`,
      );
      const before = JSON.stringify({ state, dossier });
      const input = brief(state);
      expect(input.major).toBe("x".repeat(BRIEF_LIMITS.major));
      expect(input.talents).toEqual(["x".repeat(BRIEF_LIMITS.talent)]);
      expect(input.clubs).toEqual(["x".repeat(BRIEF_LIMITS.club)]);
      expect(input.npcs.find(({ id }) => id === "ziheng")?.name).toBe(
        "x".repeat(BRIEF_LIMITS.npcName),
      );
      expect(input.regrets).toEqual(["x".repeat(BRIEF_LIMITS.regret)]);
      const bio = bioInput(state, dossier);
      expect(bio.ending).toEqual({
        name: "x".repeat(BIO_LIMITS.endingName),
        subtitle: "x".repeat(BIO_LIMITS.endingSubtitle),
      });
      expect(bio.titles).toEqual(["x".repeat(BIO_LIMITS.title)]);
      expect(bio.npcLines).toEqual([
        fill(NPCS.ziheng.endLines[0], state).slice(0, BIO_LIMITS.npcLine),
      ]);
      expect(briefSchema.parse(input)).toEqual(input);
      expect(bioSchema.parse(bio)).toEqual(bio);
      expect(JSON.stringify({ state, dossier })).toBe(before);
    } finally {
      for (const restore of restores.reverse()) restore();
    }
  });

  test("caps synthetic cap-plus-one collections without changing state or dossier", () => {
    const state = base();
    state.talents = Array.from({ length: BRIEF_LIMITS.talents + 1 }, () => "wenyi");
    state.clubs = Array.from({ length: BRIEF_LIMITS.clubs + 1 }, () => ({
      id: "band" as const,
      beat: 0,
    }));
    state.regrets = Array.from({ length: BRIEF_LIMITS.regrets + 1 }, () => "sea");
    state.log = Array.from({ length: BIO_LIMITS.log + 1 }, (_, index) => ({
      sem: 0,
      turn: 0,
      text: `entry-${index}`,
      sticker: "books",
    }));
    const dossier = evaluateEnding(state);
    dossier.titles = Array.from({ length: BIO_LIMITS.titles + 1 }, () => "zao8");
    dossier.npcLines = Array.from({ length: BIO_LIMITS.npcLines + 1 }, () => ({
      npc: "ziheng",
      tier: 3,
    }));
    const before = JSON.stringify({ state, dossier });
    const input = brief(state);
    expect(input.talents).toHaveLength(BRIEF_LIMITS.talents);
    expect(input.clubs).toHaveLength(BRIEF_LIMITS.clubs);
    expect(input.npcs).toHaveLength(BRIEF_LIMITS.npcs);
    expect(input.regrets).toHaveLength(BRIEF_LIMITS.regrets);
    expect(input.recent).toEqual(
      state.log
        .slice(-Math.min(BALANCE.outcomes.summary.recent, BRIEF_LIMITS.recentCount))
        .map(({ text }) => text),
    );
    const bio = bioInput(state, dossier);
    expect(bio.titles).toHaveLength(BIO_LIMITS.titles);
    expect(bio.npcLines).toHaveLength(BIO_LIMITS.npcLines);
    expect(bio.log).toEqual(
      state.log
        .slice(-Math.min(BALANCE.outcomes.summary.log, BIO_LIMITS.log))
        .map(({ text }) => text),
    );
    expect(briefSchema.parse(input)).toEqual(input);
    expect(bioSchema.parse(bio)).toEqual(bio);
    expect(JSON.parse(JSON.stringify(bio))).toEqual(bio);
    expect(JSON.stringify({ state, dossier })).toBe(before);
  });

  test.each(["random", "grinder", "slacker"] as Policy[])(
    "accepts raw contracts-%s bot facts before normalization",
    (policy) => {
      const meta = structuredClone(CONTRACT_META);
      const start = newRun(`contracts-${policy}`, meta, { daily: false, aiEnabled: false });
      const before = JSON.stringify({ start, meta });
      const finished = playUntil(start, policy, "ending");
      expect(finished.phase).toBe("ending");
      expect(finished.dossier).not.toBeNull();
      expectUnclippedInput(finished, finished.dossier!);
      expect(JSON.stringify({ start, meta })).toBe(before);
    },
  );
});

describe("G12 dossier and summary", () => {
  test("NPC tiers, stats, distinct combos, and evaluator purity", () => {
    const state = base();
    for (const npc of Object.values(state.npcs)) npc.met = false;
    Object.assign(state.npcs.ziheng, { met: true, affinity: 34 });
    Object.assign(state.npcs.duoduo, { met: true, affinity: 35 });
    Object.assign(state.npcs.xiaoman, { met: true, affinity: 60 });
    Object.assign(state.npcs.yiwei, { met: true, affinity: 80 });
    state.counters = {
      skips: 4,
      caught: 2,
      allnighters: 9,
      combo_juan: 8,
      combo_zilv: 1,
      combo_bailan: 0,
    };
    state.gpaBySem = [2, 4];
    state.regrets = ["no_fail", "sea"];
    state.history = [{ sem: 0, turn: 0, full: true, stress: 20, cards: [] }];
    const before = JSON.stringify(state);
    const result = evaluateEnding(state);
    expect(result.npcLines.map(({ tier }) => tier)).toEqual([0, 1, 2, 3]);
    expect(result.combos).toEqual(["juan", "zilv"]);
    expect(result.stats).toEqual({
      gpa: 3,
      skips: 4,
      caught: 2,
      allnighters: 9,
      money: 5000,
      combos: 2,
      turnsFull: 1,
    });
    expect(result.regrets).toEqual([
      { id: "no_fail", done: true },
      { id: "sea", done: false },
    ]);
    expect(JSON.stringify(state)).toBe(before);
  });
  test("labels, placeholders, bounded briefs and offline biographies", () => {
    const state = base();
    state.name = "小鹿";
    state.majorId = "cs";
    state.roommates = ["ziheng", "duoduo", "yiwei"];
    state.crush = "xinghe";
    expect(fill("{name}/{major}/{r1}/{r2}/{r3}/{crush}/{unknown}", state)).toBe(
      "小鹿/计算机/周自横/许多多/江一苇/顾星河/{unknown}",
    );
    expect(semLabel(0)).toBe("大一 · 上学期");
    expect(semLabel(7)).toBe("大四 · 下学期");
    expect([0, 1, 2, 3].map((turn) => turnLabel(0, turn))).toEqual(["9月", "11月", "12月", "1月"]);
    expect([0, 1, 2, 3].map((turn) => turnLabel(1, turn))).toEqual(["3月", "5月", "6月", "7月"]);
    state.log = Array.from({ length: 40 }, (_, i) => ({
      sem: 0,
      turn: 0,
      text: `${i}${"记".repeat(60)}`,
      sticker: "books",
    }));
    state.regrets = ["no_fail", "sea"];
    const before = JSON.stringify(state);
    const input = brief(state);
    expect(input.recent).toEqual(
      state.log
        .slice(-BALANCE.outcomes.summary.recent)
        .slice(-BRIEF_LIMITS.recentCount)
        .map(({ text }) => text.slice(0, BRIEF_LIMITS.recent)),
    );
    expect(input.recent.length).toBeLessThanOrEqual(BRIEF_LIMITS.recentCount);
    expect(input.recent.every((line) => line.length <= BRIEF_LIMITS.recent)).toBe(true);
    expect(JSON.stringify(input).length).toBeLessThanOrEqual(BRIEF_LIMITS.chars);
    expect(briefSchema.parse(input)).toEqual(input);
    const bio = bioInput(state);
    expect(bio.log).toEqual(
      state.log
        .slice(-BALANCE.outcomes.summary.log)
        .slice(-BIO_LIMITS.log)
        .map(({ text }) => text.slice(0, BIO_LIMITS.logLine)),
    );
    expect(bio.log).toHaveLength(BIO_LIMITS.log);
    expect(bioSchema.parse(bio)).toEqual(bio);
    expect(JSON.stringify(state)).toBe(before);
    const text = templateBiography(state);
    expect(text.length).toBeLessThanOrEqual(400);
    expect(text).toContain("十年后");
    expect(text).toContain("这次，你做到了");
    expect(text).not.toMatch(/[他她]/);
  });
  test("wrapped prioritizes a won check, otherwise uses the lowest final", () => {
    const state = base();
    state.counters = {
      tag_study: 30,
      tag_work: 20,
      tag_rest: 10,
      tag_eat: 1,
      attended: 20,
      skips: 4,
      caught: 2,
      allnighters: 8,
    };
    state.npcs.yiwei.affinity = 90;
    state.scoresBySem = [70, 51, 80];
    state.nightLines = ["聊过回家的车票", "下次再一起看日出"];
    const data = wrappedData(state);
    expect(data.topTags).toEqual([
      { tag: "study", count: 30 },
      { tag: "work", count: 20 },
      { tag: "rest", count: 10 },
    ]);
    expect(data.topNpc).toEqual({ npc: "yiwei", affinity: 90 });
    expect(data.closest).toEqual({ kind: "finals", score: 51, sem: 1 });
    expect(data.nightLine).toBe("下次再一起看日出");
    state.closestCheck = { prob: 0.1, label: "最后一球" };
    expect(wrappedData(state).closest).toEqual({ kind: "check", prob: 0.1, label: "最后一球" });
    state.closestCheck = null;
    state.scoresBySem = [];
    for (const npc of Object.values(state.npcs)) npc.met = false;
    expect(wrappedData(state).topNpc).toBeNull();
    expect(wrappedData(state).closest).toBeNull();
  });
});
