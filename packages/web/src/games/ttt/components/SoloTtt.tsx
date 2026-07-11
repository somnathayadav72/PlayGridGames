"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  COLORS,
  applyMove,
  beginMatch,
  createLobbyState,
  pickAiMove,
  toSnapshot,
  type TttSnapshot,
  type TttState,
} from "@game-arena/ttt-shared";
import { TttBoard } from "@/games/ttt/components/TttBoard";

type Props = {
  playerName: string;
  onExit: () => void;
};

function makeSolo(playerName: string): TttState {
  const state = createLobbyState();
  beginMatch(state, [
    {
      id: "human",
      name: playerName.trim().slice(0, 16) || "You",
      mark: "X",
      connected: true,
    },
    { id: "cpu", name: "Computer", mark: "O", connected: true },
  ]);
  return state;
}

export function SoloTtt({ playerName, onExit }: Props) {
  const stateRef = useRef(makeSolo(playerName));
  const [snap, setSnap] = useState<TttSnapshot>(() => toSnapshot(stateRef.current));
  const botBusy = useRef(false);

  const publish = useCallback(() => {
    setSnap(toSnapshot(stateRef.current));
  }, []);

  const restart = () => {
    stateRef.current = makeSolo(playerName);
    botBusy.current = false;
    publish();
  };

  const playCell = (cell: number) => {
    const s = stateRef.current;
    if (s.status !== "playing") return;
    if (s.currentMark !== "X") return;
    const res = applyMove(s, "human", cell);
    if (res.ok) publish();
  };

  // AI after human move
  useEffect(() => {
    if (snap.status !== "playing") return;
    if (snap.currentMark !== "O") return;
    if (botBusy.current) return;
    botBusy.current = true;
    const t = window.setTimeout(() => {
      const s = stateRef.current;
      if (s.status !== "playing" || s.currentMark !== "O") {
        botBusy.current = false;
        return;
      }
      const cell = pickAiMove(s.board, "O");
      applyMove(s, "cpu", cell);
      botBusy.current = false;
      publish();
    }, 420);
    return () => window.clearTimeout(t);
  }, [snap.currentMark, snap.status, snap.lastMove, publish]);

  const youWon = snap.winnerId === "human";
  const finished = snap.status === "finished";
  const yourTurn = snap.status === "playing" && snap.currentMark === "X";

  return (
    <div className="flex min-h-dvh flex-col overflow-y-auto safe-pb">
      <header className="mx-auto flex w-full max-w-lg items-center gap-2 px-3 py-3 sm:px-4">
        <button
          type="button"
          onClick={onExit}
          className="shrink-0 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] text-white/80 hover:bg-white/16"
        >
          ← Menu
        </button>
        <div className="min-w-0 flex-1 rounded-xl bg-white/[0.07] px-3 py-1.5 backdrop-blur-md">
          <p className="truncate font-[family-name:var(--font-space)] text-sm text-white">
            {finished
              ? snap.draw
                ? "Draw"
                : youWon
                  ? "You win!"
                  : "Computer wins"
              : yourTurn
                ? "Your turn · X"
                : "Computer thinking…"}
          </p>
        </div>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/50">
          Offline
        </span>
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center px-4 pb-8 pt-2">
        <div className="mb-5 flex w-full items-center justify-between gap-3">
          <div className="rounded-2xl bg-white/8 px-4 py-2 text-center">
            <p className="label text-[9px]" style={{ color: COLORS.x }}>
              You
            </p>
            <p className="font-[family-name:var(--font-space)] text-2xl" style={{ color: COLORS.x }}>
              X
            </p>
          </div>
          <p className="font-[family-name:var(--font-inter)] text-xs text-white/40">vs</p>
          <div className="rounded-2xl bg-white/8 px-4 py-2 text-center">
            <p className="label text-[9px]" style={{ color: COLORS.o }}>
              Computer
            </p>
            <p className="font-[family-name:var(--font-space)] text-2xl" style={{ color: COLORS.o }}>
              O
            </p>
          </div>
        </div>

        <TttBoard
          board={snap.board}
          winLine={snap.winLine}
          lastMove={snap.lastMove}
          canPlay={yourTurn}
          onCell={playCell}
          youMark="X"
        />

        {finished && (
          <div className="mt-6 flex w-full max-w-[380px] flex-col gap-2">
            <button type="button" className="btn-primary w-full" onClick={restart}>
              Play again
            </button>
            <button type="button" className="btn-ghost w-full" onClick={onExit}>
              Menu
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
