import { beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { flushStats } from "../stats";
import type { PendingStats } from "../stats-queue";

const mocks = vi.hoisted(() => ({ submit: vi.fn(), getState: vi.fn(), date: vi.fn() }));
vi.mock("../rpc", () => ({ api: { client: { stats: { submit: mocks.submit } } } }));
vi.mock("@/store/meta", () => ({ useMeta: { getState: mocks.getState } }));
vi.mock("../date", () => ({ shanghaiDate: mocks.date }));

interface Result {
  all: Record<string, number>;
  daily: Record<string, number> | null;
}
const result: Result = { all: { ordinary: 1, _total: 1 }, daily: null };
const entry = (runId: string, daily = false): PendingStats => ({
  runId,
  endingId: "ordinary",
  daily,
  date: "20261111",
});
function deferred() {
  return Promise.withResolvers<Result>();
}
let queue: PendingStats[];
let clientId: string;
const acknowledge = vi.fn((runId: string) => {
  queue = queue.filter((pending) => pending.runId !== runId);
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.submit.mockReset().mockResolvedValue(result);
  mocks.date.mockReturnValue("20261111");
  queue = [entry("a")];
  clientId = "client";
  mocks.getState.mockImplementation(() => ({
    pendingStats: queue,
    clientId,
    removePendingStats: acknowledge,
  }));
});

describe("stats flush", () => {
  test("overlapping calls share a promise and submit once", async () => {
    const request = deferred();
    mocks.submit.mockReturnValueOnce(request.promise);
    const first = flushStats();
    const second = flushStats();
    expect(second).toBe(first);
    expect(mocks.submit).not.toHaveBeenCalled();
    await Promise.resolve();
    expect(mocks.submit).toHaveBeenCalledTimes(1);
    request.resolve(result);
    expect(await first).toEqual(new Map([["a", result]]));
    expect(queue).toEqual([]);
    expect(acknowledge).toHaveBeenCalledExactlyOnceWith("a");
  });

  test("a failed entry is retained unchanged and a later flight retries it", async () => {
    queue = [entry("a", true)];
    const original = structuredClone(queue);
    mocks.submit.mockRejectedValueOnce(new Error("offline"));
    expect(await flushStats()).toEqual(new Map());
    expect(queue).toEqual(original);
    expect(acknowledge).not.toHaveBeenCalled();
    expect(await flushStats()).toEqual(new Map([["a", result]]));
    expect(mocks.submit).toHaveBeenCalledTimes(2);
    expect(queue).toEqual([]);
  });

  test("failure does not block other entries and only success is acknowledged", async () => {
    queue = [entry("a"), entry("b")];
    mocks.submit.mockRejectedValueOnce(new Error("offline"));
    expect(await flushStats()).toEqual(new Map([["b", result]]));
    expect(queue).toEqual([entry("a")]);
    expect(acknowledge).toHaveBeenCalledExactlyOnceWith("b");
    expect(mocks.submit).toHaveBeenCalledTimes(2);
  });

  test("stale daily entries submit without a date and retain original eligibility on failure", async () => {
    queue = [entry("a", true)];
    mocks.date.mockReturnValue("20261112");
    mocks.submit.mockRejectedValueOnce(new Error("offline"));
    await flushStats();
    expect(mocks.submit).toHaveBeenCalledWith({
      runId: "a",
      clientId: "client",
      endingId: "ordinary",
      daily: false,
    });
    expect(queue).toEqual([entry("a", true)]);
  });

  test("reads today's date and current client ID separately for each attempt", async () => {
    queue = [entry("a", true), entry("b", true)];
    const request = deferred();
    mocks.submit.mockReturnValueOnce(request.promise);
    const flight = flushStats();
    await Promise.resolve();
    mocks.date.mockReturnValue("20261112");
    clientId = "new-client";
    request.resolve(result);
    await flight;
    expect(mocks.submit.mock.calls.map(([payload]) => payload)).toEqual([
      { runId: "a", clientId: "client", endingId: "ordinary", daily: true },
      { runId: "b", clientId: "new-client", endingId: "ordinary", daily: false },
    ]);
  });

  test("drains an entry appended during an active request", async () => {
    const request = deferred();
    mocks.submit.mockReturnValueOnce(request.promise);
    const flight = flushStats();
    await Promise.resolve();
    queue = [...queue, entry("b")];
    request.resolve(result);
    expect(await flight).toEqual(
      new Map([
        ["a", result],
        ["b", result],
      ]),
    );
    expect(queue).toEqual([]);
    expect(mocks.submit).toHaveBeenCalledTimes(2);
  });

  test("acknowledgement preserves unrelated live entries and does not restore removed ones", async () => {
    const request = deferred();
    queue = [entry("a"), entry("removed")];
    mocks.submit.mockReturnValueOnce(request.promise).mockRejectedValueOnce(new Error("offline"));
    const flight = flushStats();
    await Promise.resolve();
    queue = [entry("a"), entry("new")];
    request.resolve(result);
    expect(await flight).toEqual(new Map([["a", result]]));
    expect(queue).toEqual([entry("new")]);
    expect(mocks.submit.mock.calls.map(([payload]) => payload.runId)).toEqual(["a", "new"]);
  });

  test("empty startup flush coalesces with a same-turn ending enqueue", async () => {
    queue = [];
    const startup = flushStats();
    queue = [entry("ending")];
    expect(flushStats()).toBe(startup);
    expect(await startup).toEqual(new Map([["ending", result]]));
  });

  test("a fresh later flight has no cached results", async () => {
    const first = flushStats();
    await first;
    const empty = flushStats();
    expect(empty).not.toBe(first);
    expect(await empty).toEqual(new Map());
    queue = [entry("a")];
    expect(await flushStats()).toEqual(new Map([["a", result]]));
    expect(mocks.submit).toHaveBeenCalledTimes(2);
  });

  test("an unexpected drain error releases the flight for a later retry", async () => {
    mocks.getState.mockImplementationOnce(() => {
      throw new Error("unexpected");
    });
    await expect(flushStats()).rejects.toThrow("unexpected");
    expect(await flushStats()).toEqual(new Map([["a", result]]));
  });
});
