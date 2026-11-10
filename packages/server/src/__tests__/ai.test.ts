import { createRouterClient } from "@orpc/server";
import { describe, expect, test } from "vite-plus/test";

import { createMemoryDb } from "../lib/db.memory.ts";
import { dayAt } from "../lib/db.ts";
import { globalUsageKey, usageKey } from "../lib/limit.ts";
import type { Llm, LlmRequest } from "../lib/llm.ts";
import router from "../routes/index.ts";
import type { BioInput, Brief } from "../shared.ts";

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

describe("AI routes", () => {
  test("semester clamps effects, drops unknown NPCs, and truncates the fourth effect", async () => {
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
    expect(calls[0]!.messages[1]).toEqual({ role: "assistant", content: "早。" });
    expect(calls[0]!.messages[2]).toEqual({ role: "user", content: "【最后一轮】晚安" });
  });

  const dossier: BioInput = {
    ...brief,
    ending: { name: "普通毕业", subtitle: "准时走出校门" },
    titles: [],
    npcLines: [],
    log: [],
  };
  test("bio yields chunks as an oRPC event iterator", async () => {
    const { client } = setup();
    const chunks: string[] = [];
    for await (const chunk of await client.ai.bio({ ...identity, dossier })) chunks.push(chunk);
    expect(chunks).toEqual(["你翻开了课本。", "十年后，你还记得那顿早餐。"]);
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
