/** Paddle Y input: 0 = top of court, 1 = bottom */

export function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0.5;
  return Math.max(0, Math.min(1, n));
}

/** Map pointer clientY through element rect → 0–1 */
export function y01FromClientY(clientY: number, rect: DOMRect): number {
  if (rect.height <= 0) return 0.5;
  return clamp01((clientY - rect.top) / rect.height);
}

export type KeyAxes = { up: boolean; down: boolean };

export function emptyKeys(): KeyAxes {
  return { up: false, down: false };
}

/** Integrate keyboard toward top/bottom each frame */
export function integrateKeys(y01: number, keys: KeyAxes, dt: number, speed = 1.35): number {
  let v = 0;
  if (keys.up) v -= 1;
  if (keys.down) v += 1;
  if (v === 0) return y01;
  return clamp01(y01 + v * speed * dt);
}
