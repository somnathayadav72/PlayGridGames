/** World units — full height always framed by the camera. */
export const WORLD_H = 12;
export const PLAYER_SIZE = 0.38;
/**
 * Forward speed curve (units / second).
 * Starts gentle so you learn the 45° feel, then builds as you go.
 */
export const SPEED_START = 3.6;
export const SPEED_MID = 5.8;
export const SPEED_MAX = 7.6;
/** Progress (0..1) where speed reaches mid / max. */
export const SPEED_MID_AT = 0.28;
export const SPEED_MAX_AT = 0.72;
/** @deprecated use speedAtProgress — kept for any external refs */
export const FORWARD_SPEED = SPEED_MID;
export const VERTICAL_SPEED = SPEED_MID;
export const TICK_HZ = 120;
export const TICK_DT = 1 / TICK_HZ;
/** Small collision inset so corners feel fair. */
export const HIT_INSET = 0.05;
/** Start-of-run invuln so spawn geometry never one-frames you. */
export const SPAWN_GRACE_SEC = 0.18;
/** Brief freeze on death before auto-restart. */
export const DEATH_HOLD_SEC = 0.5;

/** Current forward (and matching vertical) speed at level progress 0..1. */
export function speedAtProgress(progress: number): number {
  const p = Math.min(1, Math.max(0, progress));
  if (p <= SPEED_MID_AT) {
    const t = SPEED_MID_AT <= 0 ? 1 : p / SPEED_MID_AT;
    return lerp(SPEED_START, SPEED_MID, smooth(t));
  }
  if (p <= SPEED_MAX_AT) {
    const t = (p - SPEED_MID_AT) / (SPEED_MAX_AT - SPEED_MID_AT);
    return lerp(SPEED_MID, SPEED_MAX, smooth(t));
  }
  return SPEED_MAX;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function smooth(t: number) {
  // smoothstep
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}
