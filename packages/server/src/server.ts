import { RPCHandler } from "@orpc/server/fetch";

import router from "./routes";

const handler = new RPCHandler(router, {
  plugins: [],
});

Deno.serve(async (request) => {
  const { response, matched } = await handler.handle(request, {
    prefix: "/rpc",
  });

  if (matched) return response;

  return new Response(null, { status: 404 });
});
