import type { Db, DbResult, Query, Row } from "./db.ts";

export interface MemoryDb extends Db {
  tables: Map<string, Row[]>;
}

export function createMemoryDb(): MemoryDb {
  const tables = new Map<string, Row[]>();
  return {
    tables,
    from(table) {
      const records = tables.get(table) ?? [];
      tables.set(table, records);
      function query(
        operation: "select" | "insert" | "update",
        values: Row = {},
        conflict = "",
      ): Query {
        let columns = "*";
        const predicates: [string, unknown][] = [];
        let sort: { column: string; ascending: boolean } | undefined;
        let maximum = Infinity;
        let execution: Promise<DbResult> | undefined;
        const q: Query = {
          select(value = "*") {
            columns = value;
            return q;
          },
          eq(column, value) {
            predicates.push([column, value]);
            return q;
          },
          order(column, options) {
            sort = { column, ...options };
            return q;
          },
          limit(count) {
            maximum = count;
            return q;
          },
          then(onfulfilled, onrejected) {
            execution ??= Promise.resolve().then(() => {
              let selected: Row[];
              if (operation === "insert") {
                if (records.some((row) => row[conflict] === values[conflict])) selected = [];
                else {
                  const row = { created_at: new Date().toISOString(), ...values };
                  records.push(row);
                  selected = [row];
                }
              } else {
                selected = records.filter((row) =>
                  predicates.every(([key, value]) => row[key] === value),
                );
                if (operation === "update") for (const row of selected) Object.assign(row, values);
              }
              if (sort) {
                const { column, ascending } = sort;
                selected.sort((a, b) => {
                  const left = a[column] as string | number;
                  const right = b[column] as string | number;
                  return (left < right ? -1 : left > right ? 1 : 0) * (ascending ? 1 : -1);
                });
              }
              const keys =
                columns === "*" ? undefined : columns.split(",").map((key) => key.trim());
              return {
                data: selected
                  .slice(0, maximum)
                  .map((row) =>
                    keys ? Object.fromEntries(keys.map((key) => [key, row[key]])) : { ...row },
                  ),
                error: null,
              };
            });
            return execution.then(onfulfilled, onrejected);
          },
        };
        return q;
      }
      return {
        select(columns = "*") {
          return query("select").select(columns);
        },
        insertIfAbsent(row, options) {
          return query("insert", row, options.onConflict);
        },
        update(row) {
          return query("update", row);
        },
      };
    },
  };
}
