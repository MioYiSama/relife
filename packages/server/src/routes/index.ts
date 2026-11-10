import { os } from "@orpc/server";

export default {
  health: os.lazy(() => import("./health.ts")),
  stats: os.lazy(() => import("./stats.ts")),
  desk: os.lazy(() => import("./desk.ts")),
  ai: os.lazy(() => import("./ai.ts")),
};
