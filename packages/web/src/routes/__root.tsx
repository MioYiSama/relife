import { Outlet, createRootRouteWithContext } from "@tanstack/react-router";
import { MotionConfig } from "motion/react";
import { useEffect } from "react";

import type { RpcContext } from "@/lib/rpc";
import { initSfx } from "@/lib/sfx";
import { flushStats } from "@/lib/stats";
import { RecoveryError } from "@/ui/RecoveryError";

export const Route = createRootRouteWithContext<RpcContext>()({
  component: Root,
  errorComponent: RecoveryError,
});

function Root() {
  useEffect(initSfx, []);
  useEffect(() => {
    void flushStats().catch(() => {
      /* Startup remains usable without statistics. */
    });
  }, []);
  return (
    <MotionConfig reducedMotion="user">
      <Outlet />
    </MotionConfig>
  );
}
