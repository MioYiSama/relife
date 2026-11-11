import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { router, RouterClient } from "@relife/server";

type Client = RouterClient<typeof router>;

export interface RpcContext {
  client: Client;
}

const link = new RPCLink({ url: "/functions/v1/app" });
const client: Client = createORPCClient(link);

export const api: RpcContext = { client };
