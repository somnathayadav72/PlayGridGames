"use client";

import { useEffect, useState } from "react";

type Props = {
  value: number | null;
  spinning: boolean;
  disabled: boolean;
  onRoll: () => void;
  active: boolean;
};

const PIP: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 28],
    [72, 28],
    [28, 50],
    [72, 50],
    [28, 72],
    [72, 72],
  ],
};

export function Dice({ value, spinning, disabled, onRoll, active }: Props) {
  const [spinFace, setSpinFace] = useState(1);

  useEffect(() => {
    if (!spinning) return;
    const id = setInterval(() => {
      setSpinFace(1 + Math.floor(Math.random() * 6));
    }, 70);
    return () => clearInterval(id);
  }, [spinning]);

  const showFace = spinning || (value != null && value >= 1 && value <= 6);
  const face = spinning ? spinFace : value != null && value >= 1 && value <= 6 ? value : 1;
  const pips = PIP[face] ?? PIP[1];

  return (
    <div className="flex flex-col items-center gap-2 sm:gap-3">
      <button
        type="button"
        disabled={disabled}
        onClick={onRoll}
        aria-label={
          disabled
            ? value != null
              ? `Last roll ${value}`
              : "Dice"
            : "Roll dice"
        }
        className={[
          "relative h-[72px] w-[72px] rounded-[18px] border transition-transform duration-200 sm:h-[92px] sm:w-[92px] sm:rounded-[22px]",
          "shadow-[0_12px_32px_rgba(0,0,0,0.4)]",
          active && !disabled
            ? "border-[#FFE9A8]/80 bg-gradient-to-br from-[#fffdf8] to-[#f0d9a8]"
            : "border-white/20 bg-gradient-to-br from-[#fff8f0] to-[#e8d4b0]",
          disabled && !spinning
            ? "cursor-default opacity-50"
            : "cursor-pointer hover:brightness-105 active:scale-[0.97]",
          spinning ? "ludo-dice-spin" : "",
          active && !disabled && !spinning ? "ludo-dice-pulse" : "",
        ].join(" ")}
      >
        <span className="pointer-events-none absolute inset-[3px] rounded-[18px] border border-white/55" />
        {showFace ? (
          <svg viewBox="0 0 100 100" className="h-full w-full p-2.5">
            {pips.map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r={9} fill="#3B1F3D" />
            ))}
          </svg>
        ) : (
          <span className="flex h-full w-full items-center justify-center font-[family-name:var(--font-space)] text-2xl text-[#3B1F3D]/35">
            ?
          </span>
        )}
      </button>

      <div className="flex h-8 items-center justify-center text-center">
        {spinning ? (
          <p className="font-[family-name:var(--font-space)] text-sm text-[#FFE9A8]">Rolling…</p>
        ) : value != null ? (
          <p className="font-[family-name:var(--font-space)] text-xl tabular-nums leading-none text-white">
            {value}
            <span className="ml-1.5 text-sm font-normal text-white/45">rolled</span>
          </p>
        ) : active ? (
          <p className="font-[family-name:var(--font-space)] text-sm text-[#FFE9A8]">Tap to roll</p>
        ) : (
          <p className="text-xs text-white/40">Waiting…</p>
        )}
      </div>
    </div>
  );
}
