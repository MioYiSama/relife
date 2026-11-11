import { create } from "zustand";

import { BALANCE } from "@/game/balance";
import { lastRun } from "@/game/summary";
import type {
  ComboId,
  DeskMessage,
  Dossier,
  EndingId,
  LastRun,
  LegacyPick,
  MetaSnapshot,
  RunState,
  TitleId,
} from "@/game/types";
import { shanghaiDate } from "@/lib/date";
import {
  enqueuePendingStats,
  normalizePendingStats,
  removePendingStats,
  type PendingStats,
} from "@/lib/stats-queue";

import { META_KEY, readStored, writeStored } from "./persist";

export const META_VERSION = 2;

export interface MetaData extends MetaSnapshot {
  v: typeof META_VERSION;
  legacyRunId: string | null;
  clientId: string;
  endings: Partial<Record<EndingId, number>>;
  titles: TitleId[];
  combos: ComboId[];
  deskSeen: DeskMessage[];
  deskLiked: string[];
  legacySlots: number;
  dailyDone: Record<string, EndingId>;
  settings: { sound: boolean; ai: boolean };
  recordedRunIds: string[];
  pendingStats: PendingStats[];
}

export interface MetaStore extends MetaData {
  setSettings(settings: Partial<MetaData["settings"]>): void;
  setLegacy(runId: string, legacy: LegacyPick[]): void;
  seeDesk(message: DeskMessage): void;
  likeDesk(id: string): void;
  recordRun(dossier: Dossier, state: RunState): void;
  removePendingStats(runId: string): void;
}

const EMPTY_LEGACY: LegacyPick[] = [];

export function legacyForRun(
  meta: Pick<MetaData, "legacyRunId" | "legacy">,
  runId: string,
): LegacyPick[] {
  return meta.legacyRunId === runId ? meta.legacy : EMPTY_LEGACY;
}

export function legacySlotsFor(resolved: number): number {
  return resolved >= 8 ? 3 : resolved >= 3 ? 2 : 1;
}

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const count = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
const strings = <T extends string>(value: unknown): T[] =>
  Array.isArray(value)
    ? [...new Set(value.filter((item): item is T => typeof item === "string"))]
    : [];

/** Additive migration keeps collections and settings when older metadata lacks new fields. */
export function migrateMeta(value: unknown): MetaData {
  const saved = record(value);
  const settings = record(saved.settings);
  const regretsResolved = count(saved.regretsResolved);
  const endings = Object.fromEntries(
    Object.entries(record(saved.endings)).map(([id, n]) => [id, count(n)]),
  );
  const dailyDone = Object.fromEntries(
    Object.entries(record(saved.dailyDone)).filter(([, id]) => typeof id === "string"),
  ) as Record<string, EndingId>;
  const last = record(saved.lastRun);
  const lastRun =
    typeof last.name === "string" &&
    typeof last.majorId === "string" &&
    typeof last.endingId === "string" &&
    typeof last.topCardId === "string" &&
    last.attrs &&
    last.counters &&
    last.flags
      ? (last as unknown as LastRun)
      : null;
  const legacySlots = legacySlotsFor(regretsResolved);
  const legacyRunId =
    typeof saved.legacyRunId === "string" && saved.legacyRunId.trim() ? saved.legacyRunId : null;
  const legacy =
    legacyRunId && Array.isArray(saved.legacy)
      ? saved.legacy
          .filter((pick): pick is LegacyPick => {
            const item = record(pick);
            return (
              (item.kind === "talent" && typeof item.id === "string") ||
              (item.kind === "attr" &&
                ["xueshi", "renyuan", "tipo", "linggan", "yueli"].includes(String(item.attr))) ||
              (item.kind === "money" &&
                typeof item.amount === "number" &&
                Number.isFinite(item.amount) &&
                item.amount >= 0 &&
                item.amount <= BALANCE.outcomes.legacyMoneyCap)
            );
          })
          .slice(0, legacySlots)
      : [];
  return {
    v: META_VERSION,
    legacyRunId,
    clientId:
      typeof saved.clientId === "string" && saved.clientId ? saved.clientId : crypto.randomUUID(),
    runs: count(saved.runs),
    endings,
    titles: strings<TitleId>(saved.titles),
    combos: strings<ComboId>(saved.combos),
    deskSeen: Array.isArray(saved.deskSeen)
      ? saved.deskSeen.filter(
          (item): item is DeskMessage =>
            typeof record(item).id === "string" &&
            typeof record(item).templateId === "number" &&
            Array.isArray(record(item).words),
        )
      : [],
    deskLiked: strings(saved.deskLiked),
    regretsResolved,
    legacySlots,
    legacy,
    lastRun,
    dailyDone,
    settings: {
      sound: typeof settings.sound === "boolean" ? settings.sound : true,
      ai: typeof settings.ai === "boolean" ? settings.ai : true,
    },
    recordedRunIds: strings(saved.recordedRunIds),
    pendingStats: normalizePendingStats(saved.pendingStats),
  };
}

const saved = readStored(META_KEY);
const initial = migrateMeta(saved);
if (count(record(saved).v) < META_VERSION) {
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith("relife.legacy.")) keys.push(key);
    }
    for (const key of keys) localStorage.removeItem(key);
  } catch {
    /* Browser storage is optional. */
  }
}
writeStored(META_KEY, initial, META_VERSION);

export const useMeta = create<MetaStore>((set, get) => {
  const update = (patch: Partial<MetaData>) => {
    set(patch);
    writeStored(META_KEY, get(), META_VERSION);
  };
  return {
    ...initial,
    setSettings: (settings) => update({ settings: { ...get().settings, ...settings } }),
    setLegacy: (runId, legacy) =>
      update({ legacyRunId: runId, legacy: legacy.slice(0, get().legacySlots) }),
    seeDesk: (message) => {
      const current = get().deskSeen;
      if (!current.some((item) => item.id === message.id))
        update({ deskSeen: [...current, message] });
    },
    likeDesk: (id) => {
      if (!get().deskLiked.includes(id)) update({ deskLiked: [...get().deskLiked, id] });
    },
    recordRun: (dossier, state) => {
      const meta = get();
      if (meta.recordedRunIds.includes(state.runId)) return;
      const date = shanghaiDate();
      const regretsResolved =
        meta.regretsResolved + dossier.regrets.filter((regret) => regret.done).length;
      const dailyDate =
        dossier.daily && /^daily-\d{8}$/.test(dossier.seed) ? dossier.seed.slice(6) : null;
      const firstDaily = dailyDate !== null && dailyDate === date && !meta.dailyDone[dailyDate];
      update({
        runs: meta.runs + 1,
        endings: { ...meta.endings, [dossier.endingId]: (meta.endings[dossier.endingId] ?? 0) + 1 },
        titles: [...new Set([...meta.titles, ...dossier.titles])],
        combos: [...new Set([...meta.combos, ...dossier.combos])],
        regretsResolved,
        legacySlots: legacySlotsFor(regretsResolved),
        legacy: [],
        legacyRunId: null,
        lastRun: lastRun(state, dossier),
        dailyDone:
          dailyDate && !meta.dailyDone[dailyDate]
            ? { ...meta.dailyDone, [dailyDate]: dossier.endingId }
            : meta.dailyDone,
        recordedRunIds: [...meta.recordedRunIds, state.runId],
        pendingStats: enqueuePendingStats(meta.pendingStats, {
          runId: state.runId,
          endingId: dossier.endingId,
          daily: firstDaily,
          date,
        }),
      });
    },
    removePendingStats: (runId) =>
      update({ pendingStats: removePendingStats(get().pendingStats, runId) }),
  };
});
