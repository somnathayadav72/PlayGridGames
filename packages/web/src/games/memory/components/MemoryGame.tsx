"use client";

import { useCallback, useEffect, useState } from "react";
import type { MemorySnapshot, RoomPublicState } from "@game-arena/memory-shared";
import { MemoryBoard } from "@/games/memory/components/MemoryBoard";
import { MemoryShell } from "@/games/memory/components/MemoryShell";
import { ScoreBar } from "@/games/memory/components/ScoreBar";
import { getMemorySocket } from "@/games/memory/lib/socket";

type Props = {
  playerName: string;
  initialMode: "create" | "join";
  joinCode?: string;
  onExit: () => void;
};

export function MemoryGame({ playerName, initialMode, joinCode, onExit }: Props) {
  const [room, setRoom] = useState<RoomPublicState | null>(null);
  const [snap, setSnap] = useState<MemorySnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [starting, setStarting] = useState(false);
  const [youId, setYouId] = useState<string | null>(null);

  useEffect(() => {
    const s = getMemorySocket();
    const onConnect = () => {
      setConnected(true);
      setError(null);
      if (initialMode === "create") {
        s.emit("room:create", { name: playerName }, (res) => {
          if (!res?.ok) {
            setError(res && "error" in res ? res.error ?? "Create failed" : "Create failed");
            return;
          }
          if (res.playerId) setYouId(res.playerId);
        });
      } else {
        s.emit(
          "room:join",
          { code: joinCode ?? "", name: playerName },
          (res) => {
            if (!res?.ok) {
              setError(res && "error" in res ? res.error ?? "Join failed" : "Join failed");
              return;
            }
            if (res.playerId) setYouId(res.playerId);
          },
        );
      }
    };
    const onDisconnect = () => setConnected(false);
    const onRoom = (st: RoomPublicState) => {
      setRoom(st);
      setYouId(st.youId);
    };
    const onSnap = (sc: MemorySnapshot) => setSnap(sc);
    const onErr = (p: { error: string }) => setError(p.error);

    s.on("connect", onConnect);
    s.on("disconnect", onDisconnect);
    s.on("room:state", onRoom);
    s.on("game:snapshot", onSnap);
    s.on("room:error", onErr);

    if (s.connected) onConnect();
    else s.connect();

    return () => {
      s.off("connect", onConnect);
      s.off("disconnect", onDisconnect);
      s.off("room:state", onRoom);
      s.off("game:snapshot", onSnap);
      s.off("room:error", onErr);
      s.emit("room:leave");
    };
  }, [initialMode, joinCode, playerName]);

  const onStart = () => {
    setStarting(true);
    getMemorySocket().emit("room:start", (res) => {
      setStarting(false);
      if (!res?.ok) setError(res?.error ?? "Could not start");
    });
  };

  const onPlayAgain = () => {
    getMemorySocket().emit("room:playAgain", (res) => {
      if (!res?.ok) setError(res?.error ?? "Could not restart");
    });
  };

  const onFlip = useCallback(
    (index: number) => {
      if (!youId || !snap) return;
      if (snap.currentPlayerId !== youId) return;
      getMemorySocket().emit("game:flip", { index });
    },
    [snap, youId],
  );

  const leave = () => {
    getMemorySocket().emit("room:leave");
    onExit();
  };

  const inLobby = !room || room.status === "lobby";
  const playing = snap && (snap.status === "playing" || snap.status === "resolving" || snap.status === "finished");

  if (inLobby && !playing) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center p-4 safe-pb">
        <div className="modal-card w-full max-w-md">
          {!connected && !error ? (
            <>
              <p className="font-[family-name:var(--font-space)] text-lg text-white">
                Getting you into the lobby…
              </p>
              <p className="mt-2 text-sm text-white/55">
                This can take a few seconds if the server is waking up.
              </p>
            </>
          ) : error && !room ? (
            <>
              <p className="text-[#E85D75]">{error}</p>
              <button type="button" className="btn-primary mt-4 w-full" onClick={leave}>
                Menu
              </button>
            </>
          ) : room ? (
            <>
              <p className="label">Room lobby</p>
              <h2 className="mt-1 font-[family-name:var(--font-space)] text-3xl text-white">
                Code <span className="tracking-[0.2em] text-[#FFE9A8]">{room.code}</span>
              </h2>
              <p className="mt-2 text-sm text-white/60">Share this code — 2 players. Host starts.</p>
              <ul className="mt-5 space-y-2">
                {room.players.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between rounded-2xl bg-white/8 px-4 py-3"
                  >
                    <span className="font-[family-name:var(--font-space)] text-white">
                      {p.name}
                      {p.you ? " (you)" : ""}
                      {p.id === room.hostId ? " · host" : ""}
                    </span>
                    <span className="text-xs text-white/45">
                      {p.connected ? "ready" : "offline"}
                    </span>
                  </li>
                ))}
              </ul>
              {error && <p className="mt-3 text-sm text-[#E85D75]">{error}</p>}
              <div className="mt-6 flex flex-col gap-2">
                {room.youId === room.hostId ? (
                  <button
                    type="button"
                    className="btn-primary w-full"
                    disabled={!room.canStart || starting}
                    onClick={onStart}
                  >
                    {starting ? "Starting…" : "Start match"}
                  </button>
                ) : (
                  <p className="text-center text-sm text-white/55">Waiting for host to start…</p>
                )}
                <button type="button" className="btn-ghost w-full" onClick={leave}>
                  Leave
                </button>
              </div>
            </>
          ) : null}
        </div>
      </div>
    );
  }

  if (!snap) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-white/60">Loading board…</div>
    );
  }

  const finished = snap.status === "finished";
  const yourTurn = snap.currentPlayerId === youId && snap.status === "playing";
  const isHost = room?.hostId === youId;
  const winner = snap.players.find((p) => p.id === snap.winnerId);

  return (
    <MemoryShell
      onExit={leave}
      title={
        finished
          ? snap.draw
            ? "Draw"
            : winner?.id === youId
              ? "You win!"
              : `${winner?.name ?? "Opponent"} wins`
          : yourTurn
            ? "Your turn"
            : snap.status === "resolving"
              ? "…"
              : "Their turn"
      }
      subtitle={room ? `Room ${room.code}${snap.lastEvent ? ` · ${snap.lastEvent}` : ""}` : undefined}
    >
      <ScoreBar
        pairCount={snap.pairCount}
        totalPairs={snap.totalPairs}
        players={snap.players.map((p, i) => ({
          id: p.id,
          name: p.name,
          score: p.score,
          active: p.id === snap.currentPlayerId && !finished,
          you: p.id === youId,
          accent: i === 0 ? "#5FD9C6" : "#8E7DE3",
        }))}
      />
      <MemoryBoard
        cards={snap.cards}
        disabled={!yourTurn || finished}
        onFlip={onFlip}
      />
      {finished && (
        <div className="mt-5 flex flex-col gap-2">
          {isHost ? (
            <button type="button" className="btn-primary w-full" onClick={onPlayAgain}>
              Play again
            </button>
          ) : (
            <p className="text-center text-sm text-white/55">Waiting for host to restart…</p>
          )}
          <button type="button" className="btn-ghost w-full" onClick={leave}>
            Leave
          </button>
        </div>
      )}
    </MemoryShell>
  );
}
