// The legacy database runtime resolves this dependency directly in Deno.
// @ts-expect-error npm: specifiers are resolved by Deno at deployment time
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

// @ts-expect-error platform reference adapter is plain JavaScript
import { serveSite } from "./adapter.mjs";
import { handle, supabaseDb } from "./server.js";

Deno.serve(
  serveSite(
    ({ request, supabase }: { request: Request; supabase: Parameters<typeof supabaseDb>[0] }) =>
      handle(request, { db: supabaseDb(supabase) }),
    { createClient, env: (name: string) => Deno.env.get(name) },
  ),
);
