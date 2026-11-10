import { describe, expect, test } from "vite-plus/test";

import {
  EVENTS,
  EVENT_BY_ID,
  ENGINE_GENERATED_FLAGS,
  NIGHT_TOPICS,
  validateContent,
} from "@/content";
import crises, { getRetakeEvent } from "@/content/events/crisis";
import milestones, { getFirstResultText, getTrackMilestone } from "@/content/events/milestone";
import { BALANCE } from "@/game/balance";
import type { Effect, EventDef, TrackId } from "@/game/types";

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
      ["daily", 62],
      ["ping", 40],
    ] as const) {
      expect(EVENTS.filter((event) => event.pool === pool)).toHaveLength(count);
    }
    // G10/C9's senior event is synthesized from the actual previous run.
    expect(EVENTS.filter((event) => event.pool === "rare").length + 1).toBe(14);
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
