"use client";

import type { PointerEvent as ReactPointerEvent } from "react";

type Props = {
  onLeft: (down: boolean) => void;
  onRight: (down: boolean) => void;
};

function bindHold(
  e: ReactPointerEvent<HTMLButtonElement>,
  setDown: (down: boolean) => void,
) {
  e.preventDefault();
  e.currentTarget.setPointerCapture(e.pointerId);
  setDown(true);
}

export function MobileControls({ onLeft, onRight }: Props) {
  return (
    <div
      className="pointer-events-auto absolute inset-x-0 bottom-0 z-10 flex justify-between gap-4 px-4 sm:justify-center sm:gap-10 sm:px-6"
      style={{
        paddingBottom: "max(1rem, env(safe-area-inset-bottom, 0px))",
      }}
    >
      <button
        type="button"
        className="flex h-14 w-14 select-none items-center justify-center rounded-2xl bg-white/14 text-2xl text-white shadow-[0_8px_24px_rgba(0,0,0,0.3)] backdrop-blur-sm active:bg-white/25 sm:h-16 sm:w-16"
        onPointerDown={(e) => bindHold(e, onLeft)}
        onPointerUp={() => onLeft(false)}
        onPointerCancel={() => onLeft(false)}
        onLostPointerCapture={() => onLeft(false)}
        aria-label="Turn left"
      >
        ←
      </button>
      <button
        type="button"
        className="flex h-14 w-14 select-none items-center justify-center rounded-2xl bg-white/14 text-2xl text-white shadow-[0_8px_24px_rgba(0,0,0,0.3)] backdrop-blur-sm active:bg-white/25 sm:h-16 sm:w-16"
        onPointerDown={(e) => bindHold(e, onRight)}
        onPointerUp={() => onRight(false)}
        onPointerCancel={() => onRight(false)}
        onLostPointerCapture={() => onRight(false)}
        aria-label="Turn right"
      >
        →
      </button>
    </div>
  );
}
