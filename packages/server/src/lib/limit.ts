import { AI_LIMITS } from "../shared.ts";
import { bump, dayAt, type Db } from "./db.ts";

export type AiKind = "semester" | "chat" | "bio";

export function usageKey(clientId: string, kind: AiKind, day = dayAt()): string {
  return `${day}:${kind}:${clientId}`;
}

export function globalUsageKey(day = dayAt()): string {
  return `${day}:global`;
}

export async function allowAi(db: Db, clientId: string, kind: AiKind): Promise<boolean> {
  const day = dayAt();
  const personal = await bump(db, "ai_usage", usageKey(clientId, kind, day));
  if (personal === null || personal > AI_LIMITS.daily[kind]) return false;
  const global = await bump(db, "ai_usage", globalUsageKey(day));
  return global !== null && global <= AI_LIMITS.daily.global;
}
