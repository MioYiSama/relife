import type { RngState, RngStream, RunState } from "./types";
export const STREAMS: RngStream[] = [
  "intake",
  "deck",
  "class",
  "roll",
  "events",
  "checks",
  "finals",
  "misc",
];
export function xmur3(str: string): () => number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
}
export function sfc32(s: RngState): number {
  let [a, b, c, d] = s;
  const t = (((a + b) | 0) + d) | 0;
  d = (d + 1) | 0;
  a = b ^ (b >>> 9);
  b = (c + (c << 3)) | 0;
  c = (c << 21) | (c >>> 11);
  c = (c + t) | 0;
  s[0] = a >>> 0;
  s[1] = b >>> 0;
  s[2] = c >>> 0;
  s[3] = d >>> 0;
  return (t >>> 0) / 4294967296;
}
export function createRng(seed: string): Record<RngStream, RngState> {
  return Object.fromEntries(
    STREAMS.map((k) => {
      const h = xmur3(seed + ":" + k);
      return [k, [h(), h(), h(), h()]];
    }),
  ) as Record<RngStream, RngState>;
}
export function random(s: Pick<RunState, "rng">, stream: RngStream): number {
  return sfc32(s.rng[stream]);
}
export function int(s: Pick<RunState, "rng">, stream: RngStream, min: number, max: number): number {
  return min + Math.floor(random(s, stream) * (max - min + 1));
}
export function pick<T>(s: Pick<RunState, "rng">, stream: RngStream, items: readonly T[]): T {
  return items[int(s, stream, 0, items.length - 1)]!;
}
export function weighted<T>(
  s: Pick<RunState, "rng">,
  stream: RngStream,
  items: readonly T[],
  weight: (v: T) => number,
): T {
  let n = random(s, stream) * items.reduce((a, v) => a + weight(v), 0);
  for (const v of items) {
    n -= weight(v);
    if (n < 0) return v;
  }
  return items[items.length - 1]!;
}
export function shuffle<T>(s: Pick<RunState, "rng">, stream: RngStream, items: readonly T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = int(s, stream, 0, i);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
export function chance(s: Pick<RunState, "rng">, stream: RngStream, p: number): boolean {
  return random(s, stream) < p;
}
