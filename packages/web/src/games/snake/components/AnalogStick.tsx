"use client";

import { useCallback, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

type Props = {
  /** Unit vector in screen space (+x right, +y down), or null when released. */
  onVector: (v: { x: number; y: number } | null) => void;
};

const BASE = 112;
const KNOB = 48;
const MAX_R = (BASE - KNOB) / 2 - 4;

/**
 * On-screen analog stick — glass dusk style, safe-area aware.
 * Drag from center; angle steers the snake (world heading = atan2(y, x)).
 */
export function AnalogStick({ onVector }: Props) {
  const baseRef = useRef<HTMLDivElement>(null);
  const activeId = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const release = useCallback(() => {
    activeId.current = null;
    setKnob({ x: 0, y: 0 });
    setActive(false);
    onVector(null);
  }, [onVector]);

  const applyAt = useCallback(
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
      if (n < 8) {
        // dead zone near center — coast
        onVector(null);
        return;
      }
      onVector({ x: dx / MAX_R, y: dy / MAX_R });
    },
    [onVector],
  );

  const onPointerDown = (e: ReactPointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    activeId.current = e.pointerId;
    setActive(true);
    applyAt(e.clientX, e.clientY);
  };

  const onPointerMove = (e: ReactPointerEvent) => {
    if (activeId.current !== e.pointerId) return;
    e.preventDefault();
    applyAt(e.clientX, e.clientY);
  };

  const onPointerUp = (e: ReactPointerEvent) => {
    if (activeId.current !== e.pointerId) return;
    release();
  };

  return (
    <div
      className="touch-game-controls pointer-events-none absolute z-20"
      style={{
        left: "max(0.75rem, env(safe-area-inset-left))",
        bottom: "max(0.85rem, env(safe-area-inset-bottom))",
      }}
      data-no-steer
      onContextMenu={(e) => e.preventDefault()}
    >
      <div
        ref={baseRef}
        className="pointer-events-auto relative touch-none select-none"
        style={{ width: BASE, height: BASE }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onLostPointerCapture={release}
        role="slider"
        aria-label="Analog stick — drag to steer"
        aria-valuetext={active ? "steering" : "neutral"}
      >
        {/* Base ring */}
        <div
          className={[
            "absolute inset-0 rounded-full border border-white/15 bg-white/[0.08] shadow-[0_8px_24px_rgba(0,0,0,0.35)] backdrop-blur-md",
            active ? "bg-white/[0.12]" : "",
          ].join(" ")}
        />
        {/* Crosshair guide */}
        <div className="pointer-events-none absolute inset-[18%] rounded-full border border-white/10" />
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-px w-8 -translate-x-1/2 -translate-y-1/2 bg-white/15" />
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-8 w-px -translate-x-1/2 -translate-y-1/2 bg-white/15" />
        {/* Knob */}
        <div
          className={[
            "pointer-events-none absolute left-1/2 top-1/2 rounded-full shadow-[0_4px_16px_rgba(0,0,0,0.4)]",
            active
              ? "bg-gradient-to-b from-[#5FD9C6] to-[#3aa896]"
              : "bg-gradient-to-b from-white/35 to-white/18",
          ].join(" ")}
          style={{
            width: KNOB,
            height: KNOB,
            marginLeft: -KNOB / 2,
            marginTop: -KNOB / 2,
            transform: `translate(${knob.x}px, ${knob.y}px)`,
            boxShadow: active
              ? "0 0 20px rgba(95, 217, 198, 0.45), 0 4px 16px rgba(0,0,0,0.4)"
              : undefined,
          }}
        />
      </div>
    </div>
  );
}
