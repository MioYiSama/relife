import { useMeta } from "@/store/meta";

import { shanghaiDate } from "./date";
import { api } from "./rpc";
import { statsPayload } from "./stats-queue";

type SubmitResult = Awaited<ReturnType<typeof api.client.stats.submit>>;
let flight: Promise<Map<string, SubmitResult>> | null = null;

/** Retry each live pending entry once; overlapping mounts join the same drain. */
export function flushStats(): Promise<Map<string, SubmitResult>> {
  if (flight) return flight;
  flight = Promise.resolve()
    .then(async () => {
      const results = new Map<string, SubmitResult>();
      const attempted = new Set<string>();
      while (true) {
        const meta = useMeta.getState();
        const entry = meta.pendingStats.find((pending) => !attempted.has(pending.runId));
        if (!entry) break;
        attempted.add(entry.runId);
        try {
          const result = await api.client.stats.submit(
            statsPayload(entry, meta.clientId, shanghaiDate()),
          );
          results.set(entry.runId, result);
          useMeta.getState().removePendingStats(entry.runId);
        } catch {
          /* Keep offline submissions for the next ending or startup. */
        }
      }
      return results;
    })
    .finally(() => {
      flight = null;
    });
  return flight;
}
