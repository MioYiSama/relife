import { beforeAll, describe, expect, test } from "vite-plus/test";

import { ENDINGS } from "../../content/endings";
import callbacks from "../../content/events/callback";
import { MUTATOR_IDS, type MutatorId } from "../../content/mutators";
import { dailySeed } from "../../lib/date";
import { BALANCE, gpa } from "../balance";
import { playUntil, type Policy } from "../bot";
import { newRun } from "../engine";
import { regretDone } from "../regrets";
import type { EndingId, MetaSnapshot, RunState } from "../types";

const RUNS = 4000;
// Measured before item purchases: commit 65a4593f4b26f9a6411a21cbf9b37300cbbce4c0,
// 4,000 runs per policy, seeds sim-0 through sim-3999 (2026-11-11).
const PRE_ITEMS_BASELINE_GRINDER_MEDIAN = 32107.5;
const POLICIES: Policy[] = ["random", "grinder", "slacker"];
const META: MetaSnapshot = { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 };

interface Simulation {
  endings: Partial<Record<EndingId, number>>;
  gpas: number[];
  failedRuns: number;
  breakdownRuns: number;
  distinctComboTotal: number;
  completedRuns: number;
  medianGpa: number;
  graduationMoney: number[];
  medianGraduationMoney: number;
  saveRegretCount: number;
  itemsBought: number;
  arcBeats: number;
  clubFinales: number;
  promisesKept: number;
  promisesBroken: number;
  promiseAffinityNet: number;
  goalsKept: number;
  goalsMissed: number;
  callbacks: number;
}

const simulations = {} as Record<Policy, Simulation>;
const callbackTitles = new Set(callbacks.map((event) => event.title));

interface DailyRuleMetrics {
  completed: number;
  medianGpa: number;
  failedRate: number;
  breakdownRate: number;
}

function measureDailyRules(
  initial: readonly RunState[],
  policy: Policy,
  mutator: MutatorId | null,
): DailyRuleMetrics {
  const gpas: number[] = [];
  let failures = 0;
  let breakdowns = 0;
  for (const snapshot of initial) {
    const run = structuredClone(snapshot);
    run.mutator = mutator;
    const ended = playUntil(run, policy, "ending");
    if (ended.phase !== "ending" || !ended.dossier)
      throw new Error(`Daily rule did not graduate: ${snapshot.seed}/${policy}/${mutator}`);
    gpas.push(gpa(ended));
    if ((ended.counters.failed ?? 0) > 0) failures++;
    if ((ended.counters.breakdowns ?? 0) > 0) breakdowns++;
  }
  gpas.sort((a, b) => a - b);
  const middle = Math.floor(gpas.length / 2);
  return {
    completed: gpas.length,
    medianGpa: (gpas[middle - 1]! + gpas[middle]!) / 2,
    failedRate: failures / initial.length,
    breakdownRate: breakdowns / initial.length,
  };
}

// The matched null cohorts are only 60 runs, shared by all 420 rule runs.
const nullDaily = {} as Record<Policy, DailyRuleMetrics>;
const dailyRules = {} as Record<MutatorId, Record<Policy, DailyRuleMetrics>>;

describe.runIf(process.env.RELIFE_SIM === "1")("daily calendar paired simulations", () => {
  beforeAll(() => {
    const initial = Array.from({ length: BALANCE.mutatorSim.seeds }, (_, index) =>
      newRun(dailySeed(new Date(Date.UTC(2026, 10, 9, 16) + index * 86400000)), META, {
        daily: true,
        aiEnabled: false,
      }),
    );
    for (const policy of POLICIES) nullDaily[policy] = measureDailyRules(initial, policy, null);
    for (const id of MUTATOR_IDS) {
      dailyRules[id] = {} as Record<Policy, DailyRuleMetrics>;
      for (const policy of POLICIES)
        dailyRules[id][policy] = measureDailyRules(initial, policy, id);
    }
    console.table(
      MUTATOR_IDS.flatMap((id) =>
        POLICIES.map((policy) => ({
          rule: id,
          policy,
          ...dailyRules[id][policy],
          medianGpaDelta: dailyRules[id][policy].medianGpa - nullDaily[policy].medianGpa,
          failureRateDelta: dailyRules[id][policy].failedRate - nullDaily[policy].failedRate,
          breakdownRateDelta:
            dailyRules[id][policy].breakdownRate - nullDaily[policy].breakdownRate,
        })),
      ),
    );
    console.table(POLICIES.map((policy) => ({ policy, rule: "null", ...nullDaily[policy] })));
  }, 0);

  for (const id of MUTATOR_IDS)
    for (const policy of POLICIES) {
      test(`${id}/${policy} completes within the matched balance bounds`, () => {
        const rule = dailyRules[id][policy];
        const baseline = nullDaily[policy];
        expect(baseline.completed).toBe(BALANCE.mutatorSim.seeds);
        expect(rule.completed).toBe(BALANCE.mutatorSim.seeds);
        expect(Math.abs(rule.medianGpa - baseline.medianGpa)).toBeLessThanOrEqual(
          BALANCE.mutatorSim.maxMedianGpaDelta,
        );
        expect(Math.abs(rule.failedRate - baseline.failedRate)).toBeLessThanOrEqual(
          BALANCE.mutatorSim.maxFailureRateDelta,
        );
        expect(Math.abs(rule.breakdownRate - baseline.breakdownRate)).toBeLessThanOrEqual(
          BALANCE.mutatorSim.maxBreakdownRateDelta,
        );
      });
    }
});

describe.runIf(process.env.RELIFE_SIM === "1")("M3.4: real-action policy simulations", () => {
  beforeAll(() => {
    for (const policy of POLICIES) {
      const result: Simulation = {
        endings: {},
        gpas: [],
        failedRuns: 0,
        breakdownRuns: 0,
        distinctComboTotal: 0,
        completedRuns: 0,
        medianGpa: 0,
        graduationMoney: [],
        medianGraduationMoney: 0,
        saveRegretCount: 0,
        itemsBought: 0,
        arcBeats: 0,
        clubFinales: 0,
        promisesKept: 0,
        promisesBroken: 0,
        promiseAffinityNet: 0,
        goalsKept: 0,
        goalsMissed: 0,
        callbacks: 0,
      };
      for (let index = 0; index < RUNS; index++) {
        const seed = `sim-${index}`;
        // Keep full state through ending so failures and breakdowns are measured
        // directly, not inferred from the dossier's smaller public stats object.
        // playUntil throws on a rejected action or exceeding 2,000 actions.
        const state = playUntil(
          newRun(seed, META, { daily: false, aiEnabled: false }),
          policy,
          "ending",
        );
        if (state.phase !== "ending" || !state.dossier) {
          throw new Error(
            `Simulation did not graduate: seed=${seed} policy=${policy} phase=${state.phase}`,
          );
        }
        const id = state.dossier.endingId;
        result.endings[id] = (result.endings[id] ?? 0) + 1;
        result.gpas.push(gpa(state));
        result.graduationMoney.push(state.money);
        result.itemsBought += state.items.length;
        if (regretDone(state, "save")) result.saveRegretCount++;
        if ((state.counters.failed ?? 0) > 0) result.failedRuns++;
        if ((state.counters.breakdowns ?? 0) > 0) result.breakdownRuns++;
        result.distinctComboTotal += Object.entries(state.counters).filter(
          ([key, count]) => key.startsWith("combo_") && count > 0,
        ).length;
        result.completedRuns++;
        result.arcBeats += Object.values(state.npcs).reduce((sum, npc) => sum + npc.beat, 0);
        if (state.clubs.some((club) => club.beat >= 3)) result.clubFinales++;
        result.promisesKept += state.counters.promises_kept ?? 0;
        result.promisesBroken += state.counters.promises_broken ?? 0;
        result.promiseAffinityNet += state.counters.promise_affinity_net ?? 0;
        result.goalsKept += state.counters.goals_kept ?? 0;
        result.goalsMissed += state.counters.goals_missed ?? 0;
        result.callbacks += state.log.filter((entry) => callbackTitles.has(entry.text)).length;
      }
      result.gpas.sort((a, b) => a - b);
      result.medianGpa = (result.gpas[RUNS / 2 - 1]! + result.gpas[RUNS / 2]!) / 2;
      result.graduationMoney.sort((a, b) => a - b);
      result.medianGraduationMoney =
        (result.graduationMoney[RUNS / 2 - 1]! + result.graduationMoney[RUNS / 2]!) / 2;
      simulations[policy] = result;
    }
    console.table(
      Object.keys(ENDINGS).map((key) => {
        const ending = key as EndingId;
        return {
          ending,
          ...Object.fromEntries(
            POLICIES.map((policy) => {
              const count = simulations[policy].endings[ending] ?? 0;
              return [policy, `${count} (${((100 * count) / RUNS).toFixed(2)}%)`];
            }),
          ),
        };
      }),
    );
    console.table(
      POLICIES.map((policy) => ({
        policy,
        runs: simulations[policy].completedRuns,
        distinctEndings: Object.keys(simulations[policy].endings).length,
        medianGpa: simulations[policy].medianGpa,
        medianGraduationMoney: simulations[policy].medianGraduationMoney,
        saveRegretRate: simulations[policy].saveRegretCount / RUNS,
        itemsBoughtTotal: simulations[policy].itemsBought,
        meanItemsBought: simulations[policy].itemsBought / RUNS,
        failedRate: simulations[policy].failedRuns / RUNS,
        breakdownRate: simulations[policy].breakdownRuns / RUNS,
        averageDistinctCombos: simulations[policy].distinctComboTotal / RUNS,
        arcBeats: simulations[policy].arcBeats / RUNS,
        clubFinales: simulations[policy].clubFinales / RUNS,
        promisesKeptTotal: simulations[policy].promisesKept,
        promisesBrokenTotal: simulations[policy].promisesBroken,
        promiseAffinityNetTotal: simulations[policy].promiseAffinityNet,
        promisesKept: simulations[policy].promisesKept / RUNS,
        promisesBroken: simulations[policy].promisesBroken / RUNS,
        promiseAffinityNet: simulations[policy].promiseAffinityNet / RUNS,
        callbacksPerRun: simulations[policy].callbacks / RUNS,
        goalsKept: simulations[policy].goalsKept,
        goalsMissed: simulations[policy].goalsMissed,
        goalsKeptRate:
          simulations[policy].goalsKept /
          (simulations[policy].goalsKept + simulations[policy].goalsMissed || 1),
      })),
    );
  }, 0);

  test("random players resolve handwritten callbacks at the target frequency", () => {
    const mean = simulations.random.callbacks / RUNS;
    expect(mean).toBeGreaterThanOrEqual(BALANCE.callbacks.randomMeanMin);
    expect(mean).toBeLessThanOrEqual(BALANCE.callbacks.randomMeanMax);
  });

  test("the three policies together reach at least forty different endings", () => {
    const endings = new Set(POLICIES.flatMap((policy) => Object.keys(simulations[policy].endings)));
    expect(endings.size).toBeGreaterThanOrEqual(40);
  });

  test("no random-policy ending accounts for more than eighteen percent", () => {
    for (const [ending, count] of Object.entries(simulations.random.endings)) {
      expect(count / RUNS, ending).toBeLessThanOrEqual(0.18);
    }
  });

  test("GPA medians and slacker failure frequency meet the academic targets", () => {
    expect(simulations.grinder.medianGpa).toBeGreaterThanOrEqual(3.3);
    expect(simulations.grinder.medianGpa).toBeLessThanOrEqual(3.8);
    expect(simulations.slacker.medianGpa).toBeGreaterThanOrEqual(2.0);
    expect(simulations.slacker.medianGpa).toBeLessThanOrEqual(2.8);
    const failureRate = simulations.slacker.failedRuns / RUNS;
    expect(failureRate).toBeGreaterThanOrEqual(0.35);
    expect(failureRate).toBeLessThanOrEqual(0.7);
  });

  test("fifteen to forty percent of random runs have a breakdown", () => {
    const rate = simulations.random.breakdownRuns / RUNS;
    expect(rate).toBeGreaterThanOrEqual(0.15);
    expect(rate).toBeLessThanOrEqual(0.4);
  });

  // The catalog now has 27 combos rather than 24; policies still use no combo lookahead.
  test("the pooled runs average four to ten different combos", () => {
    const average =
      POLICIES.reduce((sum, policy) => sum + simulations[policy].distinctComboTotal, 0) /
      (RUNS * POLICIES.length);
    expect(average).toBeGreaterThanOrEqual(4);
    expect(average).toBeLessThanOrEqual(10);
  });

  test("every run reaches ending within the hard action cap", () => {
    for (const policy of POLICIES) {
      expect(simulations[policy].completedRuns, policy).toBe(RUNS);
      expect(
        Object.values(simulations[policy].endings).reduce((sum, count) => sum + count, 0),
        policy,
      ).toBe(RUNS);
    }
  });

  test("dorm purchases reduce grinder savings and random runs buy at least two items on average", () => {
    expect(simulations.grinder.medianGraduationMoney).toBeLessThanOrEqual(
      PRE_ITEMS_BASELINE_GRINDER_MEDIAN * 0.7,
    );
    expect(simulations.random.itemsBought / RUNS).toBeGreaterThanOrEqual(2);
  });

  test("optional goals settle for random players at the target kept rate", () => {
    const { goalsKept, goalsMissed } = simulations.random;
    expect(goalsKept + goalsMissed).toBeGreaterThan(0);
    const rate = goalsKept / (goalsKept + goalsMissed);
    expect(rate).toBeGreaterThanOrEqual(0.15);
    expect(rate).toBeLessThanOrEqual(0.5);
    for (const policy of ["grinder", "slacker"] as const) {
      expect(simulations[policy].goalsKept).toBe(0);
      expect(simulations[policy].goalsMissed).toBe(0);
    }
  });

  test("authored arcs surface: arc beats per run and finished club arcs", () => {
    for (const policy of POLICIES) {
      expect(simulations[policy].arcBeats / RUNS, policy).toBeGreaterThanOrEqual(2.5);
    }
    expect(simulations.random.clubFinales / RUNS).toBeGreaterThanOrEqual(0.05);
  });
});
