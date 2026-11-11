import {
  CALLBACK_LINE_MAX,
  DESK_TEMPLATE_SLOTS,
  DESK_WORD_COUNTS,
  ENDING_IDS,
  MAJOR_IDS,
} from "@relife/server/shared";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vite-plus/test";

import {
  EVENTS,
  EVENT_BY_ID,
  ENGINE_GENERATED_FLAGS,
  NIGHT_TOPICS,
  validateContent,
} from "@/content";
import { BASE_DECK, CARDS } from "@/content/cards";
import { DESK_BUILTIN, DESK_TEMPLATES, DESK_WORDS, deskText } from "@/content/desk";
import { ENDINGS } from "@/content/endings";
import callbacks, { CALLBACK_MARKS } from "@/content/events/callback";
import crises, { getRetakeEvent } from "@/content/events/crisis";
import milestones, { getFirstResultText, getTrackMilestone } from "@/content/events/milestone";
import { ITEMS, ITEM_RULE_TEXT } from "@/content/items";
import { MAJORS } from "@/content/majors";
import { NPCS } from "@/content/npcs";
import { STICKER_IDS, type StickerId } from "@/content/stickers.gen";
import { BALANCE } from "@/game/balance";
import type { CardTag, Cond, Effect, EventDef, ItemDef, NpcId, TrackId } from "@/game/types";
import { DailyBar } from "@/ui/ending/DailyBar";

function fixture(id = "test_content"): EventDef {
  return {
    id,
    kind: "scene",
    pool: "daily",
    title: "借一本书",
    scene: "library",
    text: [
      "你在图书馆找到一本想借的书，借阅卡却夹在另一本笔记里面。窗边的座位刚空出来，闭馆音乐还有一会儿才响。你把书放到桌面上，准备先读完这一页，再决定今晚带什么回宿舍。",
    ],
    choices: [
      {
        label: "借走这本书",
        cost: 10,
        ok: { text: ["你办完借阅，把书放进包里，回去的路上少看了一会儿手机。"], effects: [] },
      },
      {
        label: "留在原来的架上",
        sayNo: true,
        ok: { text: ["你把书归回原位，记好索书号，今晚先完成手里的课程安排。"], effects: [] },
      },
    ],
  };
}

function localErrors(event: EventDef): string[] {
  return validateContent([...EVENTS, event]).filter(
    (error) => error.startsWith(`${event.id}:`) || error.startsWith(`${event.id}.`),
  );
}

describe("shared wire registries", () => {
  test("preserves the exact authored ending and major order and cardinality", () => {
    expect(ENDING_IDS).toHaveLength(53);
    expect(MAJOR_IDS).toHaveLength(12);
    expect(Object.keys(ENDINGS)).toEqual(ENDING_IDS);
    expect(Object.keys(MAJORS)).toEqual(MAJOR_IDS);
  });

  test("keeps every desk template slot and word count aligned with the server", () => {
    expect(DESK_TEMPLATE_SLOTS).toEqual([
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
    ]);
    expect(DESK_TEMPLATES).toHaveLength(12);
    expect(
      DESK_TEMPLATES.map((template) =>
        [...template.matchAll(/\{([NVT])\}/g)].map((match) => match[1]),
      ),
    ).toEqual(DESK_TEMPLATE_SLOTS);
    expect(DESK_WORD_COUNTS).toEqual({ N: 30, V: 30, T: 8 });
    expect(
      Object.fromEntries(Object.entries(DESK_WORDS).map(([kind, words]) => [kind, words.length])),
    ).toEqual(DESK_WORD_COUNTS);
  });
});

describe("desk text wire boundary", () => {
  test("renders all 30 builtins without unresolved words", () => {
    expect(DESK_BUILTIN).toHaveLength(30);
    for (const message of DESK_BUILTIN) {
      const text = deskText(message);
      expect(text).not.toBeNull();
      expect(text).not.toMatch(/undefined|\{[NVT]\}/);
    }
  });

  test.each([
    [12, [0]],
    [-1, [0]],
    [0.5, [0]],
    [NaN, [0]],
    [Infinity, [0]],
    [0, []],
    [0, [0]],
    [0, [0, 0, 0]],
    [3, [0, 0]],
    [0, [-1, 0]],
    [0, [0, 0.5]],
    [0, [NaN, 0]],
    [0, [0, Infinity]],
    [0, [-Infinity, 0]],
    [0, [30, 0]],
    [1, [0, 30]],
    [5, [8, 0]],
    [5, [0, 30]],
  ] as [number, number[]][])(
    "rejects malformed stored template %s with words %j",
    (templateId, words) => {
      expect(deskText({ ...DESK_BUILTIN[0]!, templateId, words })).toBeNull();
    },
  );

  test("renders zero and upper-bound indices for every template, including TV", () => {
    for (const [templateId, slots] of DESK_TEMPLATE_SLOTS.entries()) {
      for (const words of [slots.map(() => 0), slots.map((kind) => DESK_WORD_COUNTS[kind] - 1)]) {
        const text = deskText({ ...DESK_BUILTIN[0]!, templateId, words });
        expect(text).not.toBeNull();
        expect(text).not.toMatch(/undefined|\{[NVT]\}/);
        let index = 0;
        expect(text).toBe(
          DESK_TEMPLATES[templateId]!.replace(
            /\{([NVT])\}/g,
            (_, kind: keyof typeof DESK_WORDS) => DESK_WORDS[kind][words[index++]!]!,
          ),
        );
      }
    }
  });
});

test("DailyBar ignores polluted own statistics keys without rendering or crashing", () => {
  const counts = Object.fromEntries([
    ["_total", 2],
    ["ordinary", 2],
    ["__proto__", 901],
    ["constructor", 902],
    ["unknown", 903],
  ]);
  expect(Object.hasOwn(counts, "__proto__")).toBe(true);
  const markup = renderToStaticMarkup(createElement(DailyBar, { counts }));
  expect(markup).toContain(`aria-label="${ENDINGS.ordinary.name} 2\u4eba"`);
  expect(markup).toContain(`>${ENDINGS.ordinary.name}</span>`);
  expect(markup).toContain("width:100%");
  expect(markup).not.toMatch(/__proto__|constructor|unknown|undefined|901|902|903/);
  expect(markup.match(/tabular-nums/g)).toHaveLength(1);
});

describe("dorm item catalog", () => {
  test("registers ten items with shared prices, exact existing modifiers and runtime stickers", () => {
    const { prices, effects } = BALANCE.items;
    const expected: Record<string, Pick<ItemDef, "price" | "mods">> = {
      focus_headphones: {
        price: prices.standard,
        mods: [
          {
            k: "tagBonus",
            tag: "study",
            effects: [{ attr: "xueshi", add: effects.focusKnowledge }],
          },
        ],
      },
      desk_lamp: {
        price: prices.cheap,
        mods: [{ k: "slotBonus", slot: "eve", add: effects.eveningGain }],
      },
      used_textbooks: {
        price: prices.premium,
        mods: [{ k: "cardGainMul", attr: "xueshi", tag: "study", mul: effects.studyMultiplier }],
      },
      exam_notes: { price: prices.standard, mods: [{ k: "finalsAdd", add: effects.finalsAdd }] },
      project_keyboard: {
        price: prices.premium,
        mods: [{ k: "tagBonus", tag: "track", effects: [{ track: effects.trackGain }] }],
      },
      planner: { price: prices.standard, mods: [{ k: "redrawAdd", add: effects.redrawAdd }] },
      ergonomic_chair: {
        price: prices.premium,
        mods: [{ k: "stressMul", mul: effects.stressMultiplier }],
      },
      thermos: {
        price: prices.cheap,
        mods: [{ k: "tagBonus", tag: "rest", effects: [{ stress: effects.restStress }] }],
      },
      bed_curtain: { price: prices.standard, mods: [{ k: "nightFree" }] },
      gamepad: {
        price: prices.cheap,
        mods: [{ k: "tagBonus", tag: "game", effects: [{ stress: effects.gameStress }] }],
      },
    };
    expect(Object.keys(ITEMS).sort()).toEqual(Object.keys(expected).sort());
    expect(Object.keys(ITEM_RULE_TEXT).sort()).toEqual(Object.keys(ITEMS).sort());
    for (const [id, item] of Object.entries(ITEMS)) {
      expect(item).toMatchObject(expected[item.id]!);
      expect(item.id).toBe(id);
      expect(STICKER_IDS).toContain(item.sticker);
      expect(ITEM_RULE_TEXT[item.id].trim()).not.toBe("");
    }
    expect(validateContent(EVENTS, Object.values(ITEMS))).toEqual([]);
  });

  test("rejects duplicate item ids without hiding them in a map", () => {
    const item = ITEMS.desk_lamp;
    expect(validateContent(EVENTS, [item, { ...item }])).toContain(
      `ITEMS.${item.id}: duplicate item id`,
    );
  });

  test.each(["missing_sticker", "toString"])("rejects unknown runtime sticker %s", (sticker) => {
    const item: ItemDef = { ...ITEMS.desk_lamp, sticker: sticker as StickerId };
    expect(validateContent(EVENTS, [item])).toContain(
      `ITEMS.${item.id}: unknown sticker ${sticker}`,
    );
  });

  test.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    "rejects nonpositive or nonfinite item price %s",
    (price) => {
      const item: ItemDef = { ...ITEMS.desk_lamp, price };
      expect(validateContent(EVENTS, [item])).toContain(
        `ITEMS.${item.id}: price must be finite and positive`,
      );
    },
  );

  test("rejects empty item modifiers and checks item name prose", () => {
    const item: ItemDef = { ...ITEMS.desk_lamp, name: "他的台灯", mods: [] };
    const errors = validateContent(EVENTS, [item]);
    expect(errors).toContain(`ITEMS.${item.id}: requires non-empty mods`);
    expect(errors).toContain(`ITEMS.${item.id}.name: contains forbidden pronoun`);
  });

  test("walks item modifier effect references without applying event money caps to prices", () => {
    const item: ItemDef = {
      ...ITEMS.used_textbooks,
      mods: [
        {
          k: "tagBonus",
          tag: "study",
          effects: [
            {
              when: { npc: "missing_npc" as NpcId },
              then: [{ addCard: "missing_card" as "lib" }],
              else: [{ queue: "missing_event" }],
            },
          ],
        },
      ],
    };
    const errors = validateContent(EVENTS, [item]).join("\n");
    for (const id of ["missing_npc", "missing_card", "missing_event"]) expect(errors).toContain(id);
    expect(errors).not.toContain("money budget exceeded");
    expect(validateContent(EVENTS, [ITEMS.used_textbooks])).toEqual([]);
  });
});

describe("content registry", () => {
  test("satisfies every M3.2 validation rule", () => {
    expect(validateContent()).toEqual([]);
  });

  test("registers the complete handwritten pools", () => {
    expect(milestones).toHaveLength(14);
    expect(crises).toHaveLength(10);
    for (const [pool, count] of [
      ["club", 30],
      ["major", 24],
      ["track", 18],
      ["daily", 70],
      ["ping", 47],
    ] as const) {
      expect(EVENTS.filter((event) => event.pool === pool)).toHaveLength(count);
    }
    // G10/C9's senior event is synthesized from the actual previous run.
    expect(EVENTS.filter((event) => event.pool === "rare").length + 1).toBe(16);
    for (const id of ["rare_senior_kept", "rare_senior_declined"]) {
      expect(EVENT_BY_ID[id]).toMatchObject({
        id,
        kind: "scene",
        pool: "rare",
        scene: "library",
        sticker: "books",
        weight: 0,
        when: { flag: "senior_queue_only" },
      });
    }
    expect(NIGHT_TOPICS).toHaveLength(12);
    for (const npc of [
      "ziheng",
      "duoduo",
      "xiaoman",
      "yiwei",
      "tangguo",
      "shenmo",
      "xinghe",
      "xiazhi",
      "laoqin",
      "juzuo",
    ]) {
      const beats = EVENTS.filter((event) => event.pool === "arc" && event.arc === npc).map(
        (event) => event.beat,
      );
      expect([...new Set(beats)].sort()).toEqual([1, 2, 3, 4]);
    }
    expect(Object.keys(EVENT_BY_ID)).toHaveLength(EVENTS.length);
  });

  test("accepts authored card tags and concrete or random-roommate promise targets", () => {
    const event = fixture();
    const tags = new Set(Object.values(CARDS).flatMap((card) => card.tags));
    for (const tag of tags) {
      event.choices[0]!.ok.effects = [{ promise: tag, npc: "roommate_random" }];
      expect(localErrors(event)).toEqual([]);
    }
    for (const npc of Object.keys(NPCS) as NpcId[]) {
      event.choices[0]!.ok.effects = [{ promise: "study", npc }];
      expect(localErrors(event)).toEqual([]);
    }
  });

  test.each(["missing_tag", "", "constructor"])("rejects invalid promise tag %j", (tag) => {
    const event = fixture();
    event.choices[0]!.ok.effects = [{ promise: tag as CardTag, npc: "ziheng" }];
    expect(localErrors(event).join("\n")).toContain("unknown promise tag");
  });

  test.each(["missing_npc", "crush", "roommates"])(
    "rejects unknown or disallowed promise NPC %s",
    (npc) => {
      const event = fixture();
      event.choices[0]!.ok.effects = [{ promise: "study", npc: npc as NpcId }];
      expect(localErrors(event).join("\n")).toContain(npc);
      expect(localErrors(event).join("\n")).toContain("NPC");
    },
  );

  test("still budgets ordinary affinity effects after a zero-immediate-affinity promise", () => {
    const event = fixture();
    event.choices[0]!.ok.effects = [
      { promise: "study", npc: "ziheng" },
      { npc: "ziheng", add: 8 },
    ];
    expect(localErrors(event)).toEqual([]);
    event.choices[0]!.ok.effects[1] = { npc: "ziheng", add: 9 };
    expect(localErrors(event).join("\n")).toContain("affinity budget exceeded");
  });

  test("allows absent or valid repeat bodies", () => {
    const event = fixture();
    expect(localErrors(event)).toEqual([]);
    event.again = [...event.text];
    expect(localErrors(event)).toEqual([]);
  });

  test.each([{ again: [] }, { again: ["", "  \n\t"] }])(
    "rejects an empty repeat body %j",
    ({ again }) => {
      const event = fixture();
      event.again = again;
      expect(localErrors(event)).toContain(`${event.id}.again: requires non-empty repeat body`);
    },
  );

  test("enforces body maxima and pronouns on repeat bodies", () => {
    const event = fixture();
    event.again = ["你".repeat(BALANCE.content.bodyMax + 1), "窗", "书", "灯"];
    expect(localErrors(event)).toContain(`${event.id}.again: text exceeds 160 characters`);
    expect(localErrors(event)).toContain(`${event.id}.again: text exceeds 3 paragraphs`);
    event.again = ["他在窗边。", "她在书架旁。"];
    expect(localErrors(event)).toEqual([
      `${event.id}.again[0]: contains forbidden pronoun`,
      `${event.id}.again[1]: contains forbidden pronoun`,
    ]);
  });

  test("rejects duplicate ids before registry indexing can hide them", () => {
    const original = EVENTS[0]!;
    expect(validateContent([...EVENTS, original])).toContain(`${original.id}: duplicate event id`);
  });

  test("walks nested conditions and conditional effects for references", () => {
    const event = fixture();
    event.when = {
      all: [
        { not: { npc: "missing_npc" as "xinghe" } },
        { any: [{ club: "missing_club" as "band" }] },
      ],
    };
    event.choices[0]!.ok.effects = [
      {
        when: { beat: "missing_beat" as "xinghe" },
        then: [{ addCard: "missing_card" as "lib" }, { queue: "missing_event" }],
        else: [
          { joinClub: "missing_membership" as "band" },
          { meet: "missing_meeting" as "xinghe" },
        ],
      },
    ];
    const errors = localErrors(event).join("\n");
    for (const id of [
      "missing_npc",
      "missing_club",
      "missing_beat",
      "missing_card",
      "missing_event",
      "missing_membership",
      "missing_meeting",
    ])
      expect(errors).toContain(id);
  });

  test("requires fail for checks and chances, including zero chance", () => {
    const event = fixture();
    event.choices[0]!.check = { attr: "xueshi", dc: 30 };
    expect(localErrors(event).join("\n")).toContain("requires fail");
    delete event.choices[0]!.check;
    event.choices[0]!.chance = 0;
    expect(localErrors(event).join("\n")).toContain("requires fail");
    event.choices[0]!.fail = {
      text: ["你没能借到这一本，记好索书号，准备下次再到书架前找一找。"],
      effects: [],
    };
    expect(localErrors(event)).toEqual([]);
  });

  test("enforces maxima on paragraphs, labels and both result branches", () => {
    const event = fixture();
    event.text = ["你".repeat(BALANCE.content.bodyMax + 1), "窗", "书", "灯"];
    event.choices[0]!.label = "读".repeat(BALANCE.content.labelMax + 1);
    event.choices[0]!.ok.text = ["你".repeat(BALANCE.content.outcomeMax + 1)];
    event.choices[0]!.fail = { text: ["你".repeat(BALANCE.content.outcomeMax + 1)], effects: [] };
    const errors = localErrors(event).join("\n");
    expect(errors).toContain("characters");
    expect(errors).toContain("paragraphs");
    expect(errors).toContain("label exceeds");
    expect(errors).toContain(".ok.text");
    expect(errors).toContain(".fail.text");
  });

  test("rejects forbidden pronouns in body, labels and outcomes", () => {
    const event = fixture();
    event.text = ["他在窗边。"];
    event.choices[0]!.label = "问她借书";
    event.choices[0]!.ok.text = ["她把书递给你。"];
    expect(localErrors(event).filter((error) => error.includes("forbidden pronoun"))).toHaveLength(
      3,
    );
  });

  test("counts costs and sums rewards along each branch, never across alternatives", () => {
    const event = fixture();
    event.choices[0]!.cost = 600;
    event.choices[0]!.ok.effects = [{ money: -1 }];
    expect(localErrors(event).join("\n")).toContain("money budget");
    delete event.choices[0]!.cost;
    event.choices[0]!.ok.effects = [
      { attr: "xueshi", add: 3 },
      { chance: 0.5, then: [{ attr: "linggan", add: 3 }], else: [{ attr: "yueli", add: 3 }] },
    ];
    expect(localErrors(event)).toEqual([]);
    event.choices[0]!.ok.effects.push({ attr: "tipo", add: 1 });
    expect(localErrors(event).join("\n")).toContain("attribute budget");
  });

  test("applies ordinary and extended effect budgets without blanket exemptions", () => {
    const event = fixture();
    const effects: Effect[] = [
      { attr: "xueshi", add: 9 },
      { stress: 18 },
      { money: 900 },
      { npc: "xinghe", add: 12 },
    ];
    event.choices[0]!.ok.effects = effects;
    expect(localErrors(event).filter((error) => error.includes("budget exceeded"))).toHaveLength(4);
    event.pool = "milestone";
    expect(localErrors(event)).toEqual([]);
    event.pool = "arc";
    event.arc = "xinghe";
    event.beat = 3;
    expect(localErrors(event)).toEqual([]);
    event.beat = 2;
    expect(localErrors(event).filter((error) => error.includes("budget exceeded"))).toHaveLength(4);
    event.pool = "club";
    event.arc = "band";
    event.beat = 3;
    expect(localErrors(event)).toEqual([]);
  });

  test("allows only the explicit lottery payout, not unrelated oversized money effects", () => {
    const event = fixture("rare_lottery");
    event.pool = "rare";
    event.choices[0]!.chance = 0.03;
    event.choices[0]!.fail = {
      text: ["你收好没有中奖的彩票，花掉的钱只能换来这一次等待的过程。"],
      effects: [],
    };
    event.choices[0]!.ok.effects = [{ money: 500000 }];
    // Duplicate id is expected in this injected fixture; only the budget result matters.
    expect(localErrors(event).filter((error) => error.includes("budget"))).toEqual([]);
    event.choices[0]!.ok.effects = [{ money: 500001 }];
    expect(localErrors(event).join("\n")).toContain("money budget");
    event.id = "test_not_lottery";
    event.choices[0]!.ok.effects = [{ money: 500000 }];
    expect(localErrors(event).join("\n")).toContain("money budget");
  });

  test("exempts only named engine-driven milestone choice lists", () => {
    const event = fixture();
    event.choices = [];
    expect(localErrors(event).join("\n")).toContain("requires 2–3 choices");
    event.pool = "milestone";
    expect(localErrors(event).join("\n")).toContain("requires 2–3 choices");
    event.id = "ms_track";
    expect(localErrors(event).filter((error) => error.includes("choices"))).toEqual([]);
  });

  test("requires eight distinct refusal events, not eight copies of one option", () => {
    const eight = Array.from({ length: 8 }, (_, index) => fixture(`refusal_${index}`));
    expect(validateContent(eight).filter((error) => error.startsWith("said_no:"))).toEqual([]);
    expect(validateContent(eight.slice(1)).join("\n")).toContain("requires 8 distinct events");
    const one = fixture();
    one.choices = Array.from({ length: 8 }, () => ({ ...one.choices[1]! }));
    expect(validateContent([one]).join("\n")).toContain("found 1");
  });

  test("requires actual C8/C9 flag producers, with only explicit engine flags exempt", () => {
    const event = fixture();
    expect(validateContent([event]).join("\n")).toContain("no producer for inherit");
    event.choices[0]!.ok.effects = [{ chance: 0.5, then: [{ flag: "inherit" }], else: [] }];
    expect(
      validateContent([event]).filter((error) => error.includes("no producer for inherit")),
    ).toEqual([]);
    event.choices[0]!.ok.effects = [{ flag: "inherit", value: false }];
    expect(validateContent([event]).join("\n")).toContain("no producer for inherit");
    expect(Object.keys(ENGINE_GENERATED_FLAGS)).not.toContain("inherit");
    expect(
      validateContent([event]).filter((error) => error.includes("no producer for scholarship")),
    ).toEqual([]);
  });
});

describe("authored callbacks", () => {
  const sources = [
    ["window", "ms_checkin", "挑靠窗的床", ["ok"]],
    ["door", "ms_checkin", "挑靠门的床", ["ok"]],
    ["upper_bunk", "ms_checkin", "爬上剩下的铺", ["ok"]],
    ["class_help", "daily_classroom_called", "承认没懂再请教", ["ok"]],
    ["cet_notes", "ms_cet", "提笔认真作答", ["ok"]],
    ["band_cable", "club_band_1", "出钱换根连接线", ["ok"]],
    ["paid_files", "daily_money_month_end", "接资料整理活", ["ok", "fail"]],
    ["home_photo", "ping_home_photo", "也拍校园发去", ["ok"]],
  ] as const;

  // Conservative bounds: unknown/non-semester conditions never establish a timing proof.
  function semesterBound(condition: Cond, edge: "min" | "max"): number {
    const unbounded = edge === "min" ? -Infinity : Infinity;
    if ("all" in condition || "any" in condition) {
      const all = "all" in condition;
      const children = "all" in condition ? condition.all : condition.any;
      const bounds = children.map((child) => semesterBound(child, edge));
      if (!bounds.length) return unbounded;
      return all === (edge === "min") ? Math.max(...bounds) : Math.min(...bounds);
    }
    if ("stat" in condition && condition.stat === "sem") {
      return condition.eq ?? (edge === "min" ? condition.gte : condition.lte) ?? unbounded;
    }
    return unbounded;
  }

  function linkage(events: readonly EventDef[]) {
    const reads: { id: string; eventId: string }[] = [];
    const producers: { id: string; location: string; upper: number }[] = [];
    function conditionReads(condition: Cond | undefined, eventId: string): void {
      if (!condition) return;
      if ("all" in condition || "any" in condition) {
        const children = "all" in condition ? condition.all : condition.any;
        for (const child of children) conditionReads(child, eventId);
      } else if ("not" in condition) {
        conditionReads(condition.not, eventId);
      } else if ("flag" in condition && condition.flag.startsWith("mark_")) {
        reads.push({ id: condition.flag, eventId });
      }
    }
    function effects(
      values: readonly Effect[],
      conditions: Cond[],
      eventId: string,
      location: string,
    ): void {
      for (const effect of values) {
        if ("when" in effect) {
          conditionReads(effect.when, eventId);
          effects(effect.then, [...conditions, effect.when], eventId, location);
          effects(effect.else ?? [], [...conditions, { not: effect.when }], eventId, location);
        } else if ("chance" in effect) {
          effects(effect.then, conditions, eventId, location);
          effects(effect.else ?? [], conditions, eventId, location);
        } else if ("flag" in effect && effect.flag.startsWith("mark_") && effect.value !== false) {
          producers.push({
            id: effect.flag,
            location,
            upper: Math.min(...conditions.map((condition) => semesterBound(condition, "max"))),
          });
        }
      }
    }
    for (const event of events) {
      conditionReads(event.when, event.id);
      for (const choice of event.choices) {
        conditionReads(choice.when, event.id);
        const conditions = [event.when, choice.when].filter(
          (condition): condition is Cond => condition !== undefined,
        );
        effects(choice.ok.effects, conditions, event.id, `${event.id}/${choice.label}/ok`);
        if (choice.fail) {
          effects(choice.fail.effects, conditions, event.id, `${event.id}/${choice.label}/fail`);
        }
      }
    }
    return { reads, producers };
  }

  test("keeps all callback tuning at the accepted values", () => {
    expect(BALANCE.callbacks).toEqual({
      weight: 120,
      handwrittenDelay: 2,
      aiDelay: 1,
      setupLastSem: {
        window: 0,
        door: 0,
        upper_bunk: 0,
        class_help: 4,
        cet_notes: 2,
        band_cable: 3,
        paid_files: 3,
        home_photo: 3,
      },
      cost: {
        window: 20,
        door: 40,
        upper_bunk: 30,
        class_help: 20,
        cet_notes: 20,
        band_cable: 40,
        paid_files: 20,
        home_photo: 30,
      },
      attrGain: 2,
      effortStress: 3,
      reliefStress: -2,
      roommateGain: 2,
      randomMeanMin: 0.5,
      randomMeanMax: 2,
    });
  });

  test("links exactly eight real outcome flags to one registered callback each", () => {
    const { reads, producers } = linkage(EVENTS);
    const readIds = [...new Set(reads.map((read) => read.id))].sort();
    const producedIds = [...new Set(producers.map((producer) => producer.id))].sort();
    expect(readIds).toHaveLength(8);
    expect(producedIds).toHaveLength(8);
    expect(readIds).toEqual(producedIds);
    expect(producedIds).toEqual(sources.map(([suffix]) => `mark_${suffix}`).sort());
    expect(producers.map(({ id, location }) => `${id}/${location}`).sort()).toEqual(
      sources
        .flatMap(([suffix, eventId, label, outcomes]) =>
          outcomes.map((outcome) => `mark_${suffix}/${eventId}/${label}/${outcome}`),
        )
        .sort(),
    );
    expect(callbacks).toHaveLength(8);
    for (const [suffix, eventId, label, outcomes] of sources) {
      const id = `mark_${suffix}`;
      const callbackId = `callback_${suffix}`;
      const callback = EVENT_BY_ID[callbackId]!;
      expect(callbacks.filter((event) => event.id === callbackId)).toEqual([callback]);
      expect(EVENTS.filter((event) => event.id === callbackId)).toEqual([callback]);
      expect(reads.filter((read) => read.id === id)).toEqual([{ id, eventId: callbackId }]);
      expect(callback.when).toEqual({
        all: [
          { flag: id },
          {
            stat: "sem",
            gte: BALANCE.callbacks.setupLastSem[suffix] + BALANCE.callbacks.handwrittenDelay,
          },
        ],
      });
      const minimum = semesterBound(callback.when!, "min");
      expect(Number.isFinite(minimum)).toBe(true);
      for (const producer of producers.filter((producer) => producer.id === id)) {
        expect(Number.isFinite(producer.upper)).toBe(true);
        expect(producer.upper + BALANCE.callbacks.handwrittenDelay).toBeLessThanOrEqual(minimum);
      }
      const choice = EVENT_BY_ID[eventId]!.choices.find((choice) => choice.label === label)!;
      for (const outcome of outcomes) {
        expect(choice[outcome]!.effects).toContainEqual({
          when: { stat: "sem", lte: BALANCE.callbacks.setupLastSem[suffix] },
          then: [{ flag: id }],
        });
      }
    }
  });

  test("walks all condition forms and both conditional/chance outcome branches", () => {
    const event = fixture("nested_callback_proof");
    event.when = { all: [{ stat: "sem", lte: 4 }, { any: [{ not: { flag: "mark_event" } }] }] };
    event.choices[0]!.when = { flag: "mark_choice" };
    event.choices[0]!.ok.effects = [
      {
        when: { flag: "mark_effect" },
        then: [{ chance: 0.5, then: [{ flag: "mark_then" }], else: [{ flag: "mark_else" }] }],
        else: [{ flag: "mark_false", value: false }, { flag: "mark_other" }],
      },
    ];
    event.choices[0]!.fail = {
      text: [],
      effects: [{ when: { stat: "sem", lte: 2 }, then: [{ flag: "mark_fail" }] }],
    };
    const { reads, producers } = linkage([event]);
    expect(reads.map((read) => read.id)).toEqual(["mark_event", "mark_choice", "mark_effect"]);
    expect(producers).toEqual([
      { id: "mark_then", location: `${event.id}/借走这本书/ok`, upper: 4 },
      { id: "mark_else", location: `${event.id}/借走这本书/ok`, upper: 4 },
      { id: "mark_other", location: `${event.id}/借走这本书/ok`, upper: 4 },
      { id: "mark_fail", location: `${event.id}/借走这本书/fail`, upper: 2 },
    ]);
    expect(
      semesterBound(
        {
          any: [
            { stat: "sem", lte: 1 },
            { stat: "sem", lte: 3 },
          ],
        },
        "max",
      ),
    ).toBe(3);
    expect(
      semesterBound(
        {
          any: [
            { stat: "sem", gte: 2 },
            { stat: "sem", gte: 4 },
          ],
        },
        "min",
      ),
    ).toBe(2);
  });

  test("uses the ordered authored fact table with the shared wire bound", () => {
    const { producers } = linkage(EVENTS);
    expect(CALLBACK_MARKS.map((mark) => mark.id)).toEqual(
      sources.map(([suffix]) => `mark_${suffix}`),
    );
    expect(CALLBACK_MARKS.map((mark) => mark.callbackId)).toEqual(
      callbacks.map((event) => event.id),
    );
    expect([...new Set(CALLBACK_MARKS.map((mark) => mark.id))].sort()).toEqual(
      [...new Set(producers.map((producer) => producer.id))].sort(),
    );
    expect(new Set(CALLBACK_MARKS.map((mark) => mark.callbackId)).size).toBe(8);
    for (const { line } of CALLBACK_MARKS) {
      expect(line.trim()).toBe(line);
      expect(line.length).toBeGreaterThan(0);
      expect(line.length).toBeLessThanOrEqual(CALLBACK_LINE_MAX);
      expect(line).not.toMatch(/[{}他她]/u);
    }
  });

  test("preserves cost/effort versus free relief, refusal labels and STYLE bounds", () => {
    const attrs = [
      "yueli",
      "renyuan",
      "linggan",
      "xueshi",
      "xueshi",
      "linggan",
      "yueli",
      "linggan",
    ];
    const refusals: Record<string, true> = {
      callback_upper_bunk: true,
      callback_band_cable: true,
      callback_paid_files: true,
    };
    for (const [index, event] of callbacks.entries()) {
      const suffix = sources[index]![0];
      expect(event).toMatchObject({
        kind: "scene",
        pool: "daily",
        once: true,
        weight: 120,
        sticker: "books",
      });
      expect(event.tags).toBeUndefined();
      expect(event.choices).toHaveLength(2);
      const [effort, relief] = event.choices;
      expect(effort!.cost).toBe(BALANCE.callbacks.cost[suffix]);
      expect(effort!.ok.effects).toEqual([
        { attr: attrs[index], add: BALANCE.callbacks.attrGain },
        { stress: BALANCE.callbacks.effortStress },
        ...(index < 3 ? [{ npc: "roommates", add: BALANCE.callbacks.roommateGain }] : []),
      ]);
      expect(effort!.sayNo).toBeUndefined();
      expect(relief!.cost).toBeUndefined();
      expect(relief!.when).toBeUndefined();
      expect(relief!.ok.effects).toEqual([{ stress: BALANCE.callbacks.reliefStress }]);
      expect(relief!.sayNo).toBe(refusals[event.id]);
      expect(event.text.length).toBeLessThanOrEqual(BALANCE.content.paragraphMax);
      expect(Array.from(event.text.join("")).length).toBeGreaterThanOrEqual(
        BALANCE.content.bodyMin,
      );
      expect(Array.from(event.text.join("")).length).toBeLessThanOrEqual(BALANCE.content.bodyMax);
      expect(event.text.join("")).not.toMatch(/[他她]/u);
      for (const choice of event.choices) {
        expect(choice.check).toBeUndefined();
        expect(choice.chance).toBeUndefined();
        expect(choice.fail).toBeUndefined();
        expect(Array.from(choice.label).length).toBeLessThanOrEqual(BALANCE.content.labelMax);
        expect(Array.from(choice.ok.text.join("")).length).toBeGreaterThanOrEqual(
          BALANCE.content.outcomeMin,
        );
        expect(Array.from(choice.ok.text.join("")).length).toBeLessThanOrEqual(
          BALANCE.content.outcomeMax,
        );
        expect(choice.label + choice.ok.text.join("")).not.toMatch(/[他她]/u);
      }
    }
  });
});

describe("authored promise invitations", () => {
  const offers = [
    ["sport", "ziheng", "running-shoe"],
    ["eat", "xiaoman", "cooked-rice"],
    ["study", "ziheng", "books"],
    ["game", "duoduo", "video-game"],
    ["social", "xiaoman", "shopping-bags"],
    ["fun", "yiwei", "shopping-bags"],
    ["rest", "shenmo", "bed"],
  ] as const;
  const guard = { all: [{ stat: "turn", lte: 1 }, { not: { flag: "promise_active" } }] };

  test.each(offers)("keeps the %s invitation and yes/no contract", (tag, npc, sticker) => {
    const event = EVENT_BY_ID[`ping_promise_${tag}`]!;
    expect(event).toMatchObject({
      id: `ping_promise_${tag}`,
      kind: "ping",
      pool: "ping",
      title: NPCS[npc].name,
      speaker: npc,
      sticker,
      tags: [tag],
    });
    expect(event.once).toBeUndefined();
    expect(event.weight).toBeUndefined();
    expect(event.when).toEqual({ all: [...guard.all, { npc, roommate: true }] });
    expect(event.choices).toHaveLength(2);
    const [yes, no] = event.choices;
    expect(yes!.when).toEqual(guard);
    expect(yes!.ok.effects).toEqual([{ promise: tag, npc }]);
    expect(yes!.sayNo).toBeUndefined();
    expect(no!.sayNo).toBe(true);
    expect(no!.when).toBeUndefined();
    expect(no!.ok.effects).toEqual([]);
    for (const choice of event.choices) {
      expect(choice.cost).toBeUndefined();
      expect(choice.check).toBeUndefined();
      expect(choice.chance).toBeUndefined();
      expect(choice.fail).toBeUndefined();
      expect(choice.label.length).toBeLessThanOrEqual(BALANCE.content.labelMax);
      expect(choice.ok.text.join("").length).toBeGreaterThanOrEqual(BALANCE.content.outcomeMin);
      expect(choice.ok.text.join("").length).toBeLessThanOrEqual(BALANCE.content.outcomeMax);
      expect(choice.ok.text.join("")).not.toMatch(/[他她]/u);
    }
    expect(event.text.length).toBeLessThanOrEqual(BALANCE.content.paragraphMax);
    expect(event.text.join("").length).toBeGreaterThanOrEqual(BALANCE.content.bodyMin);
    expect(event.text.join("").length).toBeLessThanOrEqual(BALANCE.content.bodyMax);
    expect(event.text.join("")).toContain("下周");
    expect(event.text.join("")).not.toMatch(/[他她]/u);
  });

  test("keeps promise offers authored-only and fulfillable from every starting deck", () => {
    const invitations = EVENTS.filter((event) =>
      event.choices.some((choice) => choice.ok.effects.some((effect) => "promise" in effect)),
    );
    expect(invitations.map((event) => event.id)).toEqual(
      offers.map(([tag]) => `ping_promise_${tag}`),
    );
    expect([...new Set(invitations.flatMap((event) => event.tags ?? []))].sort()).toEqual([
      "eat",
      "fun",
      "game",
      "rest",
      "social",
      "sport",
      "study",
    ]);
    const authoredTags = new Set(Object.values(CARDS).flatMap((card) => card.tags));
    for (const major of Object.values(MAJORS)) {
      const startingTags = new Set([...BASE_DECK, ...major.cards].flatMap((id) => CARDS[id].tags));
      for (const [tag] of offers) {
        expect(authoredTags.has(tag)).toBe(true);
        expect(startingTags.has(tag)).toBe(true);
      }
    }
    expect(BASE_DECK.some((id) => CARDS[id].tags.includes("club"))).toBe(false);
  });
});

describe("milestone and crisis variants", () => {
  const tracks: TrackId[] = ["baoyan", "kaoyan", "job", "gongwu", "abroad", "startup", "none"];

  test("supplies midway, sprint and every result tier for all seven directions", () => {
    for (const track of tracks) {
      const midway = getTrackMilestone("ms_midway", track);
      const sprint = getTrackMilestone("ms_sprint", track);
      expect(midway.text.join("").length).toBeGreaterThanOrEqual(BALANCE.content.bodyMin);
      expect(sprint.choices[0]!.ok.effects).toContainEqual({ track: 6 });
      expect(sprint.choices[0]!.fail!.effects).toContainEqual({ track: -4 });
      const results = ["S", "A", "B", "F"].map((tier) =>
        getTrackMilestone("ms_result", track, tier as "S" | "A" | "B" | "F").text.join(""),
      );
      expect(new Set(results).size).toBe(4);
      for (const result of results) {
        expect(result.length).toBeLessThanOrEqual(BALANCE.content.bodyMax);
        expect(result).not.toMatch(/[他她]/u);
      }
      expect(getTrackMilestone("ms_result", track).text.join("")).toBe(results[3]);
    }
  });

  test("selects three first-report variants at their GPA boundaries", () => {
    expect(getFirstResultText(3.7)).not.toEqual(getFirstResultText(3.69));
    expect(getFirstResultText(2)).not.toEqual(getFirstResultText(1.99));
  });

  test("does not mutate registry choices when preparing a direction variant", () => {
    const before = EVENT_BY_ID.ms_sprint!.choices[0]!.check;
    const changed = getTrackMilestone("ms_sprint", "job");
    changed.choices[0]!.label = "改一项";
    expect(EVENT_BY_ID.ms_sprint!.choices[0]!.check).toEqual(before);
    expect(EVENT_BY_ID.ms_sprint!.choices[0]!.label).not.toBe("改一项");
  });

  test("all ten crises and generated retakes have authored repeat bodies", () => {
    expect(crises).toHaveLength(10);
    for (const event of [...crises, getRetakeEvent(3, 2)]) {
      expect(event.again?.join("").trim().length).toBeGreaterThanOrEqual(BALANCE.content.bodyMin);
      expect(event.again?.join("").length).toBeLessThanOrEqual(BALANCE.content.bodyMax);
      expect(event.again).not.toEqual(event.text);
    }
    expect(getRetakeEvent(3, 2).again).toEqual(EVENT_BY_ID.crisis_retake!.again);
  });

  test("uses previous-semester expectations plus major difficulty for retakes", () => {
    const event = getRetakeEvent(3, 2);
    expect(event.choices[0]!.check!.dc).toBe(
      BALANCE.finals.expected + BALANCE.finals.perSem * 2 + 2,
    );
  });

  test("offers inheritance only to rich families and keeps all ten crises", () => {
    const home = crises.find((event) => event.id === "crisis_home")!;
    const inherit = home.choices.find((choice) =>
      choice.ok.effects.some((effect) => "flag" in effect && effect.flag === "inherit"),
    )!;
    expect(inherit.when).toEqual({ family: "rich" });
    expect(crises.find((event) => event.id === "crisis_breakdown")!.choices[2]!.check).toEqual({
      attr: "tipo",
      dc: 50,
    });
  });
});
