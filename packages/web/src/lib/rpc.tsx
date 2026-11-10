import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { createTanstackQueryUtils, type RouterUtils } from "@orpc/tanstack-query";
import type { router, RouterClient } from "@relife/server";

type Client = RouterClient<typeof router>;
type Rpc = RouterUtils<Client>;

export interface RpcContext {
  rpc: Rpc;
}

export function createRpc(): Rpc {
  const link = new RPCLink({
    url: "/functions/v1/app",
  });

  const client: Client = createORPCClient(link);

  const rpc = createTanstackQueryUtils(client);

  return rpc;
}
