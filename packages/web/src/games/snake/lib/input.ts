/** Keyboard + touch / click aim helpers (4-way screen directions) */

import {
  TURN_SENSITIVITY_DEFAULT,
  TURN_SENSITIVITY_MAX,
  TURN_SENSITIVITY_MIN,
  screenDirToAngle,
  type ScreenDir,
} from "@snack/shared";

export type { ScreenDir };

export type DirState = {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
};

export function emptyDirState(): DirState {
  return { up: false, down: false, left: false, right: false };
}

/** Map held cardinals → one screen direction (dominant axis). */
export function dirFromState(s: DirState): ScreenDir | null {
  const dx = (s.right ? 1 : 0) - (s.left ? 1 : 0);
  const dy = (s.down ? 1 : 0) - (s.up ? 1 : 0);
  if (dx === 0 && dy === 0) return null;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? "right" : "left";
  return dy > 0 ? "down" : "up";
}

export function aimFromDir(dir: ScreenDir | null): number | null {
  return dir === null ? null : screenDirToAngle(dir);
}

export function clampSensitivity(v: number): number {
  if (!Number.isFinite(v)) return TURN_SENSITIVITY_DEFAULT;
  return Math.max(TURN_SENSITIVITY_MIN, Math.min(TURN_SENSITIVITY_MAX, v));
}

/** Pick cardinal from point vs element center (dominant axis). */
function dirFromClientPoint(
  clientX: number,
  clientY: number,
  rect: DOMRect,
): ScreenDir {
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const dx = clientX - cx;
  const dy = clientY - cy;
  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? "left" : "right";
  return dy < 0 ? "up" : "down";
}

function isSteerBlockedTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      "button, a, input, select, textarea, label, [data-no-steer], .touch-game-controls",
    ),
  );
}

/**
 * Hold on the playfield: aim toward the cardinal of the press vs center
 * (phone touch + mouse click-hold). Multi-pointer: last active wins.
 */
export function attachScreenAim(
  el: HTMLElement,
  onAim: (dir: ScreenDir | null) => void,
  opts?: { isBlocked?: () => boolean },
): () => void {
  const pointers = new Map<number, ScreenDir>();

  const emit = () => {
    // Prefer most recently updated pointer
    if (pointers.size === 0) {
      onAim(null);
      return;
    }
    let last: ScreenDir | null = null;
    for (const d of pointers.values()) last = d;
    onAim(last);
  };

  const clearAll = () => {
    if (pointers.size === 0) return;
    pointers.clear();
    onAim(null);
  };

  const onPointerDown = (e: PointerEvent) => {
    if (opts?.isBlocked?.()) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (isSteerBlockedTarget(e.target)) return;
    e.preventDefault();
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    const rect = el.getBoundingClientRect();
    pointers.set(e.pointerId, dirFromClientPoint(e.clientX, e.clientY, rect));
    emit();
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!pointers.has(e.pointerId)) return;
    if (opts?.isBlocked?.()) {
      clearAll();
      return;
    }
    const rect = el.getBoundingClientRect();
    pointers.set(e.pointerId, dirFromClientPoint(e.clientX, e.clientY, rect));
    emit();
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    try {
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    emit();
  };

  const onBlur = () => clearAll();
  const onVisibility = () => {
    if (document.hidden) clearAll();
  };

  el.addEventListener("pointerdown", onPointerDown);
  el.addEventListener("pointermove", onPointerMove);
  el.addEventListener("pointerup", onPointerUp);
  el.addEventListener("pointercancel", onPointerUp);
  el.addEventListener("lostpointercapture", onPointerUp);
  window.addEventListener("blur", onBlur);
  document.addEventListener("visibilitychange", onVisibility);

  return () => {
    el.removeEventListener("pointerdown", onPointerDown);
    el.removeEventListener("pointermove", onPointerMove);
    el.removeEventListener("pointerup", onPointerUp);
    el.removeEventListener("pointercancel", onPointerUp);
    el.removeEventListener("lostpointercapture", onPointerUp);
    window.removeEventListener("blur", onBlur);
    document.removeEventListener("visibilitychange", onVisibility);
    clearAll();
  };
}
