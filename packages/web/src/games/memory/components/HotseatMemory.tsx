"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  MISMATCH_MS,
  beginMatch,
  createLobbyState,
  flipCard,
  resolveMismatch,
  toSnapshot,
  type MemorySnapshot,
  type MemoryState,
} from "@game-arena/memory-shared";
import { MemoryBoard } from "@/games/memory/components/MemoryBoard";
import { MemoryShell } from "@/games/memory/components/MemoryShell";
import { ScoreBar } from "@/games/memory/components/ScoreBar";

type Props = {
  player1Name: string;
  player2Name: string;
  onExit: () => void;
};

function makeHotseat(p1: string, p2: string): MemoryState {
  const state = createLobbyState();
  beginMatch(state, [
    {
      id: "p1",
      name: p1.trim().slice(0, 16) || "Player 1",
      score: 0,
      connected: true,
    },
    {
      id: "p2",
      name: p2.trim().slice(0, 16) || "Player 2",
      score: 0,
      connected: true,
    },
  ]);
  return state;
}

export function HotseatMemory({ player1Name, player2Name, onExit }: Props) {
  const stateRef = useRef(makeHotseat(player1Name, player2Name));
  const [snap, setSnap] = useState<MemorySnapshot>(() => toSnapshot(stateRef.current));
  const resolveTimer = useRef(0);

  const publish = useCallback(() => setSnap(toSnapshot(stateRef.current)), []);

  const restart = () => {
    window.clearTimeout(resolveTimer.current);
    stateRef.current = makeHotseat(player1Name, player2Name);
    publish();
  };

  const onFlip = (index: number) => {
    const s = stateRef.current;
    if (!s.currentPlayerId) return;
    const res = flipCard(s, s.currentPlayerId, index);
    if (!res.ok) return;
    publish();
    if (res.needsResolve) {
      window.clearTimeout(resolveTimer.current);
      resolveTimer.current = window.setTimeout(() => {
        resolveMismatch(stateRef.current);
        publish();
      }, MISMATCH_MS);
    }
  };

  useEffect(() => () => window.clearTimeout(resolveTimer.current), []);

  const finished = snap.status === "finished";
  const current = snap.players.find((p) => p.id === snap.currentPlayerId);
  const locked = snap.status === "resolving" || finished;

  const title = finished
    ? snap.draw
      ? "Draw"
      : `${snap.players.find((p) => p.id === snap.winnerId)?.name ?? "Player"} wins!`
    : snap.status === "resolving"
      ? "No match…"
      : `${current?.name ?? "Player"}'s turn`;

  return (
    <MemoryShell onExit={onExit} title={title} subtitle={snap.lastEvent ?? undefined}>
      <ScoreBar
        pairCount={snap.pairCount}
        totalPairs={snap.totalPairs}
        players={snap.players.map((p, i) => ({
          id: p.id,
          name: p.name,
          score: p.score,
          active: p.id === snap.currentPlayerId && !finished,
          accent: i === 0 ? "#5FD9C6" : "#8E7DE3",
        }))}
      />
      <MemoryBoard cards={snap.cards} disabled={locked} onFlip={onFlip} />
      {finished && (
        <div className="mt-5 flex flex-col gap-2">
          <button type="button" className="btn-primary w-full" onClick={restart}>
            Play again
          </button>
          <button type="button" className="btn-ghost w-full" onClick={onExit}>
            Menu
          </button>
        </div>
      )}
    </MemoryShell>
  );
}
