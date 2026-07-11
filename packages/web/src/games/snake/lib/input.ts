/** Keyboard + pointer aim — aim from snake head toward cursor/touch (not screen-center POV). */

import {
  ARENA_RADIUS_INITIAL,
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

/** Latest pointer position in client coordinates (viewport). */
export type PointerClient = {
  clientX: number;
  clientY: number;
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

/** Same framing as the snake render camera (no shake). */
export function viewScale(viewW: number, viewH: number): number {
  const pad = 24;
  return Math.min(viewW, viewH) / (ARENA_RADIUS_INITIAL * 2 + pad * 2);
}

/** Client (viewport) point → world coords using arena-centered camera. */
export function clientToWorld(
  clientX: number,
  clientY: number,
  el: HTMLElement,
): { x: number; y: number } {
  const rect = el.getBoundingClientRect();
  const w = rect.width;
  const h = rect.height;
  const scale = viewScale(w, h);
  const localX = clientX - rect.left;
  const localY = clientY - rect.top;
  const cx = w / 2;
  const cy = h / 2;
  return {
    x: (localX - cx) / scale,
    y: (localY - cy) / scale,
  };
}

/**
 * World heading from snake head toward a world point.
 * Dead zone near the head avoids noisy flips.
 */
export function aimFromHeadToWorld(
  headX: number,
  headY: number,
  worldX: number,
  worldY: number,
): number | null {
  const dx = worldX - headX;
  const dy = worldY - headY;
  const dead = 0.2;
  if (dx * dx + dy * dy < dead * dead) return null;
  return Math.atan2(dy, dx);
}

/** Resolve free aim: pointer → world → heading from head. */
export function aimFromPointerToHead(
  pointer: PointerClient | null,
  el: HTMLElement | null,
  head: { x: number; y: number } | null | undefined,
): number | null {
  if (!pointer || !el || !head) return null;
  const w = clientToWorld(pointer.clientX, pointer.clientY, el);
  return aimFromHeadToWorld(head.x, head.y, w.x, w.y);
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
 * Tracks cursor/touch position on the playfield (not screen-center aim).
 * - **Mouse / pen**: while over the field
 * - **Touch**: while finger is held
 *
 * Callers convert the point through `aimFromPointerToHead` using the snake head.
 * Keyboard / D-pad remain separate 4-way world headings.
 */
export function attachPointerAim(
  el: HTMLElement,
  onPoint: (point: PointerClient | null) => void,
  opts?: { isBlocked?: () => boolean },
): () => void {
  const touches = new Map<number, PointerClient>();
  let mousePoint: PointerClient | null = null;
  let mouseInside = false;

  const emit = () => {
    if (opts?.isBlocked?.()) {
      onPoint(null);
      return;
    }
    if (touches.size > 0) {
      let last: PointerClient | null = null;
      for (const p of touches.values()) last = p;
      onPoint(last);
      return;
    }
    onPoint(mouseInside ? mousePoint : null);
  };

  const clearAll = () => {
    touches.clear();
    mousePoint = null;
    mouseInside = false;
    onPoint(null);
  };

  const pointFrom = (e: PointerEvent): PointerClient => ({
    clientX: e.clientX,
    clientY: e.clientY,
  });

  const onPointerDown = (e: PointerEvent) => {
    if (opts?.isBlocked?.()) return;
    if (isSteerBlockedTarget(e.target)) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    const p = pointFrom(e);

    if (e.pointerType === "touch" || e.pointerType === "pen") {
      e.preventDefault();
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      touches.set(e.pointerId, p);
      emit();
      return;
    }

    mouseInside = true;
    mousePoint = p;
    emit();
  };

  const onPointerMove = (e: PointerEvent) => {
    if (opts?.isBlocked?.()) {
      if (touches.has(e.pointerId)) touches.delete(e.pointerId);
      emit();
      return;
    }
    if (isSteerBlockedTarget(e.target) && e.pointerType === "mouse" && !touches.has(e.pointerId)) {
      return;
    }

    const p = pointFrom(e);

    if (touches.has(e.pointerId)) {
      e.preventDefault();
      touches.set(e.pointerId, p);
      emit();
      return;
    }

    if (e.pointerType === "mouse" || e.pointerType === "pen") {
      mouseInside = true;
      mousePoint = p;
      emit();
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    if (touches.has(e.pointerId)) {
      touches.delete(e.pointerId);
      try {
        if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      emit();
    }
  };

  const onPointerEnter = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    if (opts?.isBlocked?.()) return;
    mouseInside = true;
    mousePoint = pointFrom(e);
    emit();
  };

  const onPointerLeave = (e: PointerEvent) => {
    if (e.pointerType === "mouse" || e.pointerType === "pen") {
      if (!touches.has(e.pointerId)) {
        mouseInside = false;
        mousePoint = null;
        emit();
      }
    }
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
  el.addEventListener("pointerenter", onPointerEnter);
  el.addEventListener("pointerleave", onPointerLeave);
  window.addEventListener("blur", onBlur);
  document.addEventListener("visibilitychange", onVisibility);

  return () => {
    el.removeEventListener("pointerdown", onPointerDown);
    el.removeEventListener("pointermove", onPointerMove);
    el.removeEventListener("pointerup", onPointerUp);
    el.removeEventListener("pointercancel", onPointerUp);
    el.removeEventListener("lostpointercapture", onPointerUp);
    el.removeEventListener("pointerenter", onPointerEnter);
    el.removeEventListener("pointerleave", onPointerLeave);
    window.removeEventListener("blur", onBlur);
    document.removeEventListener("visibilitychange", onVisibility);
    clearAll();
  };
}
