import { os } from "@orpc/server";

import type { Db } from "./lib/db.ts";
import type { Llm } from "./lib/llm.ts";

export const base = os.$context<{
  db: Db;
  env: (name: string) => string | undefined;
  llm?: Llm;
}>();
