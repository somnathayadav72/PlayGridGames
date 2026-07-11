"use client";

import { COLORS } from "@snack/shared";

type Ranking = { id: string; name: string; score: number };

type Props = {
  score: number;
  onRestart?: () => void;
  onLeave?: () => void;
  rankings?: Ranking[];
  winnerId?: string | null;
  youId?: string;
  isHost?: boolean;
  multiplayer?: boolean;
};

export function GameOverCard({
  score,
  onRestart,
  onLeave,
  rankings,
  winnerId,
  youId,
  isHost,
  multiplayer,
}: Props) {
  const youWon = winnerId && youId && winnerId === youId;

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-[#1A0F1F]/35 p-3 backdrop-blur-[2px] safe-pb sm:p-4">
      <div className="modal-card max-h-[min(90dvh,520px)] overflow-y-auto text-center">
        <p className="label mb-2">Match over</p>
        <h2 className="font-[family-name:var(--font-space)] text-3xl tracking-tight text-white sm:text-4xl">
          {multiplayer ? (youWon ? "Victory" : "Game Over") : "Game Over"}
        </h2>

        {rankings && rankings.length > 0 ? (
          <ol className="mt-5 space-y-2 text-left">
            {rankings.map((r, i) => {
              const isWinner = r.id === winnerId;
              return (
                <li
                  key={r.id}
                  className="flex items-center justify-between rounded-2xl bg-white/8 px-4 py-2.5"
                >
                  <span className="font-[family-name:var(--font-space)] text-white">
                    <span className="mr-2 text-white/40">{i + 1}.</span>
                    {r.name}
                    {r.id === youId ? " (you)" : ""}
                    {isWinner ? " 👑" : ""}
                  </span>
                  <span
                    className="font-[family-name:var(--font-space)] tabular-nums"
                    style={{ color: COLORS.food }}
                  >
                    {Number.isInteger(r.score) ? r.score : r.score.toFixed(1)}
                  </span>
                </li>
              );
            })}
          </ol>
        ) : (
          <>
            <p className="mt-4 font-[family-name:var(--font-inter)] text-sm text-white/60">
              Final score
            </p>
            <p className="score-num mt-1 tabular-nums text-[48px]">
              {Number.isInteger(score) ? score : score.toFixed(1)}
            </p>
          </>
        )}

        <div className="mt-6 flex flex-col gap-2">
          {onRestart && (
            <button type="button" onClick={onRestart} className="btn-primary w-full">
              Play again
            </button>
          )}
          {multiplayer && !isHost && (
            <p className="font-[family-name:var(--font-inter)] text-xs text-white/45">
              Waiting for host to restart…
            </p>
          )}
          {onLeave && (
            <button type="button" onClick={onLeave} className="btn-ghost w-full">
              Leave
            </button>
          )}
          {!multiplayer && (
            <p className="mt-1 font-[family-name:var(--font-inter)] text-xs text-white/40">
              Space or Enter also restarts
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
