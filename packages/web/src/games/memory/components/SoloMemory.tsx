"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BOT_DELAY_MS,
  MISMATCH_MS,
  beginMatch,
  createBotMemory,
  createLobbyState,
  flipCard,
  noteSeen,
  pickBotFlip,
  resolveMismatch,
  toSnapshot,
  type BotMemory,
  type MemorySnapshot,
  type MemoryState,
} from "@game-arena/memory-shared";
import { MemoryBoard } from "@/games/memory/components/MemoryBoard";
import { MemoryShell } from "@/games/memory/components/MemoryShell";
import { ScoreBar } from "@/games/memory/components/ScoreBar";

type Props = {
  playerName: string;
  onExit: () => void;
};

function makeSolo(playerName: string): MemoryState {
  const state = createLobbyState();
  beginMatch(state, [
    {
      id: "human",
      name: playerName.trim().slice(0, 16) || "You",
      score: 0,
      connected: true,
    },
    { id: "cpu", name: "Computer", score: 0, connected: true },
  ]);
  return state;
}

function rememberFaces(mem: BotMemory, state: MemoryState) {
  state.cards.forEach((c, i) => {
    if (c.faceUp || c.matched) noteSeen(mem, i, c.symbolId);
  });
}

export function SoloMemory({ playerName, onExit }: Props) {
  const stateRef = useRef(makeSolo(playerName));
  const memRef = useRef<BotMemory>(createBotMemory());
  const [snap, setSnap] = useState<MemorySnapshot>(() => toSnapshot(stateRef.current));
  const busyRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const t of timersRef.current) window.clearTimeout(t);
    timersRef.current = [];
  };

  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  const publish = useCallback(() => {
    setSnap(toSnapshot(stateRef.current));
  }, []);

  const restart = () => {
    clearTimers();
    busyRef.current = false;
    memRef.current = createBotMemory();
    stateRef.current = makeSolo(playerName);
    publish();
  };

  const runBotTurn = useCallback(() => {
    const loop = () => {
      const s = stateRef.current;
      if (s.status !== "playing" || s.currentPlayerId !== "cpu") {
        busyRef.current = false;
        return;
      }
      const idx = pickBotFlip(s, memRef.current);
      const res = flipCard(s, "cpu", idx);
      rememberFaces(memRef.current, s);
      publish();
      if (!res.ok) {
        busyRef.current = false;
        return;
      }
      if (res.needsResolve) {
        later(() => {
          resolveMismatch(stateRef.current);
          busyRef.current = false;
          publish();
        }, MISMATCH_MS);
        return;
      }
      const after = stateRef.current;
      // Still bot (matched pair or need second card)
      if (after.status === "playing" && after.currentPlayerId === "cpu") {
        later(loop, BOT_DELAY_MS * 0.65);
      } else {
        busyRef.current = false;
      }
    };
    later(loop, BOT_DELAY_MS);
  }, [publish]);

  const onFlip = (index: number) => {
    const s = stateRef.current;
    if (busyRef.current) return;
    if (s.currentPlayerId !== "human" || s.status !== "playing") return;
    const res = flipCard(s, "human", index);
    if (!res.ok) return;
    rememberFaces(memRef.current, s);
    publish();
    if (res.needsResolve) {
      busyRef.current = true;
      later(() => {
        resolveMismatch(stateRef.current);
        busyRef.current = false;
        publish();
      }, MISMATCH_MS);
    }
  };

  // Start bot when turn becomes CPU and we're idle
  useEffect(() => {
    if (snap.status !== "playing") return;
    if (snap.currentPlayerId !== "cpu") return;
    if (busyRef.current) return;
    busyRef.current = true;
    runBotTurn();
  }, [snap.currentPlayerId, snap.status, snap.moveCount, runBotTurn]);

  useEffect(() => () => clearTimers(), []);

  const finished = snap.status === "finished";
  const youWon = snap.winnerId === "human";
  const yourTurn = snap.status === "playing" && snap.currentPlayerId === "human";
  const locked = !yourTurn || snap.status === "resolving" || busyRef.current;

  const title = finished
    ? snap.draw
      ? "Draw"
      : youWon
        ? "You win!"
        : "Computer wins"
    : yourTurn
      ? "Your turn"
      : snap.status === "resolving"
        ? "…"
        : "Computer’s turn";

  return (
    <MemoryShell onExit={onExit} title={title} subtitle={snap.lastEvent ?? undefined}>
      <ScoreBar
        pairCount={snap.pairCount}
        totalPairs={snap.totalPairs}
        players={[
          {
            id: "human",
            name: snap.players.find((p) => p.id === "human")?.name ?? "You",
            score: snap.players.find((p) => p.id === "human")?.score ?? 0,
            active: yourTurn,
            you: true,
            accent: "#5FD9C6",
          },
          {
            id: "cpu",
            name: "Computer",
            score: snap.players.find((p) => p.id === "cpu")?.score ?? 0,
            active: snap.currentPlayerId === "cpu" && !finished,
            accent: "#8E7DE3",
          },
        ]}
      />

      <MemoryBoard
        cards={snap.cards}
        disabled={locked || finished || snap.status === "resolving"}
        onFlip={onFlip}
      />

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
