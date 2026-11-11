import { createRouterClient } from "@orpc/server";
import { describe, expect, test } from "vite-plus/test";

import { createMemoryDb } from "../lib/db.memory.ts";
import router from "../routes/index.ts";
import { handle } from "../server.ts";
import { DESK_TEMPLATE_SLOTS } from "../shared.ts";

const runId = "a1111111-1111-4111-8111-111111111111";
const clientId = "b1111111-1111-4111-8111-111111111111";
function setup() {
  const db = createMemoryDb();
  return { db, client: createRouterClient(router, { context: { db, env: () => undefined } }) };
}

describe("stats", () => {
  test.each(["_total", "__proto__", "constructor", "unknown_ending"])(
    "rejects ending %s without writing runs or statistics",
    async (endingId) => {
      const { client, db } = setup();
      await expect(
        client.stats.submit({ runId, clientId, endingId: endingId as never, daily: true }),
      ).rejects.toMatchObject({ code: "BAD_REQUEST" });
      expect(db.tables.get("runs")).toBeUndefined();
      expect(db.tables.get("ending_stats")).toBeUndefined();
    },
  );

  test("duplicate run submission only counts once, including daily", async () => {
    const { client, db } = setup();
    const input = { runId, clientId, endingId: "ordinary" as const, daily: true };
    expect(await client.stats.submit(input)).toEqual({
      all: { ordinary: 1, _total: 1 },
      daily: { ordinary: 1, _total: 1 },
    });
    expect(await client.stats.submit(input)).toEqual({
      all: { ordinary: 1, _total: 1 },
      daily: { ordinary: 1, _total: 1 },
    });
    expect(await client.stats.get({ scope: "all" })).toEqual({ ordinary: 1, _total: 1 });
    expect(await client.stats.get({ scope: "daily" })).toEqual({ ordinary: 1, _total: 1 });
    expect(db.tables.get("runs")).toHaveLength(1);
  });

  test("non-daily runs do not enter daily counts", async () => {
    const { client } = setup();
    expect(
      await client.stats.submit({ runId, clientId, endingId: "ordinary", daily: false }),
    ).toEqual({ all: { ordinary: 1, _total: 1 }, daily: null });
    expect(await client.stats.get({ scope: "daily" })).toEqual({});
  });
});

describe("desk", () => {
  const input = {
    runId,
    templateId: 0,
    words: [0, 29],
    majorId: "cs" as const,
    endingId: "ordinary" as const,
  };
  test("post is idempotent, sample maps fields and removes duplicates, like increments", async () => {
    const { client, db } = setup();
    expect(await client.desk.post(input)).toEqual({ ok: true });
    await client.desk.post(input);
    expect(db.tables.get("desk_messages")).toHaveLength(1);
    expect(await client.desk.sample({})).toEqual([
      {
        id: runId,
        templateId: 0,
        words: [0, 29],
        majorId: "cs",
        endingId: "ordinary",
        likes: 0,
      },
    ]);
    expect(await client.desk.like({ id: runId })).toEqual({ likes: 1 });
    expect(await client.desk.like({ id: runId })).toEqual({ likes: 2 });
  });

  test.each([
    { templateId: -1 },
    { templateId: DESK_TEMPLATE_SLOTS.length },
    { templateId: 1.5 },
    { words: [-1] },
    { words: [64] },
    { words: [0.5] },
    { words: [] },
    { words: [0, 1, 2] },
    { templateId: 0, words: [0] },
    { templateId: 3, words: [0, 0] },
    { templateId: 5, words: [8, 0] },
    { templateId: 0, words: [30, 0] },
    { templateId: 0, words: [0, 30] },
    { templateId: 3, words: [30] },
    { templateId: 5, words: [7, 30] },
    { templateId: 0, words: [-1, 0] },
    { templateId: 0, words: [0, -1] },
    { templateId: 0, words: [0.5, 0] },
    { templateId: 0, words: [0, 0.5] },
    { templateId: 0, words: [Number.NaN, 0] },
    { templateId: 0, words: [0, Number.POSITIVE_INFINITY] },
  ])("rejects out-of-bounds desk input %j", async (invalid) => {
    const { client, db } = setup();
    await expect(client.desk.post({ ...input, ...invalid })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
    expect(db.tables.get("desk_messages")).toBeUndefined();
  });
});

describe("desk contract boundaries", () => {
  test.each(["unknown_major", "_total", "__proto__", "constructor"])(
    "rejects major %s without inserting a note",
    async (majorId) => {
      const { client, db } = setup();
      await expect(
        client.desk.post({
          runId,
          templateId: 0,
          words: [0, 29],
          majorId: majorId as never,
          endingId: "ordinary",
        }),
      ).rejects.toMatchObject({ code: "BAD_REQUEST" });
      expect(db.tables.get("desk_messages")).toBeUndefined();
    },
  );

  test.each(["unknown_ending", "_total", "__proto__", "constructor"])(
    "rejects ending %s without inserting a note",
    async (endingId) => {
      const { client, db } = setup();
      await expect(
        client.desk.post({
          runId,
          templateId: 0,
          words: [0, 29],
          majorId: "cs",
          endingId: endingId as never,
        }),
      ).rejects.toMatchObject({ code: "BAD_REQUEST" });
      expect(db.tables.get("desk_messages")).toBeUndefined();
    },
  );

  test.each([
    ...DESK_TEMPLATE_SLOTS.map((slots, templateId) => ({
      templateId,
      words: slots.map(() => 0),
    })),
    { templateId: 0, words: [0, 29] },
    { templateId: 5, words: [7, 29] },
  ])("accepts valid template and word boundaries %j", async ({ templateId, words }) => {
    const { client, db } = setup();
    expect(
      await client.desk.post({ runId, templateId, words, majorId: "cs", endingId: "ordinary" }),
    ).toEqual({ ok: true });
    expect(db.tables.get("desk_messages")).toHaveLength(1);
    expect(await client.desk.sample({})).toEqual([
      { id: runId, templateId, words, majorId: "cs", endingId: "ordinary", likes: 0 },
    ]);
  });
});

describe("RPC HTTP transport", () => {
  test.each([
    "/functions/v1/app/health/get",
    "/app/health/get",
    "/functions/v1/app-d0123456789abcdef0123456789abcdef/health/get",
  ])("serves health through %s", async (path) => {
    const response = await handle(
      new Request(`http://localhost${path}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ json: {} }),
      }),
      { db: createMemoryDb(), env: () => undefined },
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ json: { status: "healthy" } });
  });
});
