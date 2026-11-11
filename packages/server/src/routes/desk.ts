import { z } from "zod";

import { base } from "../base.ts";
import { rows } from "../lib/db.ts";
import { DESK_TEMPLATE_SLOTS, DESK_WORD_COUNTS, ENDING_IDS, MAJOR_IDS } from "../shared.ts";

export default {
  sample: base.input(z.object({})).handler(async ({ context: { db } }) => {
    const columns = "id,template_id,words,major_id,ending_id,likes";
    const [latest, bucket] = await Promise.all([
      db.from("desk_messages").select(columns).order("created_at", { ascending: false }).limit(12),
      db
        .from("desk_messages")
        .select(columns)
        .eq("bucket", Math.floor(Math.random() * 16))
        .order("created_at", { ascending: false })
        .limit(12),
    ]);
    const unique = new Map([...rows(latest), ...rows(bucket)].map((row) => [String(row.id), row]));
    const result = [...unique.values()].map((row) => ({
      id: String(row.id),
      templateId: Number(row.template_id),
      words: String(row.words).split(",").map(Number),
      majorId: String(row.major_id),
      endingId: String(row.ending_id),
      likes: Number(row.likes),
    }));
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j]!, result[i]!];
    }
    return result;
  }),
  post: base
    .input(
      z
        .object({
          runId: z.uuid(),
          templateId: z
            .int()
            .min(0)
            .max(DESK_TEMPLATE_SLOTS.length - 1),
          words: z.array(z.int().min(0)).min(1).max(2),
          majorId: z.enum(MAJOR_IDS),
          endingId: z.enum(ENDING_IDS),
        })
        .refine(({ templateId, words }) => {
          const slots = DESK_TEMPLATE_SLOTS[templateId];
          return (
            slots !== undefined &&
            words.length === slots.length &&
            slots.every((kind, slot) => {
              const index = words[slot];
              return index !== undefined && index < DESK_WORD_COUNTS[kind];
            })
          );
        }),
    )
    .handler(async ({ input, context: { db } }) => {
      rows(
        await db
          .from("desk_messages")
          .insertIfAbsent(
            {
              id: input.runId,
              bucket: Math.floor(Math.random() * 16),
              template_id: input.templateId,
              words: input.words.join(","),
              major_id: input.majorId,
              ending_id: input.endingId,
              likes: 0,
            },
            { onConflict: "id" },
          )
          .select("id"),
      );
      return { ok: true as const };
    }),
  like: base.input(z.object({ id: z.uuid() })).handler(async ({ input, context: { db } }) => {
    let likes = 0;
    for (let attempt = 0; attempt < 3; attempt++) {
      const [row] = rows(
        await db.from("desk_messages").select("likes").eq("id", input.id).limit(1),
      );
      if (!row) break;
      likes = Number(row.likes);
      const changed = rows(
        await db
          .from("desk_messages")
          .update({ likes: likes + 1 })
          .eq("id", input.id)
          .eq("likes", likes)
          .select("likes"),
      );
      if (changed.length) return { likes: likes + 1 };
    }
    return { likes };
  }),
};
