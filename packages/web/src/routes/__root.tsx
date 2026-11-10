import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Outlet, createRootRouteWithContext } from "@tanstack/react-router";
import { MotionConfig } from "motion/react";
import { useEffect } from "react";

import type { RpcContext } from "@/lib/rpc";
import { initSfx } from "@/lib/sfx";

export const Route = createRootRouteWithContext<RpcContext>()({
  component: Root,
});

const queryClient = new QueryClient();

function Root() {
  useEffect(initSfx, []);
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <Outlet />
      </QueryClientProvider>
    </MotionConfig>
  );
}
