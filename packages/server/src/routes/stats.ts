import { z } from "zod";

import { base } from "../base.ts";
import { bump, dayAt, rows, type Db } from "../lib/db.ts";
import { ENDING_ID_RE } from "../shared.ts";

async function counts(db: Db, scope: string): Promise<Record<string, number>> {
  const found = rows(
    await db.from("ending_stats").select("ending_id,count").eq("scope", scope).limit(200),
  );
  return Object.fromEntries(found.map((row) => [String(row.ending_id), Number(row.count)]));
}

export default {
  submit: base
    .input(
      z.object({
        runId: z.uuid(),
        clientId: z.uuid(),
        endingId: z.string().regex(ENDING_ID_RE),
        daily: z.boolean(),
      }),
    )
    .handler(async ({ input, context: { db } }) => {
      const day = dayAt();
      const inserted = rows(
        await db
          .from("runs")
          .insertIfAbsent(
            {
              id: input.runId,
              client_id: input.clientId,
              ending_id: input.endingId,
              day,
              daily: input.daily,
            },
            { onConflict: "id" },
          )
          .select("id"),
      );
      if (inserted.length) {
        for (const scope of input.daily ? ["all", `d${day}`] : ["all"]) {
          for (const ending of [input.endingId, "_total"]) {
            await bump(db, "ending_stats", `${scope}:${ending}`, { scope, ending_id: ending });
          }
        }
      }
      return {
        all: await counts(db, "all"),
        daily: input.daily ? await counts(db, `d${day}`) : null,
      };
    }),
  get: base
    .input(z.object({ scope: z.enum(["all", "daily"]) }))
    .handler(({ input, context: { db } }) =>
      counts(db, input.scope === "all" ? "all" : `d${dayAt()}`),
    ),
};
