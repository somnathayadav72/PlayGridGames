"use client";

import type { PointerEvent as ReactPointerEvent } from "react";
import type { ScreenDir } from "@/games/snake/lib/input";

type Props = {
  onDir: (dir: ScreenDir | null) => void;
};

function bindHold(
  e: ReactPointerEvent<HTMLButtonElement>,
  dir: ScreenDir,
  onDir: (dir: ScreenDir | null) => void,
) {
  e.preventDefault();
  e.stopPropagation();
  e.currentTarget.setPointerCapture(e.pointerId);
  onDir(dir);
}

function ArrowIcon({ dir }: { dir: ScreenDir }) {
  const rot =
    dir === "up" ? "-90deg" : dir === "down" ? "90deg" : dir === "left" ? "180deg" : "0deg";
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className="pointer-events-none"
      style={{ transform: `rotate(${rot})` }}
    >
      <path
        d="M9 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const btnClass =
  "touch-game-btn flex h-12 w-12 items-center justify-center rounded-2xl bg-white/14 text-white shadow-[0_8px_24px_rgba(0,0,0,0.3)] backdrop-blur-sm active:bg-white/25 sm:h-14 sm:w-14";

export function MobileControls({ onDir }: Props) {
  const release = () => onDir(null);

  const btn = (dir: ScreenDir, label: string, extraClass = "") => (
    <button
      type="button"
      className={`${btnClass} ${extraClass}`}
      onPointerDown={(e) => bindHold(e, dir, onDir)}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={label}
    >
      <ArrowIcon dir={dir} />
    </button>
  );

  return (
    <div
      className="touch-game-controls pointer-events-auto absolute inset-x-0 bottom-0 z-10 flex justify-center px-4"
      style={{
        paddingBottom: "max(0.75rem, env(safe-area-inset-bottom, 0px))",
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="grid grid-cols-3 grid-rows-3 gap-1.5 sm:gap-2">
        <span />
        {btn("up", "Aim up")}
        <span />
        {btn("left", "Aim left")}
        <span className="flex items-center justify-center">
          <span className="h-2 w-2 rounded-full bg-white/20" aria-hidden />
        </span>
        {btn("right", "Aim right")}
        <span />
        {btn("down", "Aim down")}
        <span />
      </div>
    </div>
  );
}
