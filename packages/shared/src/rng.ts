/** Simple mulberry32 PRNG — pure, seedable, no Math.random in sim path */

export function nextRng(state: number): { value: number; state: number } {
  let t = (state + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, state: t >>> 0 };
}

export function randRange(state: number, min: number, max: number): { value: number; state: number } {
  const r = nextRng(state);
  return { value: min + r.value * (max - min), state: r.state };
}
