import { createRouterClient } from "@orpc/server";
import { describe, expect, test } from "vite-plus/test";

import { createMemoryDb } from "../lib/db.memory.ts";
import router from "../routes/index.ts";
import { handle } from "../server.ts";

const runId = "a1111111-1111-4111-8111-111111111111";
const clientId = "b1111111-1111-4111-8111-111111111111";
function setup() {
  const db = createMemoryDb();
  return { db, client: createRouterClient(router, { context: { db, env: () => undefined } }) };
}

describe("stats", () => {
  test("duplicate run submission only counts once, including daily", async () => {
    const { client, db } = setup();
    const input = { runId, clientId, endingId: "ordinary", daily: true };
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
  const input = { runId, templateId: 0, words: [0, 63], majorId: "cs", endingId: "ordinary" };
  test("post is idempotent, sample maps fields and removes duplicates, like increments", async () => {
    const { client, db } = setup();
    expect(await client.desk.post(input)).toEqual({ ok: true });
    await client.desk.post(input);
    expect(db.tables.get("desk_messages")).toHaveLength(1);
    expect(await client.desk.sample({})).toEqual([
      {
        id: runId,
        templateId: 0,
        words: [0, 63],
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
    { templateId: 12 },
    { templateId: 1.5 },
    { words: [-1] },
    { words: [64] },
    { words: [0.5] },
    { words: [] },
    { words: [0, 1, 2] },
  ])("rejects out-of-bounds desk input %j", async (invalid) => {
    const { client, db } = setup();
    await expect(client.desk.post({ ...input, ...invalid })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
    expect(db.tables.get("desk_messages")).toBeUndefined();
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
