"use client";

import { ARENA_RADIUS_INITIAL, COLORS } from "@snack/shared";

type PlayerRow = {
  name: string;
  score: number;
  colorIndex: number;
  alive: boolean;
};

type Props = {
  score: number;
  timeToShrink: number;
  arenaRadius: number;
  alive: boolean;
  status: string;
  players?: PlayerRow[];
};

export function Hud({ score, timeToShrink, arenaRadius, alive, status, players }: Props) {
  const shrinkPct = Math.max(0, Math.min(100, (arenaRadius / ARENA_RADIUS_INITIAL) * 100));
  const timer = Math.max(0, timeToShrink);

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-2 safe-pt sm:gap-3 sm:p-5">
      <div className="hud-card min-w-0 max-w-[38%] px-2.5 py-2 sm:max-w-none sm:min-w-[140px] sm:px-[22px] sm:py-5">
        <div className="label text-[9px] sm:text-[11px]">Your score</div>
        <div className="score-num tabular-nums text-[20px] leading-none sm:text-[36px]">
          {score.toFixed(score % 1 === 0 ? 0 : 1)}
        </div>
        {players && players.length > 1 && (
          <ul className="mt-2 hidden space-y-1.5 border-t border-white/10 pt-2 sm:mt-3 sm:block sm:pt-3">
            {[...players]
              .sort((a, b) => b.score - a.score)
              .map((p) => (
                <li key={p.name + p.colorIndex} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-[family-name:var(--font-inter)] text-[11px] text-white/70">
                    <span
                      className="inline-block h-2 w-2 rounded-full"
                      style={{
                        background: COLORS.players[p.colorIndex % COLORS.players.length],
                        opacity: p.alive ? 1 : 0.35,
                      }}
                    />
                    <span className={p.alive ? "" : "line-through opacity-50"}>{p.name}</span>
                  </span>
                  <span className="font-[family-name:var(--font-space)] text-xs tabular-nums text-white/80">
                    {p.score.toFixed(p.score % 1 === 0 ? 0 : 1)}
                  </span>
                </li>
              ))}
          </ul>
        )}
      </div>

      <div className="hud-card min-w-0 flex-1 max-w-[36%] px-2.5 py-2 text-center sm:max-w-none sm:min-w-[180px] sm:flex-none sm:px-[22px] sm:py-5">
        <div className="label text-[9px] sm:text-[11px]">Next shrink</div>
        <div className="score-num text-[18px] tabular-nums leading-none sm:text-[28px]">
          {timer.toFixed(1)}s
        </div>
        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/10 sm:mt-2 sm:h-1.5">
          <div
            className="h-full rounded-full bg-[#FFE9A8]/70 transition-[width] duration-200"
            style={{ width: `${shrinkPct}%` }}
          />
        </div>
        <div className="mt-0.5 hidden font-[family-name:var(--font-inter)] text-[11px] tracking-wide text-white/45 sm:mt-1 sm:block">
          Arena {Math.round(shrinkPct)}%
        </div>
      </div>

      <div className="hud-card min-w-0 max-w-[26%] px-2.5 py-2 text-right sm:max-w-none sm:min-w-[120px] sm:px-[22px] sm:py-5">
        <div className="label text-[9px] sm:text-[11px]">Status</div>
        <div className="mt-0.5 font-[family-name:var(--font-space)] text-sm tracking-wide text-white/90 sm:mt-1 sm:text-lg">
          {status === "gameover"
            ? "Ended"
            : status === "paused"
              ? "Paused"
              : status === "countdown"
                ? "Ready"
                : alive
                  ? "Alive"
                  : "Down"}
        </div>
      </div>
    </div>
  );
}
