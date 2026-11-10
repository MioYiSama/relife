import { os } from "@orpc/server";

export default {
  health: os.lazy(() => import("./health")),
};
