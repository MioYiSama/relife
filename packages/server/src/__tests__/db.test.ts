import { describe, expect, test } from "vite-plus/test";

import { createMemoryDb } from "../lib/db.memory.ts";
import { bump, dayAt, rows, supabaseDb, type Db } from "../lib/db.ts";

describe("database query contract", () => {
  test("bump creates its first row, then increments it", async () => {
    const db = createMemoryDb();
    expect(
      await bump(db, "ending_stats", "all:ordinary", { scope: "all", ending_id: "ordinary" }),
    ).toBe(1);
    expect(await bump(db, "ending_stats", "all:ordinary")).toBe(2);
    expect(
      rows(await db.from("ending_stats").select("scope,count").eq("key", "all:ordinary")),
    ).toEqual([{ scope: "all", count: 2 }]);
  });

  test("bump retries an insert conflict", async () => {
    const db = createMemoryDb();
    const counts = await Promise.all([bump(db, "ai_usage", "race"), bump(db, "ai_usage", "race")]);
    expect(counts.sort()).toEqual([1, 2]);
    expect(db.tables.get("ai_usage")).toHaveLength(1);
  });

  test("bump retries a predicate conflict against the current count", async () => {
    const memory = createMemoryDb();
    await bump(memory, "ai_usage", "race");
    let conflict = true;
    const db: Db = {
      from(table) {
        const source = memory.from(table);
        return {
          ...source,
          update(row) {
            if (conflict) {
              memory.tables.get(table)![0]!.count = 5;
              conflict = false;
            }
            return source.update(row);
          },
        };
      },
    };
    expect(await bump(db, "ai_usage", "race")).toBe(6);
  });

  test("bump gives up after four failed conditional writes", async () => {
    const memory = createMemoryDb();
    await bump(memory, "ai_usage", "race");
    let attempts = 0;
    const db: Db = {
      from(table) {
        const source = memory.from(table);
        return {
          ...source,
          update(row) {
            attempts++;
            memory.tables.get(table)![0]!.count = attempts + 1;
            return source.update(row);
          },
        };
      },
    };
    expect(await bump(db, "ai_usage", "race")).toBeNull();
    expect(attempts).toBe(4);
  });

  test("memory select snapshots, conflict-ignore, multi-predicate updates and ordering", async () => {
    const db = createMemoryDb();
    await db.from("items").insertIfAbsent({ id: "a", count: 1 }, { onConflict: "id" });
    expect(
      rows(await db.from("items").insertIfAbsent({ id: "a", count: 9 }, { onConflict: "id" })),
    ).toEqual([]);
    const old = rows(await db.from("items").select("count"));
    expect(
      rows(await db.from("items").update({ count: 2 }).eq("id", "a").eq("count", 9).select()),
    ).toEqual([]);
    await db.from("items").update({ count: 3 }).eq("id", "a").eq("count", 1).select();
    expect(old).toEqual([{ count: 1 }]);
    await db.from("items").insertIfAbsent({ id: "b", count: 2 }, { onConflict: "id" });
    expect(
      rows(await db.from("items").select("id").order("count", { ascending: false }).limit(1)),
    ).toEqual([{ id: "a" }]);
  });

  test("Supabase adapter maps conflict-ignore inserts and conditional updates", async () => {
    const memory = createMemoryDb();
    let options: unknown;
    const db = supabaseDb({
      from(table) {
        const source = memory.from(table);
        return {
          select: source.select,
          update: source.update,
          upsert(row, input) {
            options = input;
            return source.insertIfAbsent(row, input);
          },
        };
      },
    });
    expect(await bump(db, "ai_usage", "key")).toBe(1);
    expect(options).toEqual({ onConflict: "key", ignoreDuplicates: true });
    expect(await bump(db, "ai_usage", "key")).toBe(2);
  });

  test("day boundary is UTC+8", () => {
    expect(dayAt(Date.parse("2026-11-10T15:59:59Z"))).toBe("20261110");
    expect(dayAt(Date.parse("2026-11-10T16:00:00Z"))).toBe("20261111");
  });
});
