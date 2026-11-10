/** Calendar day in UTC+8, independent of the player's browser timezone. */
export function shanghaiDate(date: Date = new Date()): string {
  return new Date(date.getTime() + 8 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10)
    .replaceAll("-", "");
}

export function dailySeed(date: Date = new Date()): string {
  return `daily-${shanghaiDate(date)}`;
}
