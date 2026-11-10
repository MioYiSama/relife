import { create } from "zustand";

import { newRun, reduce } from "@/game/engine";
import type { Action, RunState } from "@/game/types";

import { useMeta } from "./meta";
import { readRun, removeStored, RUN_KEY, writeRun } from "./persist";

export interface GameStore {
  run: RunState | null;
  dispatch(action: Action): void;
  start(seed: string, daily?: boolean): void;
  abandon(): void;
}

export const useGame = create<GameStore>((set, get) => ({
  run: readRun(),
  dispatch: (action) => {
    const current = get().run;
    if (!current) return;
    const run = reduce(current, action);
    set({ run });
    writeRun(run);
  },
  start: (seed, daily = false) => {
    const meta = useMeta.getState();
    const run = newRun(
      seed,
      {
        runs: meta.runs,
        lastRun: meta.lastRun,
        legacy: meta.legacy,
        regretsResolved: meta.regretsResolved,
      },
      { daily, runId: crypto.randomUUID(), aiEnabled: meta.settings.ai },
    );
    set({ run });
    writeRun(run);
  },
  abandon: () => {
    removeStored(RUN_KEY);
    set({ run: null });
  },
}));
