"use client";

import { useEffect, useState } from "react";
import { TURN_TIMEOUT_MS } from "@game-arena/ludo-shared";

type Props = {
  deadline: number | null;
  active: boolean;
  /** Slim inline bar (for top HUD strip) */
  compact?: boolean;
};

export function TurnTimer({ deadline, active, compact = false }: Props) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!active || !deadline) return;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [active, deadline]);

  const live = active && deadline != null;
  const left = live ? Math.max(0, deadline - now) : 0;
  const pct = live ? Math.max(0, Math.min(100, (left / TURN_TIMEOUT_MS) * 100)) : 0;
  const secs = live ? Math.ceil(left / 1000) : 0;
  const urgent = live && secs <= 5;

  if (compact) {
    return (
      <div className="flex min-w-[4.5rem] items-center gap-2">
        <div className="h-1 w-14 overflow-hidden rounded-full bg-white/10 sm:w-20">
          <div
            className="h-full rounded-full transition-[width] duration-100 ease-linear"
            style={{
              width: `${pct}%`,
              background: urgent
                ? "linear-gradient(90deg, #E85D75, #F2A65A)"
                : "linear-gradient(90deg, #FFE9A8, #F2A65A)",
              opacity: live ? 1 : 0.3,
            }}
          />
        </div>
        <span
          className={`min-w-[1.75rem] text-right text-xs tabular-nums font-[family-name:var(--font-space)] ${
            live ? (urgent ? "text-[#E85D75]" : "text-[#FFE9A8]/90") : "text-white/30"
          }`}
        >
          {live ? `${secs}s` : "—"}
        </span>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="mb-1 flex h-4 items-center justify-between font-[family-name:var(--font-inter)] text-[11px] uppercase tracking-wider">
        <span className="text-white/40">Turn timer</span>
        <span
          className={`min-w-[2rem] text-right tabular-nums font-[family-name:var(--font-space)] ${
            live ? (urgent ? "text-[#E85D75]" : "text-[#FFE9A8]") : "text-white/25"
          }`}
        >
          {live ? `${secs}s` : "—"}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full transition-[width] duration-100 ease-linear"
          style={{
            width: `${pct}%`,
            background: urgent
              ? "linear-gradient(90deg, #E85D75, #F2A65A)"
              : "linear-gradient(90deg, #FFE9A8, #F2A65A)",
            opacity: live ? 1 : 0.25,
          }}
        />
      </div>
    </div>
  );
}
