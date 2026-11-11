import { afterEach, expect, test, vi } from "vite-plus/test";

import type { Policy } from "../bot";
import type * as EngineModule from "../engine";
import type { MetaSnapshot, Phase, RunState } from "../types";

const checkpoints = vi.hoisted(() => ({
  enabled: false,
  transitions: [] as { from: Phase; to: Phase }[],
  trace: null as { phase: Phase; state: string }[] | null,
}));

vi.mock("../engine", async (importOriginal) => {
  const actual = await importOriginal<typeof EngineModule>();
  return {
    ...actual,
    reduce: (...args: Parameters<typeof actual.reduce>): RunState => {
      const [state] = args;
      const next = actual.reduce(...args);
      if (next.phase !== state.phase) {
        if (checkpoints.trace) {
          checkpoints.trace.push({ phase: next.phase, state: JSON.stringify(next) });
        }
        if (checkpoints.enabled) {
          checkpoints.transitions.push({ from: state.phase, to: next.phase });
          return JSON.parse(JSON.stringify(next)) as RunState;
        }
      }
      return next;
    },
  };
});

import { playUntil } from "../bot";
import { newRun } from "../engine";

const META: MetaSnapshot = { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 };
const POLICIES: Policy[] = ["random", "grinder", "slacker"];
const CASES = Array.from({ length: 6 }, (_, index) => `resume-${index}`).flatMap((seed) =>
  POLICIES.map((policy) => ({ seed, policy })),
);

afterEach(() => {
  checkpoints.enabled = false;
  checkpoints.transitions = [];
  checkpoints.trace = null;
});

test.each(CASES)("phase-boundary JSON resume: $seed / $policy", ({ seed, policy }) => {
  const options = { runId: `run-${seed}-${policy}`, daily: false, aiEnabled: false };
  checkpoints.enabled = false;
  const uninterrupted = playUntil(newRun(seed, META, options), policy, "ending");
  checkpoints.enabled = true;
  const resumed = playUntil(newRun(seed, META, options), policy, "ending");
  const lastPhase = checkpoints.transitions.at(-1)?.to ?? "none";
  const context = `seed=${seed} policy=${policy} last checkpoint=${lastPhase}`;

  expect(uninterrupted.phase, context).toBe("ending");
  expect(resumed.phase, context).toBe("ending");
  expect(uninterrupted.dossier, context).not.toBeNull();
  expect(resumed.dossier, context).not.toBeNull();
  expect(checkpoints.transitions.length, context).toBeGreaterThan(0);
  expect(lastPhase, context).toBe("ending");
  try {
    expect(resumed.dossier, context).toEqual(uninterrupted.dossier);
  } catch (error) {
    // Full traces are collected only for a failed pair, never for the normal matrix.
    checkpoints.enabled = false;
    checkpoints.trace = [];
    playUntil(newRun(seed, META, options), policy, "ending");
    const baseline = checkpoints.trace;
    checkpoints.enabled = true;
    checkpoints.trace = [];
    playUntil(newRun(seed, META, options), policy, "ending");
    const reloaded = checkpoints.trace;
    const firstDifference = baseline.findIndex(
      (checkpoint, index) => checkpoint.state !== reloaded[index]?.state,
    );
    const phase = baseline[firstDifference]?.phase ?? reloaded[baseline.length]?.phase ?? lastPhase;
    throw new Error(`Resume diverged: seed=${seed} policy=${policy} phase=${phase}`, {
      cause: error,
    });
  }
});
