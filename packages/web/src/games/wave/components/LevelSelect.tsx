"use client";

import { LEVELS } from "@game-arena/wave-shared";

type Props = {
  activeIndex: number;
  clearedIds?: string[];
  onSelect: (index: number) => void;
  /** Compact grid for in-game overlay */
  compact?: boolean;
};

/**
 * Equal-cell level grid — numbers + names stay on one line, aligned.
 */
export function LevelSelect({
  activeIndex,
  clearedIds = [],
  onSelect,
  compact = false,
}: Props) {
  return (
    <div
      className={
        compact
          ? "grid grid-cols-5 gap-1.5"
          : "grid grid-cols-2 gap-2 sm:grid-cols-5"
      }
      role="listbox"
      aria-label="Select level"
    >
      {LEVELS.map((lv, i) => {
        const active = i === activeIndex;
        const cleared = clearedIds.includes(lv.id);
        const num = String(i + 1).padStart(2, "0");
        return (
          <button
            key={lv.id}
            type="button"
            role="option"
            aria-selected={active}
            data-ui
            title={lv.name}
            onClick={() => onSelect(i)}
            className={[
              "flex min-h-[3.25rem] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-center transition",
              "font-[family-name:var(--font-inter)]",
              active
                ? "bg-[#5FD9C6]/20 text-[#5FD9C6] ring-1 ring-[#5FD9C6]/55"
                : "bg-white/[0.07] text-white/70 hover:bg-white/[0.12] hover:text-white/90",
            ].join(" ")}
          >
            <span
              className={[
                "font-[family-name:var(--font-space)] text-[11px] tabular-nums leading-none tracking-wide",
                active ? "text-[#5FD9C6]" : "text-white/40",
              ].join(" ")}
            >
              {num}
              {cleared ? (
                <span className="ml-0.5 text-[10px] text-[#FFE9A8]" aria-hidden>
                  ✓
                </span>
              ) : null}
            </span>
            <span
              className={[
                "w-full truncate px-0.5 text-[11px] font-medium leading-tight sm:text-xs",
                active ? "text-[#5FD9C6]" : "text-white/75",
              ].join(" ")}
            >
              {lv.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}
