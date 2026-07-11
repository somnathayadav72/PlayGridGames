/** Shared keyboard + touch turn helpers */

import {
  TURN_SENSITIVITY_DEFAULT,
  TURN_SENSITIVITY_MAX,
  TURN_SENSITIVITY_MIN,
} from "@snack/shared";

export type TurnDir = -1 | 0 | 1;

export function turnFromKeys(left: boolean, right: boolean): TurnDir {
  if (left && !right) return -1;
  if (right && !left) return 1;
  return 0;
}

/** Scale discrete left/right by client sensitivity (clamped). */
export function scaleTurn(dir: TurnDir, sensitivity: number): number {
  const s = Number.isFinite(sensitivity) ? sensitivity : TURN_SENSITIVITY_DEFAULT;
  const clamped = Math.max(TURN_SENSITIVITY_MIN, Math.min(TURN_SENSITIVITY_MAX, s));
  return dir * clamped;
}

export function turnFromKeysScaled(
  left: boolean,
  right: boolean,
  sensitivity: number,
): number {
  return scaleTurn(turnFromKeys(left, right), sensitivity);
}

export type SwipeState = {
  active: boolean;
  x0: number;
  y0: number;
};

export function attachSwipe(
  el: HTMLElement,
  onTurn: (dir: TurnDir) => void,
): () => void {
  const st: SwipeState = { active: false, x0: 0, y0: 0 };

  const start = (x: number, y: number) => {
    st.active = true;
    st.x0 = x;
    st.y0 = y;
  };
  const move = (x: number) => {
    if (!st.active) return;
    const dx = x - st.x0;
    if (Math.abs(dx) < 18) {
      onTurn(0);
      return;
    }
    onTurn(dx < 0 ? -1 : 1);
  };
  const end = () => {
    st.active = false;
    onTurn(0);
  };

  const onTouchStart = (e: TouchEvent) => {
    const t = e.changedTouches[0];
    if (t) start(t.clientX, t.clientY);
  };
  const onTouchMove = (e: TouchEvent) => {
    const t = e.changedTouches[0];
    if (t) {
      move(t.clientX);
      e.preventDefault();
    }
  };
  const onTouchEnd = () => end();

  el.addEventListener("touchstart", onTouchStart, { passive: true });
  el.addEventListener("touchmove", onTouchMove, { passive: false });
  el.addEventListener("touchend", onTouchEnd);
  el.addEventListener("touchcancel", onTouchEnd);

  return () => {
    el.removeEventListener("touchstart", onTouchStart);
    el.removeEventListener("touchmove", onTouchMove);
    el.removeEventListener("touchend", onTouchEnd);
    el.removeEventListener("touchcancel", onTouchEnd);
  };
}
