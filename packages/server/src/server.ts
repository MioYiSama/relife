import { RPCHandler } from "@orpc/server/fetch";

import router from "./routes";

const handler = new RPCHandler(router, {
  plugins: [],
});

// Qoder Sites forwards `/functions/v1/app` as `[/functions/v1]/app-d<hex>`.
const FUNCTION_PREFIX = /^(?:\/functions\/v1)?\/app(?:-d[0-9a-f]{32})?(?=\/|$)/;

Deno.serve(async (request) => {
  const prefix = FUNCTION_PREFIX.exec(new URL(request.url).pathname)?.[0] as `/${string}`;
  const { response } = await handler.handle(request, { prefix });

  return response ?? new Response(null, { status: 404 });
});
