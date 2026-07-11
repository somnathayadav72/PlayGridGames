"use client";

import { useCallback, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

type Props = {
  /** Stick: x = turn (-1..1), y = throttle (-1..1, -y is forward for screen-up) */
  onStick: (v: { throttle: number; turn: number } | null) => void;
  onFire: (down: boolean) => void;
};

const BASE = 120;
const KNOB = 50;
const MAX_R = (BASE - KNOB) / 2 - 4;

/**
 * Mobile-only: left analog (drive/turn) + right fire button.
 */
export function TankMobileControls({ onStick, onFire }: Props) {
  const baseRef = useRef<HTMLDivElement>(null);
  const activeId = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);
  const [firing, setFiring] = useState(false);

  const releaseStick = useCallback(() => {
    activeId.current = null;
    setKnob({ x: 0, y: 0 });
    setStickActive(false);
    onStick(null);
  }, [onStick]);

  const applyStick = useCallback(
    (clientX: number, clientY: number) => {
      const el = baseRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const len = Math.hypot(dx, dy);
      if (len > MAX_R && len > 0) {
        dx = (dx / len) * MAX_R;
        dy = (dy / len) * MAX_R;
      }
      setKnob({ x: dx, y: dy });
      const n = Math.hypot(dx, dy);
      if (n < 10) {
        onStick(null);
        return;
      }
      // Screen: up = forward (throttle +), right = turn +
      const turn = dx / MAX_R;
      const throttle = -dy / MAX_R;
      onStick({
        throttle: Math.max(-1, Math.min(1, throttle)),
        turn: Math.max(-1, Math.min(1, turn)),
      });
    },
    [onStick],
  );

  const onStickDown = (e: ReactPointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* */
    }
    activeId.current = e.pointerId;
    setStickActive(true);
    applyStick(e.clientX, e.clientY);
  };

  const onStickMove = (e: ReactPointerEvent) => {
    if (activeId.current !== e.pointerId) return;
    e.preventDefault();
    applyStick(e.clientX, e.clientY);
  };

  const onStickUp = (e: ReactPointerEvent) => {
    if (activeId.current !== e.pointerId) return;
    releaseStick();
  };

  const fireDown = (e: ReactPointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* */
    }
    setFiring(true);
    onFire(true);
  };

  const fireUp = () => {
    setFiring(false);
    onFire(false);
  };

  return (
    <div
      className="touch-game-controls pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between px-3 md:hidden"
      style={{ paddingBottom: "max(0.85rem, env(safe-area-inset-bottom))" }}
      data-no-steer
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Analog */}
      <div
        ref={baseRef}
        className="pointer-events-auto relative touch-none select-none"
        style={{ width: BASE, height: BASE }}
        onPointerDown={onStickDown}
        onPointerMove={onStickMove}
        onPointerUp={onStickUp}
        onPointerCancel={onStickUp}
        onLostPointerCapture={releaseStick}
        role="slider"
        aria-label="Drive stick — drag to move and turn"
      >
        <div
          className={[
            "absolute inset-0 rounded-full border border-white/15 bg-white/[0.08] shadow-[0_8px_24px_rgba(0,0,0,0.35)] backdrop-blur-md",
            stickActive ? "bg-white/[0.12]" : "",
          ].join(" ")}
        />
        <div className="pointer-events-none absolute inset-[18%] rounded-full border border-white/10" />
        <div
          className={[
            "pointer-events-none absolute left-1/2 top-1/2 rounded-full",
            stickActive
              ? "bg-gradient-to-b from-[#7CB342] to-[#5a8f2e]"
              : "bg-gradient-to-b from-white/35 to-white/18",
          ].join(" ")}
          style={{
            width: KNOB,
            height: KNOB,
            marginLeft: -KNOB / 2,
            marginTop: -KNOB / 2,
            transform: `translate(${knob.x}px, ${knob.y}px)`,
            boxShadow: stickActive
              ? "0 0 20px rgba(124, 179, 66, 0.45), 0 4px 16px rgba(0,0,0,0.4)"
              : "0 4px 16px rgba(0,0,0,0.35)",
          }}
        />
      </div>

      {/* Fire */}
      <button
        type="button"
        className={[
          "pointer-events-auto touch-game-btn flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full border text-sm font-semibold shadow-[0_8px_24px_rgba(0,0,0,0.35)] backdrop-blur-md",
          "font-[family-name:var(--font-space)]",
          firing
            ? "border-[#FFE9A8]/50 bg-[#FFE9A8]/30 text-[#1A0F1F]"
            : "border-white/20 bg-white/14 text-[#FFE9A8] active:bg-white/25",
        ].join(" ")}
        style={
          firing
            ? { boxShadow: "0 0 24px rgba(255, 233, 168, 0.45)" }
            : undefined
        }
        onPointerDown={fireDown}
        onPointerUp={fireUp}
        onPointerCancel={fireUp}
        onLostPointerCapture={fireUp}
        onContextMenu={(e) => e.preventDefault()}
        aria-label="Fire"
      >
        FIRE
      </button>
    </div>
  );
}
