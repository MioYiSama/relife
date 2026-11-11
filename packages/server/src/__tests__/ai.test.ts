import { createRouterClient, type RouterClient } from "@orpc/server";
import { describe, expect, test } from "vite-plus/test";

import { createMemoryDb } from "../lib/db.memory.ts";
import { dayAt } from "../lib/db.ts";
import { globalUsageKey, usageKey } from "../lib/limit.ts";
import type { Llm, LlmRequest } from "../lib/llm.ts";
import router from "../routes/index.ts";
import {
  AI_LIMITS,
  BIO_LIMITS,
  BRIEF_LIMITS,
  CALLBACK_LINE_MAX,
  NPCS,
  type BioInput,
  type Brief,
} from "../shared.ts";

const identity = {
  clientId: "a1111111-1111-4111-8111-111111111111",
  runId: "b1111111-1111-4111-8111-111111111111",
};
const brief: Brief = {
  name: "小鹿",
  major: "计算机",
  sem: 1,
  talents: [],
  attrs: { xueshi: 30, renyuan: 30, tipo: 30, linggan: 30, yueli: 30 },
  stress: 10,
  money: 500,
  gpa: 3,
  track: null,
  clubs: [],
  npcs: [{ id: "ziheng", name: "周自横", affinity: 30 }],
  recent: [],
  regrets: [],
};
const outcome = { text: "你认真地把作业翻了一遍，发现最好看的部分还是封面。", effects: [] };
function semesterResult() {
  return {
    scene: {
      title: "早八的封面",
      scene: "dorm",
      speaker: "ziheng",
      text: [
        "你打开计算机课本，室友周自横已经把今日作业写到了最后一页。窗外的早餐摊刚刚出摊，你的脑子还在昨晚的游戏里。书页翻得很响，知识一点没进。",
      ],
      choices: [
        {
          label: "翻开课本",
          ok: {
            ...outcome,
            effects: [
              { attr: "xueshi", add: 99 },
              { npc: "unknown", add: 5 },
              { stress: -99 },
              { money: 9999 },
            ],
          },
        },
        { label: "买份早餐", ok: outcome },
      ],
    },
    ping: {
      speaker: "ziheng",
      lines: ["早餐吃了吗？"],
      replies: [
        { label: "马上去吃", effects: [] },
        { label: "等会再吃", effects: [] },
      ],
    },
  };
}
function setup(value: unknown = semesterResult(), configured = true, streamFails = false) {
  const db = createMemoryDb();
  const calls: LlmRequest[] = [];
  const fake: Llm = {
    async json(request) {
      calls.push(request);
      return value;
    },
    async *stream(request) {
      calls.push(request);
      yield "你翻开了课本。";
      if (streamFails) throw new Error("private provider diagnostic");
      yield "十年后，你还记得那顿早餐。";
    },
  };
  const env = (name: string) =>
    configured
      ? (
          {
            LLM_BASE_URL: "https://model.invalid/v1",
            LLM_API_KEY: "secret",
            LLM_MODEL: "model",
          } as Record<string, string>
        )[name]
      : undefined;
  return { db, calls, client: createRouterClient(router, { context: { db, env, llm: fake } }) };
}

const dossier: BioInput = {
  ...brief,
  ending: { name: "ordinary", subtitle: "graduated" },
  titles: [],
  npcLines: [],
  log: [],
};
const oversizedBriefCases: { field: string; patch: Partial<Brief> }[] = [
  { field: "name", patch: { name: "x".repeat(BRIEF_LIMITS.name + 1) } },
  { field: "major", patch: { major: "x".repeat(BRIEF_LIMITS.major + 1) } },
  { field: "talent", patch: { talents: ["x".repeat(BRIEF_LIMITS.talent + 1)] } },
  { field: "track", patch: { track: "x".repeat(BRIEF_LIMITS.track + 1) } },
  { field: "club", patch: { clubs: ["x".repeat(BRIEF_LIMITS.club + 1)] } },
  {
    field: "NPC name",
    patch: { npcs: [{ ...brief.npcs[0]!, name: "x".repeat(BRIEF_LIMITS.npcName + 1) }] },
  },
  { field: "recent entry", patch: { recent: ["x".repeat(BRIEF_LIMITS.recent + 1)] } },
  { field: "regret", patch: { regrets: ["x".repeat(BRIEF_LIMITS.regret + 1)] } },
  { field: "talent count", patch: { talents: Array(BRIEF_LIMITS.talents + 1).fill("x") } },
  { field: "club count", patch: { clubs: Array(BRIEF_LIMITS.clubs + 1).fill("x") } },
  {
    field: "NPC count",
    patch: { npcs: Array(BRIEF_LIMITS.npcs + 1).fill(brief.npcs[0]!) },
  },
  { field: "recent count", patch: { recent: Array(BRIEF_LIMITS.recentCount + 1).fill("x") } },
  { field: "regret count", patch: { regrets: Array(BRIEF_LIMITS.regrets + 1).fill("x") } },
];
const oversizedBioCases: { field: string; patch: Partial<BioInput> }[] = [
  {
    field: "ending name",
    patch: { ending: { ...dossier.ending, name: "x".repeat(BIO_LIMITS.endingName + 1) } },
  },
  {
    field: "ending subtitle",
    patch: { ending: { ...dossier.ending, subtitle: "x".repeat(BIO_LIMITS.endingSubtitle + 1) } },
  },
  { field: "title", patch: { titles: ["x".repeat(BIO_LIMITS.title + 1)] } },
  { field: "NPC line", patch: { npcLines: ["x".repeat(BIO_LIMITS.npcLine + 1)] } },
  { field: "log line", patch: { log: ["x".repeat(BIO_LIMITS.logLine + 1)] } },
  { field: "title count", patch: { titles: Array(BIO_LIMITS.titles + 1).fill("x") } },
  { field: "NPC line count", patch: { npcLines: Array(BIO_LIMITS.npcLines + 1).fill("x") } },
  { field: "log count", patch: { log: Array(BIO_LIMITS.log + 1).fill("x") } },
];

async function consumeBio(client: RouterClient<typeof router>, input: BioInput) {
  const chunks: string[] = [];
  for await (const chunk of await client.ai.bio({ ...identity, dossier: input }))
    chunks.push(chunk);
  return chunks;
}

async function submitBrief(
  client: RouterClient<typeof router>,
  route: "semester" | "chat" | "bio",
  input: Brief,
) {
  if (route === "semester") return client.ai.semester({ ...identity, sem: 1, brief: input });
  if (route === "chat")
    return client.ai.chat({
      ...identity,
      npcId: "ziheng",
      brief: input,
      history: [],
      message: "hello",
      last: false,
    });
  return consumeBio(client, { ...dossier, ...input });
}

describe("AI input contracts", () => {
  test.each([0, 81])(
    "rejects a %i-character callback before model or usage writes",
    async (length) => {
      const { client, calls, db } = setup();
      const input: Brief = { ...brief, callback: { line: "x".repeat(length) } };
      expect(JSON.stringify(input).length).toBeLessThan(BRIEF_LIMITS.chars);
      await expect(client.ai.semester({ ...identity, sem: 1, brief: input })).rejects.toMatchObject(
        {
          code: "BAD_REQUEST",
        },
      );
      expect(calls).toHaveLength(0);
      expect(db.tables.size).toBe(0);
    },
  );

  test("counts callback data toward the unchanged whole-brief boundary", async () => {
    const input: Brief = {
      ...brief,
      recent: Array(BRIEF_LIMITS.recentCount).fill("x".repeat(BRIEF_LIMITS.recent)),
      callback: { line: "x".repeat(CALLBACK_LINE_MAX) },
    };
    expect(BRIEF_LIMITS.chars).toBe(2000);
    let padding = BRIEF_LIMITS.chars - JSON.stringify(input).length;
    expect(padding).toBeGreaterThan(0);
    input.recent = input.recent.map((line) =>
      Array.from(line, () => {
        if (padding >= 5) {
          padding -= 5;
          return "\u0000";
        }
        if (padding > 0) {
          padding -= 1;
          return "\n";
        }
        return "x";
      }).join(""),
    );
    expect(padding).toBe(0);
    expect(JSON.stringify(input)).toHaveLength(BRIEF_LIMITS.chars);
    const accepted = setup();
    expect(await accepted.client.ai.semester({ ...identity, sem: 1, brief: input })).toMatchObject({
      ok: true,
    });
    expect(accepted.calls).toHaveLength(1);
    expect(JSON.parse(accepted.calls[0]!.messages[1]!.content)).toEqual(input);

    const recent = [...input.recent];
    const index = recent.findIndex((line) => line.includes("x"));
    expect(index).toBeGreaterThanOrEqual(0);
    recent[index] = recent[index]!.replace("x", "\n");
    const overflow = { ...input, recent };
    expect(JSON.stringify(overflow)).toHaveLength(BRIEF_LIMITS.chars + 1);
    const rejected = setup();
    await expect(
      rejected.client.ai.semester({ ...identity, sem: 1, brief: overflow }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(rejected.calls).toHaveLength(0);
    expect(rejected.db.tables.size).toBe(0);
  });

  describe.each(["semester", "chat", "bio"] as const)("%s", (route) => {
    test.each(oversizedBriefCases)(
      "rejects oversized $field before model or usage writes",
      async ({ patch }) => {
        const { client, db, calls } = setup();
        const input = { ...brief, ...patch };
        expect(JSON.stringify(input).length).toBeLessThan(BRIEF_LIMITS.chars);
        await expect(submitBrief(client, route, input)).rejects.toMatchObject({
          code: "BAD_REQUEST",
        });
        expect(calls).toHaveLength(0);
        expect(db.tables.get("ai_usage")).toBeUndefined();
        expect(db.tables.size).toBe(0);
      },
    );

    test("rejects aggregate brief overflow even when every field is within its own limit", async () => {
      const { client, db, calls } = setup();
      const input = {
        ...brief,
        recent: Array(BRIEF_LIMITS.recentCount).fill("\u0000".repeat(BRIEF_LIMITS.recent)),
      };
      expect(JSON.stringify(input).length).toBeGreaterThan(BRIEF_LIMITS.chars);
      await expect(submitBrief(client, route, input)).rejects.toMatchObject({
        code: "BAD_REQUEST",
      });
      expect(calls).toHaveLength(0);
      expect(db.tables.get("ai_usage")).toBeUndefined();
      expect(db.tables.size).toBe(0);
    });
  });

  test.each(oversizedBioCases)(
    "rejects oversized dossier $field before model or usage writes",
    async ({ patch }) => {
      const { client, db, calls } = setup();
      const input = { ...dossier, ...patch };
      expect(JSON.stringify(input).length).toBeLessThan(BRIEF_LIMITS.chars);
      await expect(consumeBio(client, input)).rejects.toMatchObject({ code: "BAD_REQUEST" });
      expect(calls).toHaveLength(0);
      expect(db.tables.get("ai_usage")).toBeUndefined();
      expect(db.tables.size).toBe(0);
    },
  );

  test.each([
    { field: "message", patch: { message: "x".repeat(AI_LIMITS.messageMax + 1) } },
    {
      field: "history text",
      patch: { history: [{ role: "user" as const, text: "x".repeat(81) }] },
    },
    {
      field: "history count",
      patch: { history: Array.from({ length: 7 }, () => ({ role: "user" as const, text: "x" })) },
    },
  ])("rejects oversized chat $field before model or usage writes", async ({ patch }) => {
    const { client, calls, db } = setup();
    await expect(
      client.ai.chat({
        ...identity,
        npcId: "ziheng",
        brief,
        history: [],
        message: "hello",
        last: false,
        ...patch,
      }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(calls).toHaveLength(0);
    expect(db.tables.get("ai_usage")).toBeUndefined();
    expect(db.tables.size).toBe(0);
  });

  test("streams a dossier at every field/count cap and the exact stripped brief boundary", async () => {
    const boundary: Brief = {
      ...brief,
      name: "x".repeat(BRIEF_LIMITS.name),
      major: "x".repeat(BRIEF_LIMITS.major),
      talents: Array(BRIEF_LIMITS.talents).fill("x".repeat(BRIEF_LIMITS.talent)),
      track: "x".repeat(BRIEF_LIMITS.track),
      clubs: Array(BRIEF_LIMITS.clubs).fill("x".repeat(BRIEF_LIMITS.club)),
      npcs: Object.keys(NPCS).map((id) => ({
        id: id as keyof typeof NPCS,
        name: "x".repeat(BRIEF_LIMITS.npcName),
        affinity: 30,
      })),
      recent: Array(BRIEF_LIMITS.recentCount).fill("x".repeat(BRIEF_LIMITS.recent)),
      regrets: Array(BRIEF_LIMITS.regrets).fill("x".repeat(BRIEF_LIMITS.regret)),
    };
    expect(boundary.npcs).toHaveLength(BRIEF_LIMITS.npcs);
    let padding = BRIEF_LIMITS.chars - JSON.stringify(boundary).length;
    expect(padding).toBeGreaterThanOrEqual(0);
    // Escaped characters increase serialized size without exceeding UTF-16 field caps.
    boundary.recent = boundary.recent.map((line) =>
      Array.from(line, () => {
        if (padding >= 5) {
          padding -= 5;
          return "\u0000";
        }
        if (padding > 0) {
          padding -= 1;
          return "\n";
        }
        return "x";
      }).join(""),
    );
    expect(padding).toBe(0);
    expect(JSON.stringify(boundary)).toHaveLength(BRIEF_LIMITS.chars);
    const input: BioInput = {
      ...boundary,
      ending: {
        name: "x".repeat(BIO_LIMITS.endingName),
        subtitle: "x".repeat(BIO_LIMITS.endingSubtitle),
      },
      titles: Array(BIO_LIMITS.titles).fill("x".repeat(BIO_LIMITS.title)),
      npcLines: Array(BIO_LIMITS.npcLines).fill("x".repeat(BIO_LIMITS.npcLine)),
      log: Array(BIO_LIMITS.log).fill("x".repeat(BIO_LIMITS.logLine)),
    };
    expect(JSON.stringify(input).length).toBeGreaterThan(BRIEF_LIMITS.chars);
    const { client, calls, db } = setup();
    expect(await consumeBio(client, input)).toEqual([
      "你翻开了课本。",
      "十年后，你还记得那顿早餐。",
    ]);
    expect(calls).toHaveLength(1);
    expect(JSON.parse(calls[0]!.messages[1]!.content)).toEqual(input);
    expect(db.tables.get("ai_usage")).toHaveLength(2);

    const recent = [...boundary.recent];
    const index = recent.findIndex((line) => line.includes("x"));
    expect(index).toBeGreaterThanOrEqual(0);
    recent[index] = recent[index]!.replace("x", "\n");
    expect(JSON.stringify({ ...boundary, recent })).toHaveLength(BRIEF_LIMITS.chars + 1);
    const rejected = setup();
    await expect(consumeBio(rejected.client, { ...input, recent })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
    expect(rejected.calls).toHaveLength(0);
    expect(rejected.db.tables.get("ai_usage")).toBeUndefined();
    expect(rejected.db.tables.size).toBe(0);
  });
});

describe("AI routes", () => {
  test.each([
    { kind: "80-character boundary", line: "x".repeat(80) },
    { kind: "authored fact", line: "玩家曾向老秦承认没有听懂，并在课后留下请教。" },
  ])("semester preserves the exact callback $kind in user JSON", async ({ line }) => {
    const { client, calls } = setup();
    const input: Brief = { ...brief, callback: { line } };
    expect(CALLBACK_LINE_MAX).toBe(80);
    expect(await client.ai.semester({ ...identity, sem: 1, brief: input })).toMatchObject({
      ok: true,
    });
    expect(calls).toHaveLength(1);
    const messages = calls[0]!.messages;
    expect(messages).toHaveLength(2);
    expect(messages[1]).toEqual({ role: "user", content: JSON.stringify(input) });
    expect(JSON.parse(messages[1]!.content).callback).toEqual({ line });
    const instruction =
      "若档案含 callback，scene 必须接着 callback.line 中已经发生的事写出后续，不要改写这件事或另起无关情境；ping 仍按原规则写。";
    const system = messages[0]!;
    expect(system.role).toBe("system");
    expect(system.content.split("\n")[3]).toBe(instruction);
    expect(system.content.split(instruction)).toHaveLength(2);
    expect(system.content).not.toContain(line);
  });

  test("semester without a callback preserves its brief and output normalization", async () => {
    const { client, calls } = setup();
    const result = await client.ai.semester({ ...identity, sem: 1, brief });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.scene.choices[0]!.ok.effects).toEqual([
      { attr: "xueshi", add: 6 },
      { stress: -12 },
    ]);
    expect(calls[0]!.messages[0]!.content).not.toContain("{{");
    expect(calls[0]!.messages[0]!.content).toContain("ziheng 周自横");
    expect(JSON.parse(calls[0]!.messages[1]!.content)).toEqual(brief);
    expect(JSON.parse(calls[0]!.messages[1]!.content)).not.toHaveProperty("callback");
  });

  test("unknown attributes are dropped and all four effect bounds are enforced", async () => {
    const value = semesterResult();
    value.scene.choices[0]!.ok.effects = [
      { attr: "missing", add: 99 },
      { npc: "ziheng", add: -99 },
      { money: 9999 },
    ];
    const { client } = setup(value);
    const result = await client.ai.semester({ ...identity, sem: 1, brief });
    expect(result.ok).toBe(true);
    if (result.ok)
      expect(result.scene.choices[0]!.ok.effects).toEqual([
        { npc: "ziheng", add: -8 },
        { money: 500 },
      ]);
  });

  test("overlong or off-list model output is clipped into shape instead of rejected", async () => {
    const value = semesterResult();
    value.scene.scene = "not_a_scene";
    value.scene.title = "这是一个明显超过十四个字的标题用来测试裁剪";
    value.scene.choices[0]!.label = "这是一个超过十二个字的选项标签";
    const result = await setup(value).client.ai.semester({ ...identity, sem: 1, brief });
    if (!result.ok) throw new Error("expected ok");
    expect(result.scene.scene).toBe("dorm");
    expect(result.scene.title).toHaveLength(14);
    expect(result.scene.choices[0]!.label).toHaveLength(12);
  });

  test("malformed JSON objects fail without leaking provider details", async () => {
    expect(
      await setup({ error: "provider secret" }).client.ai.semester({ ...identity, sem: 1, brief }),
    ).toEqual({ ok: false, reason: "failed" });
  });

  test("missing Secrets return not_configured without charging or contacting the model", async () => {
    const { client, calls, db } = setup(undefined, false);
    expect(await client.ai.semester({ ...identity, sem: 1, brief })).toEqual({
      ok: false,
      reason: "not_configured",
    });
    expect(calls).toHaveLength(0);
    expect(db.tables.size).toBe(0);
  });

  test.each(["personal", "global"])("%s daily limit blocks the model", async (kind) => {
    const { client, db, calls } = setup();
    const key =
      kind === "personal" ? usageKey(identity.clientId, "semester", dayAt()) : globalUsageKey();
    await db
      .from("ai_usage")
      .insertIfAbsent({ key, count: kind === "personal" ? 16 : 4000 }, { onConflict: "key" });
    expect(await client.ai.semester({ ...identity, sem: 1, brief })).toEqual({
      ok: false,
      reason: "limited",
    });
    expect(calls).toHaveLength(0);
  });

  test("chat substitutes persona, preserves roles, prefixes last turn and clamps verdict", async () => {
    const { client, calls } = setup({
      reply: "先把早餐吃了。",
      verdict: { affinity: 99, stress: -99, line: "一起吃了早餐" },
    });
    expect(
      await client.ai.chat({
        ...identity,
        npcId: "ziheng",
        brief,
        history: [{ role: "npc", text: "早。" }],
        message: "晚安",
        last: true,
      }),
    ).toEqual({
      ok: true,
      reply: "先把早餐吃了。",
      verdict: { affinity: 10, stress: -10, line: "一起吃了早餐" },
    });
    expect(calls[0]!.messages[0]!.content).not.toContain("{{");
    expect(calls[0]!.messages[0]!.content).not.toContain('"callback"');
    expect(calls[0]!.messages[1]).toEqual({ role: "assistant", content: "早。" });
    expect(calls[0]!.messages[2]).toEqual({ role: "user", content: "【最后一轮】晚安" });
  });

  test.each([false, true])("chat trims and clips long replies while last=%s", async (last) => {
    const reply = ` \n${"abc".repeat(30)}\t `;
    const verdict = { affinity: 3, stress: -2, line: "breakfast together" };
    const { client, calls } = setup({ reply, verdict });
    expect(
      await client.ai.chat({
        ...identity,
        npcId: "ziheng",
        brief,
        history: [],
        message: "hello",
        last,
      }),
    ).toEqual({
      ok: true,
      reply: reply.trim().slice(0, 80),
      ...(last ? { verdict } : {}),
    });
    expect(calls).toHaveLength(1);
  });

  test.each([false, true])("chat rejects whitespace-only replies while last=%s", async (last) => {
    const { client } = setup({
      reply: " \t\r\n ",
      verdict: { affinity: 0, stress: 0, line: "nothing" },
    });
    expect(
      await client.ai.chat({
        ...identity,
        npcId: "ziheng",
        brief,
        history: [],
        message: "hello",
        last,
      }),
    ).toEqual({ ok: false, reason: "failed" });
  });

  test.each([false, true])("chat requires a verdict only on the last turn (%s)", async (last) => {
    const { client } = setup({ reply: "hello" });
    expect(
      await client.ai.chat({
        ...identity,
        npcId: "ziheng",
        brief,
        history: [],
        message: "hello",
        last,
      }),
    ).toEqual(last ? { ok: false, reason: "failed" } : { ok: true, reply: "hello" });
  });

  test.each([
    { affinity: 0.5, stress: 0, line: "hello" },
    { affinity: 0, stress: 0.5, line: "hello" },
    { affinity: 0, stress: 0, line: "x".repeat(31) },
  ])("chat still rejects malformed verdicts %j", async (verdict) => {
    const { client } = setup({ reply: ` ${"x".repeat(90)} `, verdict });
    expect(
      await client.ai.chat({
        ...identity,
        npcId: "ziheng",
        brief,
        history: [],
        message: "hello",
        last: true,
      }),
    ).toEqual({ ok: false, reason: "failed" });
  });

  const dossier: BioInput = {
    ...brief,
    ending: { name: "普通毕业", subtitle: "准时走出校门" },
    titles: [],
    npcLines: [],
    log: [],
  };
  test("bio yields chunks as an oRPC event iterator without adding a callback", async () => {
    const { client, calls } = setup();
    const chunks: string[] = [];
    for await (const chunk of await client.ai.bio({ ...identity, dossier })) chunks.push(chunk);
    expect(chunks).toEqual(["你翻开了课本。", "十年后，你还记得那顿早餐。"]);
    expect(calls).toHaveLength(1);
    expect(JSON.parse(calls[0]!.messages[1]!.content)).toEqual(dossier);
    expect(JSON.parse(calls[0]!.messages[1]!.content)).not.toHaveProperty("callback");
  });

  test("bio ends quietly on provider failure or missing configuration", async () => {
    const chunks: string[] = [];
    for await (const chunk of await setup(undefined, true, true).client.ai.bio({
      ...identity,
      dossier,
    }))
      chunks.push(chunk);
    expect(chunks).toEqual(["你翻开了课本。"]);
    const missing: string[] = [];
    for await (const chunk of await setup(undefined, false).client.ai.bio({ ...identity, dossier }))
      missing.push(chunk);
    expect(missing).toEqual([]);
  });
});
