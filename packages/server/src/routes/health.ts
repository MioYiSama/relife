import { z } from "zod";

import { base } from "../base.ts";

export default {
  get: base.input(z.object({}).optional()).handler(() => ({ status: "healthy" })),
};
