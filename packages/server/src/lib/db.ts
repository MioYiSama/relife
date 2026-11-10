export type Row = Record<string, unknown>;
export type DbResult = { data: Row[] | null; error: unknown | null };

export interface Query extends PromiseLike<DbResult> {
  select(columns?: string): Query;
  eq(column: string, value: unknown): Query;
  order(column: string, options: { ascending: boolean }): Query;
  limit(count: number): Query;
}

export interface Db {
  from(table: string): {
    select(columns?: string): Query;
    insertIfAbsent(row: Row, options: { onConflict: string }): Query;
    update(row: Row): Query;
  };
}

// Runtime supabase-js is injected by the deploy entry, never bundled here.
export interface SupabaseClient {
  from(table: string): {
    select(columns?: string): Query;
    upsert(row: Row, options: { onConflict: string; ignoreDuplicates: boolean }): Query;
    update(row: Row): Query;
  };
}

export function supabaseDb(client: SupabaseClient): Db {
  return {
    from(table) {
      const query = client.from(table);
      return {
        select: (columns) => query.select(columns),
        insertIfAbsent: (row, options) => query.upsert(row, { ...options, ignoreDuplicates: true }),
        update: (row) => query.update(row),
      };
    },
  };
}

export function rows(result: DbResult): Row[] {
  if (result.error) throw new Error("Database request failed");
  return result.data ?? [];
}

export function dayAt(now = Date.now()): string {
  return new Date(now + 8 * 60 * 60 * 1000).toISOString().slice(0, 10).replaceAll("-", "");
}

export async function bump(
  db: Db,
  table: "ending_stats" | "ai_usage",
  key: string,
  extra: Row = {},
): Promise<number | null> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const [found] = rows(await db.from(table).select("key,count").eq("key", key).limit(1));
    if (!found) {
      const inserted = rows(
        await db
          .from(table)
          .insertIfAbsent({ ...extra, key, count: 1 }, { onConflict: "key" })
          .select("count"),
      );
      if (inserted.length) return 1;
    } else {
      const count = Number(found.count);
      const updated = rows(
        await db
          .from(table)
          .update({ count: count + 1 })
          .eq("key", key)
          .eq("count", count)
          .select("count"),
      );
      if (updated.length) return count + 1;
    }
  }
  return null;
}
