/** Paddle Y input: 0 = top of court, 1 = bottom — drag-only, mapped to the play court. */

import { COURT_H, COURT_W } from "@game-arena/pong-shared";

export function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0.5;
  return Math.max(0, Math.min(1, n));
}

/**
 * Letterboxed court rect inside the wrap element (same math as drawPong).
 * Client coords relative to the viewport.
 */
export function courtScreenRect(wrapRect: DOMRect): {
  left: number;
  top: number;
  width: number;
  height: number;
  scale: number;
} {
  const w = wrapRect.width;
  const h = wrapRect.height;
  const scale = Math.min(w / COURT_W, h / COURT_H);
  const cw = COURT_W * scale;
  const ch = COURT_H * scale;
  const left = wrapRect.left + (w - cw) / 2;
  const top = wrapRect.top + (h - ch) / 2;
  return { left, top, width: cw, height: ch, scale };
}

/**
 * Map pointer Y → paddle 0–1 using the **visible court**, not the full screen.
 * Top of play area = 0, bottom of play area = 1.
 */
export function y01FromClientY(clientY: number, wrapRect: DOMRect): number {
  const court = courtScreenRect(wrapRect);
  if (court.height <= 0) return 0.5;
  return clamp01((clientY - court.top) / court.height);
}

/** @deprecated alias — full-element mapping removed; always court-based */
export function y01FromClientYFull(clientY: number, rect: DOMRect): number {
  return y01FromClientY(clientY, rect);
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

export type PaddleDragOpts = {
  getY01: () => number;
  setY01: (y01: number) => void;
  isBlocked?: () => boolean;
};

/**
 * Drag-only paddle control mapped to the **playing court** (not full screen).
 * Hold and drag: paddle Y matches the pointer on the court —
 * top of the court box = top of travel, bottom of court = bottom.
 */
export function attachPaddleDrag(el: HTMLElement, opts: PaddleDragOpts): () => void {
  const active = new Set<number>();

  const blocked = () => opts.isBlocked?.() ?? false;

  const apply = (clientY: number) => {
    const rect = el.getBoundingClientRect();
    // Court-mapped: pointer on court edge = paddle at end (no need to hit screen edge)
    opts.setY01(y01FromClientY(clientY, rect));
  };

  const onDown = (e: PointerEvent) => {
    if (blocked()) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (e.target instanceof Element && e.target.closest("button, a, input, [data-no-steer]")) {
      return;
    }
    e.preventDefault();
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    active.add(e.pointerId);
    el.style.cursor = "grabbing";
    apply(e.clientY);
  };

  const onMove = (e: PointerEvent) => {
    if (!active.has(e.pointerId)) return;
    if (blocked()) {
      active.delete(e.pointerId);
      el.style.cursor = "grab";
      return;
    }
    e.preventDefault();
    apply(e.clientY);
  };

  const onUp = (e: PointerEvent) => {
    if (!active.has(e.pointerId)) return;
    active.delete(e.pointerId);
    try {
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    if (active.size === 0) el.style.cursor = "grab";
  };

  const onBlur = () => {
    active.clear();
    el.style.cursor = "grab";
  };

  el.style.cursor = "grab";
  el.addEventListener("pointerdown", onDown);
  el.addEventListener("pointermove", onMove);
  el.addEventListener("pointerup", onUp);
  el.addEventListener("pointercancel", onUp);
  el.addEventListener("lostpointercapture", onUp);
  window.addEventListener("blur", onBlur);

  return () => {
    el.removeEventListener("pointerdown", onDown);
    el.removeEventListener("pointermove", onMove);
    el.removeEventListener("pointerup", onUp);
    el.removeEventListener("pointercancel", onUp);
    el.removeEventListener("lostpointercapture", onUp);
    window.removeEventListener("blur", onBlur);
    active.clear();
    el.style.cursor = "";
  };
}
