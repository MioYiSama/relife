import { BREAKS } from "../content/breaks";
import { CARDS } from "../content/cards";
import { CLUBS } from "../content/clubs";
import nightTopics from "../content/events/nighttalk";
import { ITEMS } from "../content/items";
import { MAJORS } from "../content/majors";
import { TALENTS } from "../content/talents";
import { BALANCE, SLOTS, clamp } from "./balance";
import { available, shopOffer } from "./breaks";
import { matches } from "./cond";
import { cardPreview, choiceViews, newRun, placeTargets, reduce } from "./engine";
import { checkProbability } from "./events";
import { goalOffer } from "./goals";
import { sfc32, xmur3 } from "./rng";
import type {
  Action,
  CardId,
  ChoiceDef,
  Delta,
  DeltaKey,
  Dossier,
  Effect,
  MetaSnapshot,
  Phase,
  RngState,
  RunState,
  TalentId,
} from "./types";

export type Policy = "random" | "grinder" | "slacker";

const ACTION_CAP = 2000;
const EMPTY_META: MetaSnapshot = { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 };
type Rank = readonly number[];
type Random = () => number;

function policyRandom(state: RunState, policy: Policy): Random {
  // Policy entropy is independent of every game stream, including on resume.
  const hash = xmur3(`${state.seed}:bot:${policy}:${state.phase}:${state.sem}:${state.turn}`);
  const rng: RngState = [hash(), hash(), hash(), hash()];
  return () => sfc32(rng);
}

function pick<T>(items: readonly T[], random: Random): T {
  if (!items.length) throw new Error("Bot has no legal action to choose");
  return items[Math.floor(random() * items.length)]!;
}

function compare(a: Rank, b: Rank): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const difference = (a[i] ?? 0) - (b[i] ?? 0);
    if (difference) return difference;
  }
  return 0;
}

function best<T>(items: readonly T[], rank: (item: T) => Rank, random: Random): T {
  let winners: T[] = [];
  let highest: Rank = [];
  for (const item of items) {
    const score = rank(item);
    const order = winners.length ? compare(score, highest) : 1;
    if (order > 0) {
      highest = score;
      winners = [item];
    } else if (order === 0) winners.push(item);
  }
  return pick(winners, random);
}

// Read only the visible effects. Do not simulate checks, inspect endings, or mutate a run.
function effectValue(
  state: RunState,
  effects: readonly Effect[],
  value: (effect: Effect) => number,
): number {
  return effects.reduce((sum, effect) => {
    if ("when" in effect)
      return (
        sum +
        effectValue(state, matches(state, effect.when) ? effect.then : (effect.else ?? []), value)
      );
    if ("chance" in effect) {
      const p = clamp(effect.chance + state.luck * BALANCE.checks.chanceLuck, 0, 1);
      return (
        sum +
        p * effectValue(state, effect.then, value) +
        (1 - p) * effectValue(state, effect.else ?? [], value)
      );
    }
    return sum + value(effect);
  }, 0);
}

const knowledge = (effect: Effect) =>
  "attr" in effect && effect.attr === "xueshi" ? effect.add : 0;
const progress = (effect: Effect) => ("track" in effect ? effect.track : 0);
const stress = (effect: Effect) => ("stress" in effect ? effect.stress : 0);

function choiceValue(
  state: RunState,
  choice: ChoiceDef,
  value: (effect: Effect) => number,
): number {
  const p = checkProbability(state, choice) ?? 1;
  return (
    p * effectValue(state, choice.ok.effects, value) +
    (1 - p) * effectValue(state, choice.fail?.effects ?? [], value)
  );
}

function deltaValue(deltas: readonly Delta[], key: DeltaKey): number {
  return deltas.reduce(
    (sum, delta) => sum + ("key" in delta && delta.key === key ? delta.value : 0),
    0,
  );
}

function cardRank(
  state: RunState,
  id: CardId,
  policy: Exclude<Policy, "random">,
  preview?: readonly Delta[],
): Rank {
  const card = CARDS[id];
  const relief = -(preview
    ? deltaValue(preview, "stress")
    : effectValue(state, card.effects, stress));
  if (policy === "slacker")
    return [
      Number(card.tags.some((tag) => tag === "rest" || tag === "game" || tag === "fun")),
      relief,
    ];
  return [
    Number(card.tags.includes("study") || card.tags.includes("track")),
    preview ? deltaValue(preview, "track") : effectValue(state, card.effects, progress),
    preview ? deltaValue(preview, "xueshi") : effectValue(state, card.effects, knowledge),
    relief,
  ];
}

function talentRank(state: RunState, id: TalentId, policy: Exclude<Policy, "random">): Rank {
  let academic = 0;
  let relaxed = 0;
  for (const mod of TALENTS[id].mods) {
    if (mod.k === "startAttr" && mod.attr === "xueshi") academic += mod.add;
    else if (mod.k === "finalsAdd") academic += mod.add;
    else if (mod.k === "checkBonus" && (!mod.attr || mod.attr === "xueshi")) academic += mod.add;
    else if (mod.k === "cardGainMul" && mod.attr === "xueshi") academic += mod.mul - 1;
    else if (mod.k === "tagBonus" && (mod.tag === "study" || mod.tag === "track"))
      academic +=
        effectValue(state, mod.effects, knowledge) + effectValue(state, mod.effects, progress);
    else if (mod.k === "earlyStudyMul" || mod.k === "cramMul") academic += mod.mul - 1;
    if (mod.k === "stressMul") relaxed += 1 - mod.mul;
    else if (mod.k === "idleRelief") relaxed += mod.idle + mod.night;
    else if (mod.k === "nightFree") relaxed++;
    else if (
      mod.k === "tagBonus" &&
      (mod.tag === "rest" || mod.tag === "game" || mod.tag === "fun")
    )
      relaxed -= effectValue(state, mod.effects, stress);
  }
  return policy === "grinder" ? [academic, relaxed] : [relaxed, -academic];
}

function subsets<T>(items: readonly T[], max: number): T[][] {
  const result: T[][] = [[]];
  for (const item of items) {
    const additions = result.filter((group) => group.length < max).map((group) => [...group, item]);
    result.push(...additions);
  }
  return result;
}

function planAction(state: RunState, policy: Policy, random: Random): Action {
  if (
    policy === "slacker" &&
    state.board.zao8.class &&
    !state.board.zao8.class.skipped &&
    !state.board.zao8.block
  ) {
    return { t: "skipClass", slot: "zao8" };
  }
  const placements: Extract<Action, { t: "place" }>[] = [];
  state.hand.forEach((id, hand) => {
    if (id)
      for (const slot of placeTargets(state, hand)) placements.push({ t: "place", hand, slot });
  });
  if (policy === "random") {
    // Uniform over forward legal gameplay actions. Cosmetic actions and inverse edits
    // are intentionally absent: an unattended bot should finish arranging its week.
    const actions: Action[] = [...placements, { t: "commitWeek" }];
    for (const slot of SLOTS) {
      const block = state.board[slot];
      if (block.class && !block.class.skipped && !block.block)
        actions.push({ t: "skipClass", slot });
    }
    if (state.redrawsLeft > 0 && !SLOTS.some((slot) => state.board[slot].card))
      actions.push({ t: "redraw" });
    return pick(actions, random);
  }
  // Preview each placement once. Null-rule runs retain their exact raw-effect path.
  const previews =
    state.mutator === null
      ? null
      : new Map(
          placements.map(
            (action) =>
              [action, cardPreview(state, state.hand[action.hand]!, action.slot)] as const,
          ),
        );
  const eligible =
    policy === "slacker"
      ? placements.filter((action) => {
          const card = CARDS[state.hand[action.hand]!];
          return (
            card.tags.some((tag) => tag === "rest" || tag === "game" || tag === "fun") ||
            (previews
              ? deltaValue(previews.get(action)!, "stress")
              : effectValue(state, card.effects, stress)) <= 0
          );
        })
      : placements;
  if (!eligible.length) {
    // Search for preferred cards only before placing any; a redraw discards the hand.
    if (state.redrawsLeft > 0 && !SLOTS.some((slot) => state.board[slot].card) && placements.length)
      return { t: "redraw" };
    return { t: "commitWeek" };
  }
  return best(
    eligible,
    (action) => {
      const card = CARDS[state.hand[action.hand]!];
      return [
        ...cardRank(state, card.id, policy, previews?.get(action)),
        Number(card.fit?.includes(action.slot)),
        Number(action.slot !== "night"),
      ];
    },
    random,
  );
}

function chooseAction(state: RunState, policy: Policy, random: Random): Action {
  const event = state.event;
  if (!event) throw new Error("Bot reached an event phase without an event");
  if (event.def.id === "ms_clubs") {
    const offered = event.def.choices.flatMap((choice) =>
      choice.ok.effects.flatMap((effect) => ("joinClub" in effect ? [effect.joinClub] : [])),
    );
    const groups = subsets([...new Set(offered)], BALANCE.events.clubMax);
    const ids =
      policy === "random"
        ? pick(groups, random)
        : best(
            groups,
            (group) => {
              if (policy === "slacker" && group.length === 0) return [1, 0];
              const ranks = group.map((id) =>
                CLUBS[id].cards.map((card) => cardRank(state, card, policy)),
              );
              const preferred = ranks.flat().reduce((sum, rank) => sum + (rank[0] ?? 0), 0);
              return [preferred, -group.length];
            },
            random,
          );
    return { t: "joinClubs", ids };
  }
  const options = choiceViews(state).filter((choice) => choice.available);
  if (!options.length)
    throw new Error(
      `No available choice: event=${event.def.id} money=${state.money} choices=${JSON.stringify(event.def.choices)}`,
    );
  const option =
    policy === "random"
      ? pick(options, random)
      : best(
          options,
          (view) => {
            const choice = event.def.choices[view.index]!;
            if (policy === "slacker") return [-choiceValue(state, choice, stress)];
            return [
              checkProbability(state, choice) ?? 1,
              choiceValue(state, choice, progress),
              choiceValue(state, choice, knowledge),
            ];
          },
          random,
        );
  return { t: "choose", index: option.index };
}

function nextAction(state: RunState, policy: Policy, random: Random): Action {
  switch (state.phase) {
    case "letter": {
      const majors = [...state.majorOptions, "adjust" as const];
      const major =
        policy === "random"
          ? pick(majors, random)
          : best(
              majors,
              (id) => {
                const definition = MAJORS[id === "adjust" ? state.adjustMajor : id];
                return policy === "grinder"
                  ? [definition.start.xueshi ?? 0, -definition.difficulty]
                  : [-(definition.start.xueshi ?? 0), -definition.difficulty];
              },
              random,
            );
      return { t: "pickMajor", major };
    }
    case "talents": {
      const count = state.adjusted ? BALANCE.start.adjustedTalents : BALANCE.start.talents;
      const remaining = [...state.talentOptions];
      const ids: TalentId[] = [];
      while (ids.length < count) {
        const id =
          policy === "random"
            ? pick(remaining, random)
            : best(remaining, (talent) => talentRank(state, talent, policy), random);
        ids.push(id);
        remaining.splice(remaining.indexOf(id), 1);
      }
      return { t: "pickTalents", ids };
    }
    case "semIntro": {
      const offers = goalOffer(state);
      return policy === "random" && offers.length > 0 && random() < BALANCE.goals.randomTakeChance
        ? { t: "takeGoal", id: pick(offers, random) }
        : { t: "ack" };
    }
    case "plan":
      return planAction(state, policy, random);
    case "dorm":
    case "event":
    case "ping":
      return chooseAction(state, policy, random);
    case "nighttalk": {
      const talk = state.nightTalk;
      const topic = nightTopics.find((topic) => topic.id === talk?.topic);
      if (!talk || !topic) throw new Error("Bot night talk has no handwritten topic");
      const option =
        policy === "random"
          ? pick(topic.options, random)
          : best(
              topic.options,
              (option) =>
                policy === "slacker"
                  ? [-option.stress, option.affinity]
                  : [option.affinity, -option.stress],
              random,
            );
      return {
        t: "nightTalkResult",
        npc: talk.npc,
        affinity: option.affinity,
        stress: option.stress,
        line: option.line,
      };
    }
    case "finals": {
      const options = state.finals?.options ?? [];
      const id =
        policy === "random"
          ? pick(options, random)
          : best(
              options,
              (id) =>
                policy === "slacker"
                  ? [Number(id === "zen"), Number(id === "ask")]
                  : [Number(id === "cram"), Number(id === "ask"), Number(id === "zen")],
              random,
            );
      return { t: "finalsStrategy", id };
    }
    case "break": {
      // Restart shop-only entropy on each action so purchases never reroll rejected coins.
      const shopRandom = policyRandom(state, policy);
      const accepted = shopOffer(state).map((id) => ({
        id,
        accepts:
          policy === "random"
            ? shopRandom() < BALANCE.items.randomBuyChance
            : ITEMS[id].mods.some((mod) =>
                policy === "grinder"
                  ? (mod.k === "tagBonus" && (mod.tag === "study" || mod.tag === "track")) ||
                    (mod.k === "cardGainMul" && mod.tag === "study") ||
                    (mod.k === "slotBonus" && mod.slot === "eve") ||
                    mod.k === "finalsAdd" ||
                    mod.k === "redrawAdd"
                  : (mod.k === "stressMul" && mod.mul < 1) ||
                    (mod.k === "tagBonus" &&
                      mod.effects.some((effect) => "stress" in effect && effect.stress < 0)) ||
                    mod.k === "nightFree",
              ),
      }));
      const purchase = accepted.find(
        ({ id, accepts }) =>
          accepts &&
          !state.items.includes(id) &&
          state.money - ITEMS[id].price >= (policy === "random" ? 0 : BALANCE.items.botReserve),
      );
      if (purchase) return { t: "buyItem", id: purchase.id };
      const options = (state.breakState?.options ?? []).filter((id) => available(state, id));
      const id =
        policy === "random"
          ? pick(options, random)
          : best(
              options,
              (id) => {
                const effects = BREAKS[id].effects;
                return policy === "slacker"
                  ? [Number(id === "gaming" || id === "home"), -effectValue(state, effects, stress)]
                  : [
                      effectValue(state, effects, progress),
                      effectValue(state, effects, knowledge),
                      -effectValue(state, effects, stress),
                    ];
              },
              random,
            );
      return id === "travel"
        ? { t: "pickBreak", id, sub: pick(["mountain", "sea", "city"] as const, random) }
        : { t: "pickBreak", id };
    }
    case "outcome":
      if (policy === "grinder" && state.event?.result?.canReroll) return { t: "reroll" };
      if (policy === "random" && state.event?.result?.canReroll && random() < 0.5)
        return { t: "reroll" };
      return { t: "ack" };
    default:
      return { t: "ack" };
  }
}

/** Advance only through real reducer actions; stop before acting in the requested phase.
 * The input and its game RNG streams are never mutated. A missing transition or the
 * 2,000-action limit is a hard failure, with enough context to reproduce the run.
 */
export function playUntil(state: RunState, policy: Policy, stop: Phase): RunState {
  const random = policyRandom(state, policy);
  let current = state;
  for (let steps = 0; steps < ACTION_CAP && current.phase !== stop; steps++) {
    const context = `seed=${current.seed} policy=${policy} phase=${current.phase} sem=${current.sem} turn=${current.turn} action=${steps + 1}`;
    if (current.phase === "ending")
      throw new Error(`Bot cannot reach ${stop} after ending (${context})`);
    let action: Action;
    try {
      action = nextAction(current, policy, random);
    } catch (error) {
      throw new Error(`Bot could not select an action (${context})`, { cause: error });
    }
    const next = reduce(current, action);
    if (next === current)
      throw new Error(`Bot action was rejected: ${JSON.stringify(action)} (${context})`);
    current = next;
  }
  if (current.phase !== stop)
    throw new Error(
      `Bot exceeded ${ACTION_CAP} actions: seed=${state.seed} policy=${policy} phase=${current.phase} sem=${current.sem} turn=${current.turn} stop=${stop}`,
    );
  return current;
}

/** A standalone non-daily run, with no AI requests or synthetic outcomes. */
export function playout(seed: string, policy: Policy, meta: MetaSnapshot = EMPTY_META): Dossier {
  const state = playUntil(newRun(seed, meta, { daily: false, aiEnabled: false }), policy, "ending");
  if (!state.dossier)
    throw new Error(`Bot reached ending without a dossier: seed=${seed} policy=${policy}`);
  return state.dossier;
}
