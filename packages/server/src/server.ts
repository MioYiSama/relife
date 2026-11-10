import { RPCHandler } from "@orpc/server/fetch";

import type { Db } from "./lib/db.ts";
import type { Llm } from "./lib/llm.ts";
import router from "./routes/index.ts";

export { supabaseDb } from "./lib/db.ts";

const handler = new RPCHandler(router, { plugins: [] });

// Qoder Sites forwards `/functions/v1/app` as `[/functions/v1]/app-d<hex>`.
const FUNCTION_PREFIX = /^(?:\/functions\/v1)?\/app(?:-d[0-9a-f]{32})?(?=\/|$)/;

type Dependencies = { db: Db; env?: (name: string) => string | undefined; llm?: Llm };

export async function handle(request: Request, deps: Dependencies): Promise<Response> {
  const prefix = FUNCTION_PREFIX.exec(new URL(request.url).pathname)?.[0] as
    | `/${string}`
    | undefined;
  const { response } = await handler.handle(request, {
    prefix,
    context: { db: deps.db, env: deps.env ?? ((name) => Deno.env.get(name)), llm: deps.llm },
  });
  return response ?? new Response(null, { status: 404 });
}

export function serve(deps: Dependencies) {
  return Deno.serve((request) => handle(request, deps));
}
