import { createMemoryDb } from "./lib/db.memory.ts";
import { serve } from "./server.ts";
serve({ db: createMemoryDb() });
