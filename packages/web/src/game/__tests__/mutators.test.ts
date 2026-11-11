import { describe, expect, test } from "vite-plus/test";

import { ITEMS } from "../../content/items";
import { MUTATORS, MUTATOR_IDS, MUTATOR_RULE_TEXT } from "../../content/mutators";
import { mutatorFor } from "../../content/mutators";
import { TALENTS } from "../../content/talents";
import { dailySeed } from "../../lib/date";
import { BALANCE, SLOTS } from "../balance";
import { cardPreview, emptyBoard } from "../board";
import { playUntil, type Policy } from "../bot";
import { NEUTRAL_META, newRun, reduce } from "../engine";
import { mods } from "../mods";
import type { Delta, DeltaKey } from "../types";

const policies: Policy[] = ["random", "grinder", "slacker"];
const sum = (deltas: Delta[], key: DeltaKey) =>
  deltas.reduce(
    (total, delta) => total + ("key" in delta && delta.key === key ? delta.value : 0),
    0,
  );

describe("daily calendar state and visible effects", () => {
  test("only daily runs select a rule, deterministically and without RNG draws", () => {
    const seed = "daily-20261110";
    const opts = { daily: true, aiEnabled: false };
    const daily = newRun(seed, NEUTRAL_META, opts);
    const normal = newRun(seed, NEUTRAL_META, { ...opts, daily: false });
    expect(daily.mutator).toBe("fitness");
    expect(normal.mutator).toBeNull();
    expect(daily.rng).toEqual(normal.rng);
    expect(daily).toEqual(newRun(seed, NEUTRAL_META, opts));
    expect(newRun("ordinary", NEUTRAL_META, { daily: false }).mutator).toBeNull();
    const veteran = {
      ...structuredClone(NEUTRAL_META),
      runs: 10,
      regretsResolved: 8,
      legacy: [
        { kind: "money" as const, amount: 3000 },
        { kind: "talent" as const, id: "wenyi" as const },
      ],
    };
    expect(newRun(seed, veteran, opts)).toEqual(daily);
  });

  test("appends daily modifiers after talents and owned items", () => {
    const run = newRun("mod-order", NEUTRAL_META, { daily: true });
    run.talents = ["zaoqi"];
    run.items = ["thermos"];
    run.mutator = "weekend";
    expect(mods(run)).toEqual([
      ...TALENTS.zaoqi.mods,
      ...ITEMS.thermos.mods,
      ...MUTATORS.weekend.mods,
    ]);
  });

  test("fitness previews add the configured gains without mutating the board or RNG", () => {
    let run = newRun("preview-calendar", NEUTRAL_META, { daily: false, aiEnabled: false });
    run = reduce(run, { t: "pickMajor", major: run.majorOptions[0]! });
    run = reduce(run, { t: "pickTalents", ids: run.talentOptions.slice(0, 2) });
    run = reduce(run, { t: "choose", index: 0 });
    run = reduce(run, { t: "ack" });
    run = reduce(run, { t: "ack" });
    run.talents = [];
    run.items = [];
    run.attrs = { xueshi: 20, renyuan: 20, tipo: 20, linggan: 20, yueli: 20 };
    run.stress = 40;
    run.board = emptyBoard();
    run.hand = ["run"];
    run.mutator = "fitness";
    const before = structuredClone(run);
    const plain = structuredClone(run);
    plain.mutator = null;
    const plainBefore = structuredClone(plain);
    const boosted = cardPreview(run, "run", "am");
    const base = cardPreview(plain, "run", "am");
    expect(sum(boosted, "tipo") - sum(base, "tipo")).toBe(BALANCE.mutators.tagAttr);
    expect(sum(boosted, "stress") - sum(base, "stress")).toBe(BALANCE.mutators.tagStress);
    expect(run).toEqual(before);
    expect(plain).toEqual(plainBefore);
  });

  test("slot rules affect the primary attribute and awake classes, not attribute-free rest", () => {
    const run = newRun("slot-calendar", NEUTRAL_META, { daily: false });
    run.phase = "plan";
    run.sem = 1;
    run.money = 4000;
    run.board = emptyBoard();
    for (const slot of SLOTS) run.board[slot].block = "tangping";
    run.board.zao8 = { class: { skipped: false } };
    const base = structuredClone(run);
    run.mutator = "rollcall";
    expect(
      reduce(run, { t: "commitWeek" }).attrs.xueshi -
        reduce(base, { t: "commitWeek" }).attrs.xueshi,
    ).toBeCloseTo(BALANCE.mutators.slotShift);
    expect(cardPreview(run, "rest", "zao8")).toEqual(cardPreview(base, "rest", "zao8"));
    expect(
      sum(cardPreview(run, "lib", "night"), "xueshi") -
        sum(cardPreview(base, "lib", "night"), "xueshi"),
    ).toBeCloseTo(-BALANCE.mutators.slotShift);
  });

  test.each(policies)(
    "%s replay is deterministic and preserves its input with a rule",
    (policy) => {
      const run = newRun("daily-rule-replay", NEUTRAL_META, { daily: true, aiEnabled: false });
      run.mutator = "weekend";
      const before = structuredClone(run);
      const first = playUntil(run, policy, "ending");
      expect(first).toEqual(playUntil(run, policy, "ending"));
      expect(run).toEqual(before);
    },
  );

  test("all seven rules × three policies × three seeds reach a real ending", () => {
    for (const id of MUTATOR_IDS)
      for (const policy of policies)
        for (let index = 0; index < 3; index++) {
          const run = newRun(`daily-rule-lifecycle-${index}`, NEUTRAL_META, {
            daily: true,
            aiEnabled: false,
          });
          run.mutator = id;
          const ended = playUntil(run, policy, "ending");
          expect(ended.phase, `${id}/${policy}/${index}`).toBe("ending");
          expect(ended.dossier, `${id}/${policy}/${index}`).not.toBeNull();
        }
  }, 20000);
});

describe("daily calendar catalog", () => {
  test("keeps seven ordered definitions with a sticker, rule sentence and existing modifiers", () => {
    expect(MUTATOR_IDS).toEqual([
      "rollcall",
      "subsidy",
      "fitness",
      "social",
      "rest",
      "library",
      "weekend",
    ]);
    expect(Object.keys(MUTATORS)).toEqual(MUTATOR_IDS);
    for (const id of MUTATOR_IDS) {
      expect(MUTATORS[id].id).toBe(id);
      expect(MUTATORS[id].name).not.toBe("");
      expect(MUTATORS[id].sticker).not.toBe("");
      expect(MUTATOR_RULE_TEXT[id]).not.toBe("");
      expect(MUTATORS[id].mods.length).toBeGreaterThan(0);
      expect(
        MUTATORS[id].mods.every((mod) => ["slotBonus", "tagBonus", "cardGainMul"].includes(mod.k)),
      ).toBe(true);
    }
  });

  test("has a fixed seed vector and repeatable selection", () => {
    expect(mutatorFor("daily-20261110")).toBe("fitness");
    for (let day = 0; day < 60; day++) {
      const seed = dailySeed(new Date(Date.UTC(2026, 10, 9, 16) + day * 86400000));
      expect(mutatorFor(seed)).toBe(mutatorFor(seed));
    }
  });

  test("observes all seven rules in sixty consecutive UTC+8 days", () => {
    const ids = new Set(
      Array.from({ length: 60 }, (_, day) =>
        mutatorFor(dailySeed(new Date(Date.UTC(2026, 10, 9, 16) + day * 86400000))),
      ),
    );
    expect([...ids].sort()).toEqual([...MUTATOR_IDS].sort());
  });
});
