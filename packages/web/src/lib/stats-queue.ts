import type { EndingId } from "@/game/types";

export interface PendingStats {
  runId: string;
  endingId: EndingId;
  daily: boolean;
  date: string;
}

export const PENDING_STATS_CAP = 20;

/** Saved entries stay in recording order; duplicate IDs retain their original eligibility. */
export function normalizePendingStats(value: unknown): PendingStats[] {
  if (!Array.isArray(value)) return [];
  const entries: PendingStats[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (
      !item ||
      typeof item !== "object" ||
      typeof item.runId !== "string" ||
      !item.runId ||
      typeof item.endingId !== "string" ||
      !/^[a-z0-9_]{2,40}$/.test(item.endingId) ||
      typeof item.daily !== "boolean" ||
      typeof item.date !== "string" ||
      !/^\d{8}$/.test(item.date) ||
      seen.has(item.runId)
    )
      continue;
    seen.add(item.runId);
    entries.push({
      runId: item.runId,
      endingId: item.endingId as EndingId,
      daily: item.daily,
      date: item.date,
    });
  }
  return entries.slice(-PENDING_STATS_CAP);
}

export function enqueuePendingStats(queue: PendingStats[], entry: PendingStats): PendingStats[] {
  if (queue.some((pending) => pending.runId === entry.runId)) return queue;
  return [...queue, entry].slice(-PENDING_STATS_CAP);
}

export function removePendingStats(queue: PendingStats[], runId: string): PendingStats[] {
  return queue.filter((entry) => entry.runId !== runId);
}

export function statsPayload(entry: PendingStats, clientId: string, today: string) {
  return {
    runId: entry.runId,
    clientId,
    endingId: entry.endingId,
    daily: entry.daily && entry.date === today,
  };
}
