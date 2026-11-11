import { BRIEF_LIMITS } from "@relife/server/shared";
import { describe, expect, test } from "vite-plus/test";

import { EVENTS, EVENT_BY_ID } from "@/content";
import callbacks, { CALLBACK_MARKS } from "@/content/events/callback";

import { BALANCE } from "../balance";
import { matches } from "../cond";
import { applyEffects } from "../effects";
import { newRun, reduce } from "../engine";
import { choiceViews, pickEvent, pickPing } from "../events";
import { brief, callbackMark } from "../summary";
import type { EventDef, RunState } from "../types";

const fresh = () =>
  newRun(
    "callbacks",
    { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 },
    { daily: false, aiEnabled: false },
  );
const sources = [
  ["window", "ms_checkin", "挑靠窗的床"],
  ["door", "ms_checkin", "挑靠门的床"],
  ["upper_bunk", "ms_checkin", "爬上剩下的铺"],
  ["class_help", "daily_classroom_called", "承认没懂再请教"],
  ["cet_notes", "ms_cet", "提笔认真作答"],
  ["band_cable", "club_band_1", "出钱换根连接线"],
  ["paid_files", "daily_money_month_end", "接资料整理活"],
  ["home_photo", "ping_home_photo", "也拍校园发去"],
] as const;
const flag = (suffix: string) => `mark_${suffix}`;
function source(suffix: (typeof sources)[number][0], sem: number, ok = true) {
  const [, id, label] = sources.find(([name]) => name === suffix)!;
  const run = fresh();
  run.sem = sem;
  run.phase = id === "ping_home_photo" ? "ping" : "event";
  run.event = { def: structuredClone(EVENT_BY_ID[id]!) };
  run.rng.checks = ok ? [0, 0, 0, 0] : [4294967295, 4294967295, 0, 0];
  return { run, index: run.event.def.choices.findIndex((choice) => choice.label === label) };
}
function marked(sem = 3): RunState {
  const run = fresh();
  run.sem = sem;
  run.turn = 1;
  run.forcedQueue = [];
  run.flags.mark_window = true;
  run.marks = [{ id: "mark_window", sem: 0, line: CALLBACK_MARKS[0]!.line }];
  return run;
}
function dailyOnly(run: RunState, id = "callback_window") {
  run.seen = EVENTS.filter((event) => event.id !== id).map((event) => event.id);
  run.rng.events = [0, 0, 0, 0];
  return run;
}
const aiScene: EventDef = {
  id: "ai_callback",
  kind: "scene",
  pool: "daily",
  title: "旧事续上",
  scene: "library",
  text: ["测试"],
  choices: [{ label: "继续", ok: { text: ["测试"], effects: [] } }],
};
const aiPing: EventDef = { ...aiScene, id: "ai_ping", kind: "ping", pool: "ping" };
const receive = (
  run: RunState,
  sem = run.sem,
  callbackMarkId: string | undefined = "mark_window",
) => reduce(run, { t: "aiContent", sem, scene: aiScene, ping: aiPing, callbackMarkId });

describe("handwritten callbacks with AI off", () => {
  test.each(sources)(
    "%s records only the selected bounded outcome and keeps its old rewards",
    (suffix) => {
      const last = BALANCE.callbacks.setupLastSem[suffix];
      for (const sem of [last, last + 1]) {
        const { run, index } = source(suffix, sem);
        const choice = run.event!.def.choices[index]!;
        const expected = structuredClone(run);
        applyEffects(expected, [
          ...(choice.cost ? [{ money: -choice.cost }] : []),
          ...choice.ok.effects,
        ]);
        const beforeRng = structuredClone(run.rng);
        const next = reduce(run, { t: "choose", index });
        expect(next.aiEnabled).toBe(false);
        expect(next.event?.result?.ok).toBe(true);
        expect(next.flags[flag(suffix)] ?? false).toBe(sem === last);
        expect(next.marks).toEqual(
          sem === last
            ? [
                {
                  id: flag(suffix),
                  sem,
                  line: CALLBACK_MARKS.find((entry) => entry.id === flag(suffix))!.line,
                },
              ]
            : [],
        );
        expect(next.attrs).toEqual(expected.attrs);
        expect(next.money).toBe(expected.money);
        expect(next.stress).toBe(expected.stress);
        expect(next.npcs).toEqual(expected.npcs);
        for (const stream of Object.keys(beforeRng) as (keyof RunState["rng"])[]) {
          if ((!choice.check && choice.chance === undefined) || stream !== "checks")
            expect(next.rng[stream]).toEqual(beforeRng[stream]);
        }
        if (sem === last) {
          const callback = EVENT_BY_ID[`callback_${suffix}`]!;
          next.sem = last + BALANCE.callbacks.handwrittenDelay - 1;
          expect(matches(next, callback.when)).toBe(false);
          next.sem++;
          expect(matches(next, callback.when)).toBe(true);
        }
      }
      const { run, index } = source(suffix, last);
      const other = run.event!.def.choices.findIndex((_, i) => i !== index);
      const next = reduce(run, { t: "choose", index: other });
      expect(next.flags[flag(suffix)]).not.toBe(true);
      expect(next.marks.some((mark) => mark.id === flag(suffix))).toBe(false);
    },
  );

  test("failed CET and late successful retry never establish the passing fact", () => {
    const { run, index } = source("cet_notes", 2, false);
    const failed = reduce(run, { t: "choose", index });
    expect(failed.event?.result?.ok).toBe(false);
    expect(failed.flags.cet_retry).toBe(true);
    expect(failed.flags.mark_cet_notes).not.toBe(true);
    expect(failed.marks).toEqual([]);
    const retry = source("cet_notes", 3).run;
    expect(reduce(retry, { t: "choose", index }).marks).toEqual([]);
  });

  test.each([true, false])(
    "paid files establish delivery on ok=%s, but not after the cap",
    (ok) => {
      for (const sem of [3, 4]) {
        const { run, index } = source("paid_files", sem, ok);
        const next = reduce(run, { t: "choose", index });
        expect(next.event?.result?.ok).toBe(ok);
        expect(next.money - run.money).toBe(ok ? 180 : 100);
        expect(next.flags.mark_paid_files ?? false).toBe(sem === 3);
        expect(next.marks.length).toBe(sem === 3 ? 1 : 0);
      }
    },
  );

  test("first acquisition survives cloning/reduction and is not overwritten by another delivery", () => {
    const { run, index } = source("paid_files", 1);
    const first = reduce(run, { t: "choose", index });
    const again = structuredClone(first);
    again.sem = 3;
    again.phase = "event";
    again.event = { def: structuredClone(EVENT_BY_ID.daily_money_month_end!) };
    expect(reduce(again, { t: "choose", index }).marks).toEqual(first.marks);
    expect(run.marks).toEqual([]);
  });

  test("reroll restores failed acquisition and never duplicates a mark", () => {
    const { run, index } = source("paid_files", 3, false);
    run.talents = ["dierci"];
    const failed = reduce(run, { t: "choose", index });
    expect(failed.marks).toHaveLength(1);
    expect(failed.event?.rerollBase?.marks).toEqual([]);
    failed.rng.checks = [0, 0, 0, 0];
    const again = reduce(failed, { t: "reroll" });
    expect(again.event?.result?.ok).toBe(true);
    expect(again.marks).toHaveLength(1);
    // The pre-choice snapshot also removes marks unique to an undone failed branch.
    const branch = source("paid_files", 3, false);
    branch.run.talents = ["dierci"];
    branch.run.event!.def.choices[index]!.ok.effects = [];
    const undone = reduce(branch.run, { t: "choose", index });
    undone.rng.checks = [0, 0, 0, 0];
    expect(reduce(undone, { t: "reroll" }).marks).toEqual([]);
    const cet = source("cet_notes", 2, false);
    cet.run.talents = ["dierci"];
    const cetFailed = reduce(cet.run, { t: "choose", index: cet.index });
    cetFailed.rng.checks = [0, 0, 0, 0];
    expect(reduce(cetFailed, { t: "reroll" }).marks[0]?.id).toBe("mark_cet_notes");
  });

  test("the pool-first draw resolves a mature callback once, with a free choice even in debt", () => {
    const run = dailyOnly(marked());
    pickEvent(run);
    expect(run.event?.def.id).toBe("callback_window");
    run.money = -100;
    expect(choiceViews(run)[1]?.available).toBe(true);
    const next = reduce(run, { t: "choose", index: 1 });
    expect(next.seen.filter((id) => id === "callback_window")).toHaveLength(1);
    next.seen = next.seen.filter((id) => id !== "daily_money_month_end");
    delete next.flags.last_daily_dorm;
    pickEvent(next);
    expect(next.event?.def.id).not.toBe("callback_window");
    expect(next.log.filter((entry) => entry.text === callbacks[0]!.title)).toHaveLength(1);
  });
});

test("daily exhaustion fallback never revives an explicitly once-only consumed callback", () => {
  const run = marked();
  run.seen = EVENTS.map((event) => event.id);
  run.rng.events = [0, 4294967295, 0, 0];
  pickEvent(run);
  expect(run.event?.def.pool).toBe("daily");
  expect(run.event?.def.id).not.toBe("callback_window");
});

describe("authored callback briefs", () => {
  test("chooses oldest eligible known fact, keeps insertion ties, and never trusts saved prose", () => {
    const run = marked();
    run.marks = [
      { id: "unknown", sem: -1, line: "untrusted" },
      { id: "mark_cet_notes", sem: 3, line: "young" },
      { id: "mark_door", sem: 1, line: "stored input" },
      { id: "mark_window", sem: 1, line: "also untrusted" },
    ];
    const before = structuredClone(run);
    expect(callbackMark(run)).toEqual({ id: "mark_door", sem: 1, line: CALLBACK_MARKS[1]!.line });
    expect(run).toEqual(before);
    run.seen.push("callback_door");
    expect(callbackMark(run)?.id).toBe("mark_window");
    run.ai[2] = { scene: aiScene, callbackMarkId: "mark_window" };
    expect(callbackMark(run)).toBeUndefined();
    run.ai[2]!.usedScene = true;
    expect(callbackMark(run)?.id).toBe("mark_window");
    run.ai[2] = { ping: aiPing, callbackMarkId: "mark_window" };
    expect(callbackMark(run)?.id).toBe("mark_window");
  });

  test("sends at most one authored line, trims context with it present, and ordinary briefs omit it", () => {
    const run = marked();
    run.log = Array.from({ length: 20 }, () => ({
      sem: 1,
      turn: 1,
      text: "很长的近况".repeat(100),
      sticker: "books",
    }));
    const mark = callbackMark(run)!;
    const result = brief(run, { line: mark.line });
    expect(result.callback).toEqual({ line: CALLBACK_MARKS[0]!.line });
    expect(JSON.stringify(result).length).toBeLessThanOrEqual(BRIEF_LIMITS.chars);
    expect(result).not.toHaveProperty("marks");
    expect(result).not.toHaveProperty("flags");
    expect(brief(run)).not.toHaveProperty("callback");
  });
});

describe("AI callback consumption races", () => {
  test("receipt and fact selection consume nothing and use no RNG", () => {
    const run = marked();
    const next = receive(run);
    expect(next.seen).toEqual(run.seen);
    expect(next.rng).toEqual(run.rng);
    expect(next.ai[3]?.callbackMarkId).toBe("mark_window");
    expect(callbackMark(next)).toBeUndefined();
    expect(run.ai).toEqual({});
  });

  test.each(["off", "missing", "ping only", "unknown", "missing mark", "young"])(
    "%s content falls back without consumption or extra random draws",
    (mode) => {
      const run = dailyOnly(marked());
      run.aiEnabled = true;
      const absent = structuredClone(run);
      let next = mode === "missing" ? run : receive(run);
      if (mode === "off") next.aiEnabled = false;
      if (mode === "ping only") delete next.ai[3]!.scene;
      if (mode === "unknown") next.ai[3]!.callbackMarkId = "unknown";
      if (mode === "missing mark") next.marks = [];
      if (mode === "young") next.marks[0]!.sem = next.sem;
      pickEvent(absent);
      pickEvent(next);
      expect(next.event?.def.id).toBe(absent.event?.def.id);
      expect(next.rng).toEqual(absent.rng);
      expect(next.seen).not.toContain("callback_window");
      expect(next.ai[3]?.usedScene).not.toBe(true);
    },
  );

  test("activation consumes once, invalidates another queued scene, and preserves independent ping", () => {
    let run = dailyOnly(marked());
    run.aiEnabled = true;
    run = receive(receive(run), 4);
    const absent = structuredClone(run);
    absent.ai = {};
    pickEvent(absent);
    pickEvent(run);
    expect(run.event?.def.id).toBe(aiScene.id);
    expect(run.rng).toEqual(absent.rng);
    expect(run.ai[3]?.usedScene).toBe(true);
    expect(run.seen.filter((id) => id === "callback_window")).toHaveLength(1);
    expect(pickPing(run)).toBe(true);
    expect(run.event?.def.id).toBe(aiPing.id);
    run.sem = 4;
    run.seen = run.seen.filter((id) => id !== "daily_money_month_end");
    pickEvent(run);
    expect(run.event?.def.id).not.toBe(aiScene.id);
    expect(run.ai[4]?.usedScene).not.toBe(true);
    expect(run.seen.filter((id) => id === "callback_window")).toHaveLength(1);
  });

  test.each(["cached", "late"])(
    "handwritten-first defeats %s AI, including toggling it back on",
    (mode) => {
      let run = dailyOnly(marked());
      if (mode === "cached") run = receive(run);
      pickEvent(run);
      run = reduce(run, { t: "choose", index: 1 });
      if (mode === "late") {
        run = receive(run);
        expect(run.ai[3]?.scene).toBeUndefined();
        expect(run.ai[3]?.ping).toEqual(aiPing);
      }
      run = reduce(run, { t: "setAi", enabled: true });
      run.seen = run.seen.filter((id) => id !== "daily_money_month_end");
      pickEvent(run);
      expect(run.event?.def.id).not.toBe(aiScene.id);
      expect(run.ai[3]?.usedScene).not.toBe(true);
      expect(pickPing(run)).toBe(true);
      expect(run.event?.def.id).toBe(aiPing.id);
    },
  );

  test("old unmarked AI slots keep ordinary substitution and RNG parity across pools", () => {
    let daily = 0;
    let other = 0;
    for (let i = 0; i < 40; i++) {
      const run = newRun(
        `callback-ai-${i}`,
        { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 },
        { daily: false, aiEnabled: true },
      );
      run.sem = 1;
      run.turn = 1;
      run.forcedQueue = [];
      const next = receive(run, 1, undefined);
      // Remove attachment explicitly to model an old save rather than the helper's default.
      delete next.ai[1]!.callbackMarkId;
      next.ai[1]!.scene = aiScene;
      pickEvent(run);
      pickEvent(next);
      expect(next.rng).toEqual(run.rng);
      expect(next.seen).toEqual(run.seen);
      if (run.event?.def.pool === "daily") {
        daily++;
        expect(next.event?.def.id).toBe(aiScene.id);
      } else {
        other++;
        expect(next.event?.def.id).toBe(run.event?.def.id);
      }
    }
    expect(daily).toBeGreaterThan(0);
    expect(other).toBeGreaterThan(0);
  });
});
