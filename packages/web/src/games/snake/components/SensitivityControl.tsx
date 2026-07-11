"use client";

import {
  TURN_SENSITIVITY_DEFAULT,
  TURN_SENSITIVITY_MAX,
  TURN_SENSITIVITY_MIN,
} from "@snack/shared";
import { formatSensitivity } from "@/games/snake/lib/settings";

type Props = {
  value: number;
  onChange: (v: number) => void;
  /** compact = tighter layout for in-game panel */
  compact?: boolean;
};

export function SensitivityControl({ value, onChange, compact }: Props) {
  const pct =
    ((value - TURN_SENSITIVITY_MIN) / (TURN_SENSITIVITY_MAX - TURN_SENSITIVITY_MIN)) * 100;

  return (
    <div className={compact ? "" : "mt-1"}>
      <div className="flex items-center justify-between gap-3">
        <span className="label">Turn sensitivity</span>
        <span className="font-[family-name:var(--font-space)] text-sm tabular-nums text-[#FFE9A8]">
          {formatSensitivity(value)}
        </span>
      </div>
      <input
        type="range"
        min={TURN_SENSITIVITY_MIN}
        max={TURN_SENSITIVITY_MAX}
        step={0.1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="sens-slider mt-3 w-full"
        style={{ ["--sens-pct" as string]: `${pct}%` }}
        aria-label="Turn sensitivity"
      />
      <div className="mt-1.5 flex justify-between font-[family-name:var(--font-inter)] text-[10px] uppercase tracking-wider text-white/35">
        <span>Slow</span>
        <button
          type="button"
          className="text-white/50 underline-offset-2 hover:text-white/80 hover:underline"
          onClick={() => onChange(TURN_SENSITIVITY_DEFAULT)}
        >
          Default {formatSensitivity(TURN_SENSITIVITY_DEFAULT)}
        </button>
        <span>Fast</span>
      </div>
    </div>
  );
}
