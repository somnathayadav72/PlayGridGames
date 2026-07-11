"use client";

import { COLORS } from "@game-arena/pong-shared";

type Props = {
  scoreLeft: number;
  scoreRight: number;
  winnerName: string | null;
  youWon: boolean;
  isHost: boolean;
  onPlayAgain?: () => void;
  onLeave: () => void;
};

export function GameOverCard({
  scoreLeft,
  scoreRight,
  winnerName,
  youWon,
  isHost,
  onPlayAgain,
  onLeave,
}: Props) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center overflow-y-auto bg-[#1A0F1F]/45 p-3 backdrop-blur-[3px] safe-pb sm:p-4">
      <div className="modal-card max-h-[min(90dvh,480px)] overflow-y-auto text-center">
        <p className="label mb-2">Match over</p>
        <h2 className="font-[family-name:var(--font-space)] text-3xl tracking-tight text-white sm:text-4xl">
          {youWon ? "Victory" : "Game Over"}
        </h2>
        {winnerName && (
          <p className="mt-2 font-[family-name:var(--font-inter)] text-sm text-white/60">
            Winner: <span className="text-[#FFE9A8]">{winnerName}</span>
          </p>
        )}
        <div className="mt-5 flex items-center justify-center gap-6">
          <div>
            <p className="label text-[10px]" style={{ color: COLORS.leftPaddle }}>
              Left
            </p>
            <p className="score-num text-4xl">{scoreLeft}</p>
          </div>
          <span className="text-white/30">—</span>
          <div>
            <p className="label text-[10px]" style={{ color: COLORS.rightPaddle }}>
              Right
            </p>
            <p className="score-num text-4xl">{scoreRight}</p>
          </div>
        </div>
        <div className="mt-6 flex flex-col gap-2">
          {onPlayAgain && (
            <button type="button" className="btn-primary w-full" onClick={onPlayAgain}>
              Play again
            </button>
          )}
          {!isHost && (
            <p className="font-[family-name:var(--font-inter)] text-xs text-white/45">
              Waiting for host to restart…
            </p>
          )}
          <button type="button" className="btn-ghost w-full" onClick={onLeave}>
            Leave
          </button>
        </div>
      </div>
    </div>
  );
}
