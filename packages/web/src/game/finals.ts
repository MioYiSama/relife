import { MAJORS } from "@/content/majors";

import { BALANCE, clamp } from "./balance";
import { applyEffects, queue } from "./effects";
import { settleGoal } from "./goals";
import { hasMod, mulMod, sumMod } from "./mods";
import { int, random } from "./rng";
import type { NpcId, RunState, StrategyId } from "./types";

const F = BALANCE.finals;

function expected(state: RunState): number {
  return F.expected + F.perSem * state.sem + MAJORS[state.majorId].difficulty;
}

function defense(state: RunState): boolean {
  return state.sem === F.defenseSem;
}

function askTarget(state: RunState): NpcId | undefined {
  let target: NpcId | undefined;
  for (const id of Object.keys(state.npcs) as NpcId[]) {
    const npc = state.npcs[id];
    if (
      npc.met &&
      npc.affinity >= F.askMin &&
      (!target || npc.affinity > state.npcs[target].affinity)
    ) {
      target = id;
    }
  }
  return target;
}

function canCheat(state: RunState): boolean {
  return (
    state.stress >= F.cheatStressMin || state.attrs.xueshi < expected(state) - F.cheatKnowledgeGap
  );
}

function baseScore(state: RunState): number {
  if (defense(state)) {
    return (
      F.defenseBase +
      (state.attrs.xueshi - expected(state)) * F.defenseKnowledge +
      F.defenseCards * state.sem_.thesisCards +
      F.defenseAffinity * state.npcs.laoqin.affinity +
      state.sem_.finalsBonus
    );
  }
  const rate = state.sem_.classes === 0 ? 1 : state.sem_.attended / state.sem_.classes;
  return (
    F.base +
    Math.min(state.attrs.xueshi - expected(state), F.knowledgeCap) +
    F.attendance * (rate - F.attendanceBase) -
    F.caughtPenalty * state.sem_.caught +
    state.sem_.finalsBonus +
    sumMod(state, "finalsAdd") +
    F.luck * state.luck
  );
}

export function prepareFinals(state: RunState): void {
  if (state.scoresBySem[state.sem] !== undefined) return;
  const askNpc = defense(state) ? undefined : askTarget(state);
  const options: StrategyId[] = defense(state)
    ? ["zen"]
    : ["cram", ...(askNpc ? ["ask" as const] : []), "zen"];
  if (!defense(state) && canCheat(state)) options.push("cheat");
  state.finals = { options, ...(askNpc ? { askNpc } : {}) };
  if (hasMod(state, "foresight")) {
    const base = baseScore(state);
    state.finals.foresight = [
      clamp(base - F.random, 0, BALANCE.bounds.attr),
      clamp(base + F.random, 0, BALANCE.bounds.attr),
    ];
  }
  state.phase = "finals";
}

export function takeFinals(state: RunState, id: StrategyId): boolean {
  const finals = state.finals;
  if (
    state.phase !== "finals" ||
    !finals ||
    finals.result ||
    !finals.options.includes(id) ||
    state.scoresBySem[state.sem] !== undefined
  )
    return false;
  const isDefense = defense(state);
  const target = id === "ask" ? askTarget(state) : undefined;
  if ((id === "ask" && !target) || (id === "cheat" && !canCheat(state))) return false;

  let strategy = 0;
  let caught = false;
  if (!isDefense) {
    if (id === "cram") {
      strategy = F.cram * mulMod(state, "cramMul");
      applyEffects(state, [{ stress: F.cramStress }, { counter: "allnighters", add: 1 }]);
    } else if (id === "ask" && target) {
      strategy = F.ask;
      finals.askNpc = target;
      applyEffects(state, [{ npc: target, add: F.askAffinity }]);
    } else if (id === "zen") {
      applyEffects(state, [{ stress: F.zenStress }]);
    } else if (id === "cheat") {
      strategy = F.cheat;
      caught = random(state, "finals") < clamp(F.cheatChance - F.cheatLuck * state.luck, 0, 1);
      if (caught) applyEffects(state, [{ counter: "chufen", add: 1 }, { stress: F.cheatStress }]);
    }
  }
  const rolled = baseScore(state) + strategy + int(state, "finals", -F.random, F.random);
  const score = caught ? 0 : clamp(rolled, 0, BALANCE.bounds.attr);
  const gp = F.gpThresholds.find(([threshold]) => score >= threshold)?.[1] ?? F.fallbackGp;
  state.scoresBySem[state.sem] = score;
  state.gpaBySem[state.sem] = gp;
  finals.result = {
    strategy: id,
    goal: null,
    score,
    gp,
    ...(caught ? { caught: true } : {}),
    ...(isDefense ? { defense: true } : {}),
  };
  if (isDefense) {
    if (score < F.pass) state.flags.defense_failed = true;
  } else if (score < F.pass) {
    applyEffects(state, [{ counter: "failed", add: 1 }]);
    queue(state, "crisis_retake", 3 - state.turn);
  } else {
    // Passing a semester while carrying a retake clears one 重修.
    if ((state.counters.retakePending ?? 0) > 0)
      applyEffects(state, [{ counter: "retakePending", add: -1 }]);
    if (score < F.edgeMax) applyEffects(state, [{ counter: "edge", add: 1 }]);
  }
  if (!isDefense && gp >= F.scholarshipGp) {
    applyEffects(state, [{ flag: "scholarship" }, { flag: "scholarship_pending" }]);
  }
  finals.result.goal = settleGoal(state);
  state.phase = "finalsResult";
  return true;
}
