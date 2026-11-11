import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { newRun } from "@/game/engine";
import type { MetaSnapshot } from "@/game/types";
import { validRun } from "@/game/validate";

import { readRun, RUN_KEY, STORAGE_VERSION, writeRun } from "../persist";

const META: MetaSnapshot = { runs: 0, lastRun: null, legacy: [], regretsResolved: 0 };
const fresh = () =>
  newRun("persistence", META, { runId: "persist-run", daily: false, aiEnabled: false });

let items: Map<string, string>;
const storage = {
  getItem: vi.fn((key: string): string | null => items.get(key) ?? null),
  setItem: vi.fn((key: string, value: string) => {
    items.set(key, value);
  }),
  removeItem: vi.fn((key: string) => {
    items.delete(key);
  }),
};

beforeEach(() => {
  vi.resetModules();
  items = new Map();
  vi.stubGlobal("localStorage", storage);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe("run persistence", () => {
  test("round-trips a real run without changing its data", () => {
    const run = fresh();
    expect(writeRun(run)).toBe(true);
    expect(readRun()).toEqual(run);
  });

  test("corrupt JSON returns null", () => {
    items.set(RUN_KEY, "{broken");
    expect(readRun()).toBeNull();
  });

  test.each([[], {}, { v: STORAGE_VERSION }, { ...fresh(), v: STORAGE_VERSION + 1 }])(
    "rejects an unsupported version or incomplete shape: %j",
    (value) => {
      items.set(RUN_KEY, JSON.stringify(value));
      expect(readRun()).toBeNull();
    },
  );

  test("a failed storage write is optional", () => {
    storage.setItem.mockImplementationOnce(() => {
      throw new Error("storage full");
    });
    expect(writeRun(fresh())).toBe(false);
  });

  test("a failed storage read returns null", () => {
    storage.getItem.mockImplementationOnce(() => {
      throw new Error("storage unavailable");
    });
    expect(readRun()).toBeNull();
  });

  test.each(["majorOptions", "attrs", "npcs", "board", "meta"] as const)(
    "the live validator rejects missing required %s",
    (field) => {
      const run = fresh();
      expect(validRun(run)).toBe(true);
      Reflect.deleteProperty(run, field);
      expect(validRun(run)).toBe(false);
      items.set(RUN_KEY, JSON.stringify(run));
      expect(readRun()).toBeNull();
      expect(items.has(RUN_KEY)).toBe(false);
    },
  );
});

// Dynamic imports initialize the singleton only after each storage stub is installed.
describe("game store lifecycle", () => {
  test("restores the persisted run on import", async () => {
    const run = fresh();
    writeRun(run);
    const { useGame } = await import("../game");
    expect(useGame.getState().run).toEqual(run);
  });

  test("start, legal dispatch and abandon persist each state", async () => {
    const { useGame } = await import("../game");
    useGame.getState().start("daily-20261111", true);
    const started = useGame.getState().run!;
    expect(started).toMatchObject({ seed: "daily-20261111", daily: true, phase: "letter" });
    expect(started.runId).toEqual(expect.any(String));
    expect(readRun()).toEqual(started);

    useGame.getState().dispatch({ t: "pickMajor", major: started.majorOptions[0]! });
    const advanced = useGame.getState().run!;
    expect(advanced.phase).toBe("talents");
    expect(advanced.runId).toBe(started.runId);
    expect(readRun()).toEqual(advanced);

    useGame.getState().abandon();
    expect(useGame.getState().run).toBeNull();
    expect(readRun()).toBeNull();
    expect(items.has(RUN_KEY)).toBe(false);
  });
});
