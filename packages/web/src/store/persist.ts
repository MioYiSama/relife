import { mutatorFor } from "@/content/mutators";
import { createShopItems } from "@/game/shop";
import type { RunState } from "@/game/types";
import { validRun } from "@/game/validate";

export const RUN_KEY = "relife.run.v1";
export const META_KEY = "relife.meta.v1";
export const STORAGE_VERSION = 1;

export function readStored(key: string): unknown {
  try {
    const value = localStorage.getItem(key);
    return value === null ? null : JSON.parse(value);
  } catch {
    return null;
  }
}

/** Storage can be unavailable in private mode or full; the live run remains usable. */
export function writeStored(key: string, value: object, version = STORAGE_VERSION): boolean {
  try {
    localStorage.setItem(key, JSON.stringify({ ...value, v: version }));
    return true;
  } catch {
    return false;
  }
}

export function removeStored(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    /* Browser storage is optional. */
  }
}

function normalizeItems(run: RunState): void {
  run.items ??= [];
  if (run.breakState) run.breakState.shopItems ??= createShopItems(run);
  if (run.event?.rerollBase) normalizeItems(run.event.rerollBase);
}

function normalizePromise(run: RunState): void {
  run.promise ??= null;
  run.flags.promise_active = run.promise !== null;
  if (run.event?.rerollBase) normalizePromise(run.event.rerollBase);
}

function normalizeGoals(run: RunState): void {
  run.goal ??= null;
  for (const key of ["goal_night_cards", "goal_card_spent", "goals_kept", "goals_missed"])
    run.counters[key] ??= 0;
  if (run.finals?.result) run.finals.result.goal ??= null;
  if (run.event?.rerollBase) normalizeGoals(run.event.rerollBase);
}

function normalizeMarks(run: RunState): void {
  run.marks ??= [];
  if (run.event?.rerollBase) normalizeMarks(run.event.rerollBase);
}

function normalizeMutator(run: RunState): void {
  if (!Object.hasOwn(run, "mutator")) run.mutator = run.daily ? mutatorFor(run.seed) : null;
  if (run.event?.rerollBase) normalizeMutator(run.event.rerollBase);
}

export function readRun(): RunState | null {
  const value = readStored(RUN_KEY);
  if (!value || typeof value !== "object" || !("v" in value) || value.v !== STORAGE_VERSION) {
    if (value) removeStored(RUN_KEY);
    return null;
  }
  const run = value as RunState;
  if (
    typeof run.seed !== "string" ||
    typeof run.runId !== "string" ||
    !run.rng ||
    !run.board ||
    !Array.isArray(run.hand) ||
    !validRun(run)
  ) {
    removeStored(RUN_KEY);
    return null;
  }
  normalizePromise(run);
  normalizeItems(run);
  normalizeGoals(run);
  normalizeMutator(run);
  normalizeMarks(run);
  return run;
}

export function writeRun(run: RunState): boolean {
  return writeStored(RUN_KEY, run);
}
