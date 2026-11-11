import { describe, expect, test, vi } from "vite-plus/test";

import { COMBOS } from "../../content/combos";
import { readRun, RUN_KEY, STORAGE_VERSION } from "../../store/persist";
import { BALANCE, SLOTS } from "../balance";
import { emptyBoard } from "../board";
import { combos } from "../combos";
import { comboPreview, newRun, reduce } from "../engine";
import type { Board, ComboId, RunState } from "../types";

function fixture(board: Partial<Board> = {}): RunState {
  let s = newRun(
    "ordered-combos",
    { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 },
    { daily: false, aiEnabled: false },
  );
  s = reduce(s, { t: "pickMajor", major: s.majorOptions[0]! });
  s = reduce(s, { t: "pickTalents", ids: s.talentOptions.slice(0, 2) });
  s = reduce(s, { t: "choose", index: 0 });
  s = reduce(s, { t: "ack" });
  s = reduce(s, { t: "ack" });
  s.sem = 1;
  s.turn = 1;
  s.talents = [];
  s.attrs = { xueshi: 20, renyuan: 20, tipo: 20, linggan: 20, yueli: 20 };
  s.stress = 50;
  s.money = 2000;
  s.luck = 0;
  s.family = "normal";
  s.board = { ...emptyBoard(), ...board };
  s.hand = [];
  s.placedFrom = {};
  s.resolve = [];
  s.counters = {};
  s.flags = {};
  return s;
}

const attended = { class: { skipped: false } };
const skipped = { class: { skipped: true } };

function matches(id: ComboId, board: Partial<Board>, expected: boolean) {
  expect(combos(fixture(board)).includes(id)).toBe(expected);
}

describe("ordered combos", () => {
  test("all 27 definitions include the configured ordered rewards", () => {
    expect(Object.keys(COMBOS)).toHaveLength(27);
    const C = BALANCE.combos.ordered;
    expect(COMBOS.fanhou.effects).toEqual([{ attr: "tipo", add: C.fanhou.physique }]);
    expect(COMBOS.xianku.effects).toEqual([{ attr: "renyuan", add: C.xianku.social }]);
    expect(COMBOS.zaoshui.effects).toEqual([{ attr: "tipo", add: C.zaoshui.physique }]);
  });

  test("food must immediately precede study or an attended class", () => {
    matches("fanhou", { am: { card: "eat" }, pm: { card: "lib" } }, true);
    matches("fanhou", { am: { card: "eat" }, pm: attended }, true);
    matches("fanhou", { am: { card: "lib" }, pm: { card: "eat" } }, false);
    matches("fanhou", { am: { card: "eat" }, eve: { card: "lib" } }, false);
    matches("fanhou", { am: { card: "eat" }, pm: skipped }, false);
    matches("fanhou", { am: { card: "eat" }, pm: { ...skipped, card: "lib" } }, true);
    matches("fanhou", { weekend: { card: "eat" }, zao8: { card: "lib" } }, false);
    matches("fanhou", { am: { card: "eat" }, pm: { ...attended, block: "tangping" } }, false);
    matches("fanhou", { night: { card: "eat" }, weekend: attended }, true);
  });

  test("four consecutive study cells must precede game or fun", () => {
    expect(BALANCE.combos.ordered.xianku.studySlots).toBe(4);
    matches(
      "xianku",
      { zao8: attended, am: { card: "lib" }, pm: attended, eve: attended, night: { card: "game" } },
      true,
    );
    matches(
      "xianku",
      { zao8: attended, am: attended, pm: attended, eve: attended, night: { card: "shop" } },
      true,
    );
    matches("xianku", { am: { card: "lib" }, pm: attended, eve: { card: "game" } }, false);
    matches(
      "xianku",
      { zao8: attended, am: { card: "lib" }, pm: attended, eve: { card: "game" } },
      false,
    );
    matches(
      "xianku",
      { zao8: attended, am: { card: "lib" }, pm: { card: "game" }, eve: attended, night: attended },
      false,
    );
    for (const middle of [{ block: "tangping" } as const, skipped, {}]) {
      matches(
        "xianku",
        { zao8: attended, am: middle, pm: attended, eve: attended, night: { card: "game" } },
        false,
      );
    }
    matches(
      "xianku",
      {
        zao8: attended,
        am: { ...skipped, card: "lib" },
        pm: attended,
        eve: attended,
        night: { card: "shop" },
      },
      true,
    );
    matches(
      "xianku",
      { pm: attended, eve: attended, night: attended, weekend: attended, zao8: { card: "game" } },
      false,
    );
  });

  test("afternoon or evening sport requires an actually empty night", () => {
    for (const slot of ["pm", "eve"] as const) {
      matches("zaoshui", { [slot]: { card: "run" } }, true);
      matches("zaoshui", { [slot]: { card: "run" }, night: skipped }, true);
      matches("zaoshui", { [slot]: { card: "run" }, weekend: { card: "game" } }, true);
      for (const night of [
        { card: "lib" } as const,
        { block: "tangping" } as const,
        attended,
        { ...skipped, card: "lib" } as const,
      ]) {
        matches("zaoshui", { [slot]: { card: "run" }, night }, false);
      }
    }
    matches("zaoshui", { am: { card: "run" } }, false);
  });

  test("multiple matching windows award once and settlement applies authored deltas", () => {
    const s = fixture({
      zao8: { card: "eat" },
      am: { card: "lib" },
      pm: { card: "eat" },
      eve: { card: "lib" },
    });
    expect(combos(s).filter((id) => id === "fanhou")).toHaveLength(1);
    const settled = reduce(s, { t: "commitWeek" });
    const steps = settled.resolve.filter((step) => step.combo === "fanhou");
    expect(steps).toHaveLength(1);
    expect(steps[0]).toMatchObject({
      kind: "combo",
      label: COMBOS.fanhou.name,
      sticker: COMBOS.fanhou.sticker,
    });
    expect(steps[0]!.deltas).toEqual([
      { key: "tipo", value: BALANCE.combos.ordered.fanhou.physique },
    ]);
    expect(settled.counters.combo_fanhou).toBe(1);
  });
});

describe("ordered combo settlement", () => {
  test("sleepy early attendance remains a study cell", () => {
    const s = fixture({
      zao8: attended,
      am: attended,
      pm: attended,
      eve: attended,
      night: { card: "game" },
    });
    expect(combos(s)).toContain("xianku");
    const settled = reduce(s, { t: "commitWeek" });
    expect(
      settled.resolve.find((step) => step.slot === "zao8" && step.kind === "class")?.asleep,
    ).toBe(true);
    expect(settled.counters.combo_xianku).toBe(1);
  });

  test("each ordered combo settles its own configured effects exactly once", () => {
    const boards: Record<"fanhou" | "xianku" | "zaoshui", Partial<Board>> = {
      fanhou: {
        zao8: { card: "eat" },
        am: { card: "lib" },
        pm: { card: "eat" },
        eve: { card: "lib" },
      },
      xianku: {
        zao8: attended,
        am: attended,
        pm: attended,
        eve: attended,
        night: { card: "shop" },
      },
      zaoshui: { pm: { card: "run" }, eve: { card: "run" } },
    };
    for (const id of ["fanhou", "xianku", "zaoshui"] as const) {
      const settled = reduce(fixture(boards[id]), { t: "commitWeek" });
      const steps = settled.resolve.filter((step) => step.combo === id);
      expect(steps).toHaveLength(1);
      expect(settled.counters[`combo_${id}`]).toBe(1);
      for (const effect of COMBOS[id].effects) {
        if ("attr" in effect) {
          const gain =
            effect.attr === "xueshi"
              ? Math.ceil(effect.add * BALANCE.board.studyGainMul)
              : effect.add;
          expect(steps[0]!.deltas).toContainEqual({ key: effect.attr, value: gain });
        } else if ("stress" in effect) {
          expect(steps[0]!.deltas).toContainEqual({ key: "stress", value: effect.stress });
        }
      }
    }
  });
});

describe("placement combo delta preview", () => {
  test("returns all newly active IDs in registry order, including old combos", () => {
    const s = fixture({ zao8: { card: "eat" }, pm: { card: "lib" }, eve: { card: "lib" } });
    s.hand = ["lib"];
    const hypothetical = structuredClone(s);
    hypothetical.board.am.card = "lib";
    expect(comboPreview(s, 0, "am")).toEqual(
      combos(hypothetical).filter((id) => !combos(s).includes(id)),
    );
    expect(comboPreview(s, 0, "am")).toEqual(["juan", "fanhou"]);
    s.board.weekend.card = "eat";
    s.board.night.card = "lib";
    expect(combos(s)).not.toContain("fanhou");
    s.board.pm = { card: "eat" };
    expect(combos(s)).toContain("fanhou");
    expect(comboPreview(s, 0, "am")).not.toContain("fanhou");
  });

  test("uses exactly the placement legality contract", () => {
    const s = fixture({ zao8: { card: "eat" } });
    s.hand = ["lib", null];
    expect(comboPreview(s, 0, "am")).toContain("fanhou");
    for (const hand of [-1, 1, 8]) expect(comboPreview(s, hand, "am")).toEqual([]);
    s.phase = "resolve";
    expect(comboPreview(s, 0, "am")).toEqual([]);
    s.phase = "plan";
    for (const cell of [{ card: "lib" } as const, { block: "tangping" } as const, attended]) {
      s.board.am = cell;
      expect(comboPreview(s, 0, "am")).toEqual([]);
    }
    s.board.am = skipped;
    expect(comboPreview(s, 0, "am")).toContain("fanhou");
    s.hand = ["shop"];
    s.money = 0;
    expect(comboPreview(s, 0, "am")).toEqual([]);
    s.hand = ["nighttalk"];
    s.money = 2000;
    expect(comboPreview(s, 0, "am")).toEqual([]);
  });

  test("preserves every field, all RNG streams and shared board cells", () => {
    const s = fixture({ zao8: { card: "eat" } });
    s.hand = ["lib"];
    const before = structuredClone(s);
    const board = s.board;
    const cell = s.board.am;
    for (let i = 0; i < 4; i++) for (const slot of SLOTS) comboPreview(s, 0, slot);
    expect(s).toEqual(before);
    expect(s.rng).toEqual(before.rng);
    expect(s.board).toBe(board);
    expect(s.board.am).toBe(cell);
    expect(cell.card).toBeUndefined();
    const settle = (state: RunState) =>
      reduce(reduce(state, { t: "place", hand: 0, slot: "am" }), { t: "commitWeek" });
    expect(settle(s)).toEqual(settle(before));
  });

  test("version-1 saves need no ordered-combo fields or counters", () => {
    const old = fixture({ zao8: { card: "eat" } });
    old.hand = ["lib"];
    const serialized = JSON.stringify({ ...old, v: 1 });
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => (key === RUN_KEY ? serialized : null),
      removeItem: vi.fn(),
    });
    try {
      expect(STORAGE_VERSION).toBe(1);
      const loaded = readRun();
      expect(loaded).not.toBeNull();
      const before = structuredClone(loaded!);
      expect(comboPreview(loaded!, 0, "am")).toContain("fanhou");
      combos(loaded!);
      expect(loaded).toEqual(before);
      for (const id of ["fanhou", "xianku", "zaoshui"])
        expect(loaded!.counters).not.toHaveProperty(`combo_${id}`);
      expect(Object.keys(loaded!).sort()).toEqual(Object.keys(old).sort());
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
