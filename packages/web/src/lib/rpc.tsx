import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { createTanstackQueryUtils, type RouterUtils } from "@orpc/tanstack-query";
import type { router, RouterClient } from "@relife/server";

export type Client = RouterClient<typeof router>;
export type Rpc = RouterUtils<Client>;

export interface RpcContext {
  rpc: Rpc;
  client: Client;
}

export function createRpc(): RpcContext {
  const link = new RPCLink({
    url: "/functions/v1/app",
  });

  const client: Client = createORPCClient(link);

  return { rpc: createTanstackQueryUtils(client), client };
}

export const api = createRpc();
