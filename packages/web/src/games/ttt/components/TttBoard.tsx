"use client";

import { COLORS, type Cell, type Mark } from "@game-arena/ttt-shared";

type Props = {
  board: Cell[];
  winLine: number[] | null;
  lastMove: number | null;
  canPlay: boolean;
  onCell: (index: number) => void;
  youMark?: Mark | null;
};

export function TttBoard({ board, winLine, lastMove, canPlay, onCell, youMark }: Props) {
  const winSet = new Set(winLine ?? []);

  return (
    <div
      className="ttt-board mx-auto grid aspect-square w-full max-w-[min(92vw,380px)] grid-cols-3 gap-2.5 sm:gap-3"
      role="grid"
      aria-label="Tic tac toe board"
    >
      {board.map((cell, i) => {
        const empty = cell === null;
        const win = winSet.has(i);
        const last = lastMove === i;
        const markColor = cell === "X" ? COLORS.x : COLORS.o;

        return (
          <button
            key={i}
            type="button"
            role="gridcell"
            disabled={!canPlay || !empty}
            onClick={() => empty && canPlay && onCell(i)}
            className={[
              "ttt-cell relative flex items-center justify-center rounded-2xl border transition",
              "min-h-[88px] sm:min-h-[104px]",
              empty && canPlay
                ? "cursor-pointer border-white/12 bg-white/[0.06] hover:border-[#FFE9A8]/40 hover:bg-white/[0.1]"
                : "cursor-default border-white/10 bg-white/[0.05]",
              win ? "ring-2 ring-[#FFE9A8]/70 shadow-[0_0_24px_rgba(255,233,168,0.25)]" : "",
              last && !win ? "ring-1 ring-white/25" : "",
            ].join(" ")}
            aria-label={
              empty
                ? `Empty cell ${i + 1}${canPlay ? `, place ${youMark ?? "mark"}` : ""}`
                : `Cell ${i + 1}, ${cell}`
            }
          >
            {cell && (
              <span
                className="ttt-mark font-[family-name:var(--font-space)] text-5xl font-semibold leading-none sm:text-6xl"
                style={{
                  color: markColor,
                  textShadow: `0 0 28px ${markColor}66`,
                }}
              >
                {cell}
              </span>
            )}
            {empty && canPlay && (
              <span
                className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity hover:opacity-100"
                aria-hidden
              >
                <span
                  className="font-[family-name:var(--font-space)] text-4xl font-semibold opacity-25 sm:text-5xl"
                  style={{ color: youMark === "O" ? COLORS.o : COLORS.x }}
                >
                  {youMark ?? "X"}
                </span>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
