import { os } from "@orpc/server";

export default {
  get: os.handler(() => ({ status: "healthy" })),
};
