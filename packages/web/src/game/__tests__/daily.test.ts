import { describe, expect, test } from "vite-plus/test";

import { EVENTS } from "../../content";
import { BALANCE } from "../balance";
import { playUntil } from "../bot";
import { matches } from "../cond";
import { NEUTRAL_META, newRun, reduce } from "../engine";
import { pickEvent, pickPing } from "../events";
import { random } from "../rng";
import type { EventDef, MetaSnapshot } from "../types";

const veteran: MetaSnapshot = {
  runs: 4,
  regretsResolved: 8,
  lastRun: {
    name: "小林",
    majorId: "chinese",
    endingId: "ordinary",
    topCardId: "lib",
    track: "none",
    attrs: { xueshi: 80, renyuan: 60, tipo: 50, linggan: 90, yueli: 70 },
    flags: { dating_ever: true },
    counters: { failed: 1, allnighters: 8 },
  },
  legacy: [
    { kind: "talent", id: "wenyi" },
    { kind: "money", amount: 3000 },
    { kind: "attr", attr: "linggan" },
  ],
};
const ping: EventDef = {
  id: "daily_test_ai_ping",
  kind: "ping",
  pool: "ping",
  ai: true,
  title: "来消息了",
  text: ["下课一起走？"],
  choices: [{ label: "一起走", ok: { text: ["你收好书包。"], effects: [] } }],
};
const scene: EventDef = {
  ...ping,
  id: "daily_test_ai_scene",
  kind: "scene",
  pool: "daily",
};
const pickerState = (seed: string, aiEnabled = true) => {
  const state = newRun(seed, NEUTRAL_META, { daily: true, aiEnabled });
  state.sem = 1;
  state.turn = 1;
  state.forcedQueue = [];
  return state;
};

// Probe disposable clones only: each picker below starts at the original RNG position.
function pingSeed(chancePasses: boolean): string {
  for (let i = 0; i < 128; i++) {
    const seed = `daily-ping-${i}`;
    const probe = structuredClone(pickerState(seed));
    if (random(probe, "events") < BALANCE.events.pingChance === chancePasses) return seed;
  }
  throw new Error(`No ping seed found for chancePasses=${chancePasses}`);
}

describe("daily runs", () => {
  test("initial state ignores personal history only for daily runs", () => {
    const neutralBefore = structuredClone(NEUTRAL_META);
    const veteranBefore = structuredClone(veteran);
    const opts = { daily: true, runId: "same-run", aiEnabled: false };
    const neutral = newRun("daily-20261111", NEUTRAL_META, opts);
    const experienced = newRun("daily-20261111", veteran, opts);
    expect(experienced).toEqual(neutral);
    expect(experienced.meta).toEqual(NEUTRAL_META);
    expect(experienced.talents).toEqual([]);
    expect(experienced.talentOptions).not.toContain("deja_vu");
    expect(experienced.regrets).toHaveLength(2);
    expect(experienced.rng).toEqual(neutral.rng);

    const ordinary = newRun("ordinary-history", NEUTRAL_META, { ...opts, daily: false });
    const ordinaryVeteran = newRun("ordinary-history", veteran, { ...opts, daily: false });
    expect(ordinaryVeteran).not.toEqual(ordinary);
    expect(ordinaryVeteran.meta).toEqual(veteran);
    expect(ordinaryVeteran.talents).toContain("wenyi");
    expect(ordinaryVeteran.money).toBe(ordinary.money + 3000);
    expect(ordinaryVeteran.attrs.linggan).toBe(ordinary.attrs.linggan + 6);
    expect(NEUTRAL_META).toEqual(neutralBefore);
    expect(veteran).toEqual(veteranBefore);
  });

  test("initial state snapshots and legacy arrays are independent clones", () => {
    const input = structuredClone(veteran);
    const before = structuredClone(input);
    const neutralBefore = structuredClone(NEUTRAL_META);
    const daily = newRun("daily-20261111", input, { daily: true });
    const secondDaily = newRun("daily-20261111", NEUTRAL_META, { daily: true });
    const ordinary = newRun("ordinary-clones", input, { daily: false });
    expect(daily.meta).not.toBe(NEUTRAL_META);
    expect(daily.meta).not.toBe(input);
    expect(daily.meta).not.toBe(secondDaily.meta);
    expect(daily.meta.legacy).not.toBe(NEUTRAL_META.legacy);
    expect(daily.meta.legacy).not.toBe(secondDaily.meta.legacy);
    expect(daily.meta.legacy).not.toBe(input.legacy);
    expect(ordinary.meta).not.toBe(input);
    expect(ordinary.meta.legacy).not.toBe(input.legacy);
    expect(ordinary.meta.lastRun).not.toBe(input.lastRun);
    expect(ordinary.meta.legacy[0]).not.toBe(input.legacy[0]);
    daily.meta.legacy.push({ kind: "money", amount: 1 });
    ordinary.meta.legacy[0] = { kind: "money", amount: 2 };
    expect(input).toEqual(before);
    expect(NEUTRAL_META).toEqual(neutralBefore);
    expect(secondDaily.meta).toEqual(NEUTRAL_META);
  });

  test("a neutral AI-disabled daily reaches an ending with a dossier", () => {
    const ending = playUntil(
      newRun("daily-20261111", veteran, { daily: true, aiEnabled: false }),
      "random",
      "ending",
    );
    expect(ending.phase).toBe("ending");
    expect(ending.dossier).not.toBeNull();
    expect(ending.dossier?.daily).toBe(true);
    expect(ending.dossier?.regrets).toHaveLength(2);
    expect(ending.meta).toEqual(NEUTRAL_META);
  });

  test.each([true, false])("AI ping preserves draws when chance passes: %s", (passes) => {
    const authored = pickerState(pingSeed(passes));
    // The authored pool is nonempty, so a successful chance always consumes a weighted draw.
    expect(
      EVENTS.some(
        (event) =>
          event.pool === "ping" &&
          matches(authored, event.when) &&
          !authored.seen.includes(event.id) &&
          event.choices.some(
            (choice) =>
              matches(authored, choice.when) && (!choice.cost || authored.money >= choice.cost),
          ),
      ),
    ).toBe(true);
    const withAi = reduce(structuredClone(authored), { t: "aiContent", sem: 1, ping });
    expect(withAi.rng).toEqual(authored.rng);
    expect(authored.ai[1]).toBeUndefined();
    const expected = structuredClone(authored);
    random(expected, "events");
    if (passes) random(expected, "events");
    expect(pickPing(authored)).toBe(passes);
    expect(pickPing(withAi)).toBe(true);
    expect(withAi.event?.def).toEqual(ping);
    expect(withAi.ai[1]?.usedPing).toBe(true);
    expect(withAi.rng).toEqual(authored.rng);
    expect(withAi.rng).toEqual(expected.rng);

    withAi.event = null;
    const withoutPing = structuredClone(withAi);
    delete withoutPing.ai[1]!.ping;
    expect(pickPing(withAi)).toBe(pickPing(withoutPing));
    expect(withAi.rng).toEqual(withoutPing.rng);
    expect(withAi.event).toEqual(withoutPing.event);
    expect(withAi).not.toMatchObject({ event: { def: { id: ping.id } } });
  });

  test("AI-disabled pings ignore injected content and preserve authored selection", () => {
    const authored = pickerState(pingSeed(true), false);
    const withAi = reduce(structuredClone(authored), { t: "aiContent", sem: 1, ping });
    expect(withAi.rng).toEqual(authored.rng);
    expect(pickPing(withAi)).toBe(pickPing(authored));
    expect(withAi.event).toEqual(authored.event);
    expect(withAi.rng).toEqual(authored.rng);
    expect(withAi.ai[1]?.usedPing).toBeFalsy();
  });

  test("AI scene substitution preserves all picker RNG streams", () => {
    let substitutions = 0;
    for (let i = 0; i < 128; i++) {
      const authored = pickerState(`daily-scene-${i}`);
      for (const npc of Object.values(authored.npcs)) {
        npc.met = false;
        npc.beat = 0;
      }
      const withAi = reduce(structuredClone(authored), { t: "aiContent", sem: 1, scene });
      expect(withAi.rng).toEqual(authored.rng);
      pickEvent(authored);
      pickEvent(withAi);
      expect(withAi.rng).toEqual(authored.rng);
      if (withAi.event?.def.id === scene.id) {
        substitutions++;
        expect(withAi.ai[1]?.usedScene).toBe(true);
      }
    }
    expect(substitutions).toBeGreaterThan(0);
  });
});
