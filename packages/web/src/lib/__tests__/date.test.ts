import { expect, test } from "vite-plus/test";

import { dailySeed, shanghaiDate } from "../date";

test.each([
  { utc: "2026-11-10T15:59:59Z", date: "20261110", seed: "daily-20261110" },
  { utc: "2026-11-10T16:00:00Z", date: "20261111", seed: "daily-20261111" },
])("UTC+8 date and daily seed are stable at $utc", ({ utc, date, seed }) => {
  const instant = new Date(utc);
  expect(shanghaiDate(instant)).toBe(date);
  expect(dailySeed(instant)).toBe(seed);
  expect(shanghaiDate(instant)).toBe(date);
  expect(dailySeed(instant)).toBe(seed);
});
