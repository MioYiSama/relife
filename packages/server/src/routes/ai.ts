import { eventIterator } from "@orpc/server";
import { z } from "zod";

import { base } from "../base.ts";
import { allowAi } from "../lib/limit.ts";
import { llm, llmConfig, type Message } from "../lib/llm.ts";
import { BIO_SYSTEM, CHAT_SYSTEM, SEMESTER_SYSTEM, fillPrompt } from "../lib/prompts.ts";
import { AI_LIMITS, ATTR_IDS, NPCS, SCENE_IDS, type BioInput, type Brief } from "../shared.ts";

const npcId = z.enum(Object.keys(NPCS) as [keyof typeof NPCS, ...(keyof typeof NPCS)[]]);
const briefShape = {
  name: z.string().min(1),
  major: z.string().min(1),
  sem: z.int().min(0).max(8),
  talents: z.array(z.string()),
  attrs: z.object({
    xueshi: z.number(),
    renyuan: z.number(),
    tipo: z.number(),
    linggan: z.number(),
    yueli: z.number(),
  }),
  stress: z.number(),
  money: z.number(),
  gpa: z.number(),
  track: z.string().nullable(),
  clubs: z.array(z.string()),
  npcs: z.array(z.object({ id: npcId, name: z.string(), affinity: z.number() })),
  recent: z.array(z.string().max(40)).max(8),
  regrets: z.array(z.string()),
};
const briefSchema = z
  .object(briefShape)
  .refine((brief: Brief) => JSON.stringify(brief).length <= 2000);
const bioSchema = z
  .object({
    ...briefShape,
    ending: z.object({ name: z.string(), subtitle: z.string() }),
    titles: z.array(z.string()),
    npcLines: z.array(z.string()),
    log: z.array(z.string()).max(30),
  })
  .refine(
    ({ ending: _ending, titles: _titles, npcLines: _npcLines, log: _log, ...brief }: BioInput) =>
      JSON.stringify(brief).length <= 2000,
  );
const identity = { clientId: z.uuid(), runId: z.uuid() };
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
type AttrId = (typeof ATTR_IDS)[number];
type NpcId = keyof typeof NPCS;
type Effect =
  | { attr: AttrId; add: number }
  | { stress: number }
  | { money: number }
  | { npc: NpcId; add: number };
const effectsSchema = z
  .array(
    z.union([
      z.object({ attr: z.string(), add: z.int() }),
      z.object({ stress: z.int() }),
      z.object({ money: z.int() }),
      z.object({ npc: z.string(), add: z.int() }),
    ]),
  )
  .transform((effects) =>
    effects.slice(0, AI_LIMITS.effectsPerChoice).flatMap((effect): Effect[] => {
      if ("attr" in effect)
        return ATTR_IDS.includes(effect.attr as AttrId)
          ? [
              {
                attr: effect.attr as AttrId,
                add: clamp(effect.add, -AI_LIMITS.attr, AI_LIMITS.attr),
              },
            ]
          : [];
      if ("npc" in effect)
        return Object.hasOwn(NPCS, effect.npc)
          ? [{ npc: effect.npc as NpcId, add: clamp(effect.add, -AI_LIMITS.npc, AI_LIMITS.npc) }]
          : [];
      if ("stress" in effect)
        return [{ stress: clamp(effect.stress, -AI_LIMITS.stress, AI_LIMITS.stress) }];
      return [{ money: clamp(effect.money, -AI_LIMITS.money, AI_LIMITS.money) }];
    }),
  );
// Model output is clipped into shape rather than rejected: a slightly long line should not
// cost the player an improvised scene.
const clip = (max: number) => z.string().transform((value) => value.trim().slice(0, max));
const outcomeSchema = z.object({
  text: clip(80).pipe(z.string().min(1)),
  effects: effectsSchema.catch([]),
});
const choiceSchema = z
  .object({
    label: clip(12).pipe(z.string().min(1)),
    check: z
      .object({
        attr: z.enum(ATTR_IDS),
        dc: z.number().transform((dc) => clamp(Math.round(dc), 30, 80)),
      })
      .nullish()
      .catch(undefined),
    ok: outcomeSchema,
    fail: outcomeSchema.nullish().catch(undefined),
  })
  .transform(({ check, fail, ...choice }) => (check && fail ? { ...choice, check, fail } : choice));
const semesterSchema = z.object({
  scene: z.object({
    title: clip(14).pipe(z.string().min(1)),
    scene: z.enum(SCENE_IDS).catch("dorm"),
    speaker: npcId
      .nullish()
      .catch(null)
      .transform((speaker) => speaker ?? null),
    text: z
      .array(z.string())
      .min(1)
      .transform((lines) => {
        const kept: string[] = [];
        let budget = 160;
        for (const line of lines.slice(0, 3)) {
          if (budget <= 0) break;
          kept.push(line.trim().slice(0, budget));
          budget -= kept.at(-1)!.length;
        }
        return kept;
      })
      .refine((lines) => lines.join("").length >= 20),
    choices: z
      .array(choiceSchema)
      .min(2)
      .transform((choices) => choices.slice(0, 3)),
  }),
  ping: z.object({
    speaker: npcId,
    lines: z
      .array(clip(40))
      .min(1)
      .transform((lines) => lines.filter(Boolean).slice(0, 3)),
    replies: z
      .array(
        z.object({ label: clip(10).pipe(z.string().min(1)), effects: effectsSchema.catch([]) }),
      )
      .min(2)
      .transform((replies) => replies.slice(0, 2)),
  }),
});
const chatSchema = z.object({
  reply: z.string().min(1).max(80),
  verdict: z
    .object({
      affinity: z.int().transform((value) => clamp(value, -5, 10)),
      stress: z.int().transform((value) => clamp(value, -10, 5)),
      line: z.string().max(30),
    })
    .optional(),
});

export default {
  semester: base
    .input(z.object({ ...identity, sem: z.int().min(1).max(7), brief: briefSchema }))
    .handler(async ({ input, context }) => {
      const config = llmConfig(context.env);
      if (!config) return { ok: false as const, reason: "not_configured" as const };
      try {
        if (!(await allowAi(context.db, input.clientId, "semester")))
          return { ok: false as const, reason: "limited" as const };
        const system = fillPrompt(SEMESTER_SYSTEM, {
          SCENE_IDS: SCENE_IDS.join("、"),
          MET_NPCS: input.brief.npcs.map((npc) => `${npc.id} ${NPCS[npc.id].name}`).join("、"),
        });
        const result = await (context.llm ?? llm).json({
          config,
          // Requested in the background at semIntro, so a slower model is fine.
          signal: AbortSignal.timeout(20_000),
          // A Chinese scene plus a ping regularly exceeds 900 tokens of JSON.
          maxTokens: 1600,
          messages: [
            { role: "system", content: system },
            { role: "user", content: JSON.stringify(input.brief) },
          ],
        });
        return { ok: true as const, ...semesterSchema.parse(result) };
      } catch {
        return { ok: false as const, reason: "failed" as const };
      }
    }),
  chat: base
    .input(
      z.object({
        ...identity,
        npcId,
        brief: briefSchema,
        history: z
          .array(z.object({ role: z.enum(["user", "npc"]), text: z.string().max(80) }))
          .max(6),
        message: z.string().min(1).max(AI_LIMITS.messageMax),
        last: z.boolean(),
      }),
    )
    .handler(async ({ input, context }) => {
      const config = llmConfig(context.env);
      if (!config) return { ok: false as const, reason: "not_configured" as const };
      try {
        if (!(await allowAi(context.db, input.clientId, "chat")))
          return { ok: false as const, reason: "limited" as const };
        const npc = NPCS[input.npcId];
        const messages: Message[] = [
          {
            role: "system",
            content: fillPrompt(CHAT_SYSTEM, {
              NPC_NAME: npc.name,
              PERSONA: npc.persona,
              PLAYER: input.brief.name,
              BRIEF: JSON.stringify(input.brief),
            }),
          },
          ...input.history.map((message): Message => ({
            role: message.role === "npc" ? "assistant" : "user",
            content: message.text,
          })),
          { role: "user", content: `${input.last ? "【最后一轮】" : ""}${input.message}` },
        ];
        const result = chatSchema.parse(
          await (context.llm ?? llm).json({
            config,
            messages,
            signal: AbortSignal.timeout(12_000),
          }),
        );
        if (input.last && !result.verdict) return { ok: false as const, reason: "failed" as const };
        return {
          ok: true as const,
          reply: result.reply,
          ...(input.last ? { verdict: result.verdict } : {}),
        };
      } catch {
        return { ok: false as const, reason: "failed" as const };
      }
    }),
  bio: base
    .input(z.object({ ...identity, dossier: bioSchema }))
    .output(eventIterator(z.string()))
    .handler(async function* ({ input, context }) {
      const config = llmConfig(context.env);
      if (!config) return;
      try {
        if (!(await allowAi(context.db, input.clientId, "bio"))) return;
        yield* (context.llm ?? llm).stream({
          config,
          signal: AbortSignal.timeout(30_000),
          messages: [
            { role: "system", content: BIO_SYSTEM },
            { role: "user", content: JSON.stringify(input.dossier) },
          ],
        });
      } catch {
        // Partial biographies are allowed; provider failures end the event iterator.
      }
    }),
};
