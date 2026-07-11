"use client";

import { COLORS } from "@game-arena/pong-shared";

type Props = {
  scoreLeft: number;
  scoreRight: number;
  status: string;
  roomCode?: string;
  serveTimer?: number;
};

export function Hud({ scoreLeft, scoreRight, status, roomCode, serveTimer }: Props) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-2 safe-pt sm:gap-3 sm:p-5">
      <div className="hud-card min-w-[4.5rem] px-3 py-2 text-center sm:min-w-[100px] sm:px-5 sm:py-4">
        <div className="label text-[9px] sm:text-[11px]" style={{ color: COLORS.leftPaddle }}>
          Left
        </div>
        <div className="score-num tabular-nums text-[28px] leading-none sm:text-[40px]">
          {scoreLeft}
        </div>
      </div>

      <div className="hud-card min-w-0 flex-1 max-w-[40%] px-3 py-2 text-center sm:px-5 sm:py-4">
        <div className="label text-[9px] sm:text-[11px]">
          {status === "countdown"
            ? "Get ready"
            : status === "gameover"
              ? "Match over"
              : serveTimer && serveTimer > 0
                ? "Serve"
                : "Playing"}
        </div>
        {roomCode && (
          <div className="mt-0.5 font-[family-name:var(--font-space)] text-xs tracking-widest text-white/50 sm:text-sm">
            {roomCode}
          </div>
        )}
      </div>

      <div className="hud-card min-w-[4.5rem] px-3 py-2 text-center sm:min-w-[100px] sm:px-5 sm:py-4">
        <div className="label text-[9px] sm:text-[11px]" style={{ color: COLORS.rightPaddle }}>
          Right
        </div>
        <div className="score-num tabular-nums text-[28px] leading-none sm:text-[40px]">
          {scoreRight}
        </div>
      </div>
    </div>
  );
}
