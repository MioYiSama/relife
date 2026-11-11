import { describe, expect, test } from "vite-plus/test";

import {
  enqueuePendingStats,
  normalizePendingStats,
  PENDING_STATS_CAP,
  removePendingStats,
  statsPayload,
  type PendingStats,
} from "../stats-queue";

const entry = (runId = "run", daily = true): PendingStats => ({
  runId,
  endingId: "ordinary",
  daily,
  date: "20261111",
});

describe("pending stats queue", () => {
  test.each([
    undefined,
    null,
    {},
    "invalid",
    [
      null,
      {},
      { ...entry(), date: "2026-11-11" },
      { ...entry(), daily: 1 },
      { ...entry(), endingId: "INVALID" },
      { ...entry(), runId: "" },
    ],
  ])("normalizes missing and malformed data %j", (value) => {
    expect(normalizePendingStats(value)).toEqual([]);
  });

  test("normalization preserves insertion order and the first duplicate", () => {
    const input = [entry("a"), entry("b"), { ...entry("a", false), date: "20261112" }];
    const before = structuredClone(input);
    expect(normalizePendingStats(input)).toEqual(input.slice(0, 2));
    expect(input).toEqual(before);
  });

  test("enqueue appends without changing its inputs", () => {
    const queue = [entry("a")];
    const next = entry("b");
    expect(enqueuePendingStats(queue, next)).toEqual([entry("a"), entry("b")]);
    expect(queue).toEqual([entry("a")]);
    expect(next).toEqual(entry("b"));
  });

  test("duplicate enqueue preserves date, eligibility, order and capacity", () => {
    const queue = [entry("a"), entry("b")];
    expect(enqueuePendingStats(queue, { ...entry("a", false), date: "20261112" })).toEqual(queue);
    expect(queue).toEqual([entry("a"), entry("b")]);
  });

  test("keeps 20 entries and drops the oldest at 21", () => {
    const queue = Array.from({ length: PENDING_STATS_CAP }, (_, i) => entry(String(i)));
    const overflow = [...queue, entry("20")];
    expect(normalizePendingStats(queue)).toEqual(queue);
    expect(normalizePendingStats(overflow)).toEqual(overflow.slice(1));
    expect(enqueuePendingStats(queue, entry("20"))).toEqual(overflow.slice(1));
    expect(queue).toHaveLength(20);
    expect(overflow).toHaveLength(21);
  });

  test("removes only an acknowledged ID and leaves unknown IDs unchanged", () => {
    const queue = [entry("a"), entry("b")];
    expect(removePendingStats(queue, "a")).toEqual([entry("b")]);
    expect(removePendingStats(queue, "unknown")).toEqual(queue);
    expect(queue).toEqual([entry("a"), entry("b")]);
  });

  test.each([
    [true, "20261111", true],
    [true, "20261112", false],
    [false, "20261111", false],
  ])("daily %s on %s submits daily %s without mutating the entry", (daily, today, expected) => {
    const pending = entry("run", daily);
    expect(statsPayload(pending, "client", today)).toEqual({
      runId: "run",
      clientId: "client",
      endingId: "ordinary",
      daily: expected,
    });
    expect(pending).toEqual(entry("run", daily));
  });
});
