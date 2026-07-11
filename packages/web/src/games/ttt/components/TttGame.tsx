"use client";

import { useEffect, useState } from "react";
import {
  COLORS,
  type TttRoomPublic,
  type TttSnapshot,
} from "@game-arena/ttt-shared";
import { TttBoard } from "@/games/ttt/components/TttBoard";
import { getTttSocket } from "@/games/ttt/lib/socket";

type Props = {
  playerName: string;
  initialMode: "create" | "join";
  joinCode?: string;
  onExit: () => void;
};

export function TttGame({ playerName, initialMode, joinCode, onExit }: Props) {
  const [room, setRoom] = useState<TttRoomPublic | null>(null);
  const [snap, setSnap] = useState<TttSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [starting, setStarting] = useState(false);
  const [playerId, setPlayerId] = useState<string | null>(null);

  useEffect(() => {
    const s = getTttSocket();

    const onConnect = () => {
      setConnected(true);
      setError(null);
      if (initialMode === "create") {
        s.emit("room:create", { name: playerName }, (res) => {
          if (!res?.ok) {
            setError(res && "error" in res ? res.error : "Couldn’t create the room. Try again.");
            return;
          }
          setPlayerId(res.playerId);
        });
      } else {
        s.emit("room:join", { code: joinCode ?? "", name: playerName }, (res) => {
          if (!res?.ok) {
            setError(res && "error" in res ? res.error : "Couldn’t join. Check the code and try again.");
            return;
          }
          setPlayerId(res.playerId);
        });
      }
    };

    s.on("connect", onConnect);
    s.on("disconnect", () => setConnected(false));
    s.on("room:state", (st) => {
      setRoom(st);
      setPlayerId(st.youId);
    });
    s.on("game:snapshot", setSnap);
    s.on("room:error", (p) => setError(p.message));

    if (s.connected) onConnect();
    else s.connect();

    return () => {
      s.off("connect", onConnect);
      s.emit("room:leave");
    };
  }, [initialMode, joinCode, playerName]);

  const onStart = () => {
    setStarting(true);
    getTttSocket().emit("room:start", (res) => {
      setStarting(false);
      if (res && !res.ok) setError(res.error ?? "Couldn’t start the match. Try again.");
    });
  };

  const onPlayAgain = () => {
    getTttSocket().emit("room:playAgain", (res) => {
      if (res && !res.ok) setError(res.error ?? "Couldn’t restart.");
    });
  };

  const onLeave = () => {
    getTttSocket().emit("room:leave");
    onExit();
  };

  const onCell = (cell: number) => {
    getTttSocket().emit("cell:play", { cell }, (res) => {
      if (res && !res.ok) setError(res.error ?? "Invalid move");
    });
  };

  const you = room?.players.find((p) => p.id === room.youId);
  const isHost = room?.youId === room?.hostId;
  const playing = snap?.status === "playing" || room?.status === "playing";
  const finished = snap?.status === "finished" || room?.status === "finished";
  const yourTurn =
    !!snap &&
    !!you?.mark &&
    snap.status === "playing" &&
    snap.currentMark === you.mark;

  // Lobby
  if (!playing && !finished) {
    return (
      <div className="flex min-h-dvh flex-col overflow-y-auto safe-pb">
        <main className="flex flex-1 items-center justify-center p-3 sm:p-6">
          {!connected && !error ? (
            <div className="modal-card text-center">
              <p className="font-[family-name:var(--font-space)] text-lg text-white">
                Getting you into the arena…
              </p>
              <p className="mt-2 text-sm text-white/55">
                This can take a few seconds if the lobby is waking up. Hang tight.
              </p>
            </div>
          ) : error && !room ? (
            <div className="modal-card text-center">
              <p className="text-lg text-white">Couldn’t connect</p>
              <p className="mt-2 text-sm text-[#E85D75]">{error}</p>
              <button type="button" className="btn-primary mt-4 w-full" onClick={onLeave}>
                Back
              </button>
            </div>
          ) : room ? (
            <div className="modal-card text-left">
              <p className="label">Room lobby</p>
              <h2 className="mt-1 font-[family-name:var(--font-space)] text-2xl text-white sm:text-3xl">
                Grid Tac Toe
              </h2>
              <p className="mt-2 text-sm text-white/55">
                You are{" "}
                <span style={{ color: you?.mark === "O" ? COLORS.o : COLORS.x }}>
                  {you?.mark ?? "…"}
                </span>
                {isHost ? " · host goes first (X)" : " · guest is O"}
              </p>
              <div className="mt-5 rounded-2xl bg-white/8 px-4 py-3 text-center">
                <p className="label text-[10px]">Share code</p>
                <p className="mt-1 font-[family-name:var(--font-space)] text-3xl tracking-[0.2em] text-[#FFE9A8]">
                  {room.code}
                </p>
              </div>
              <ul className="mt-4 space-y-2">
                {room.players.map((p) => (
                  <li
                    key={p.id}
                    className="flex justify-between rounded-2xl bg-white/8 px-4 py-2.5 text-sm"
                  >
                    <span className="font-[family-name:var(--font-space)] text-white">
                      {p.name}
                      {p.id === room.youId ? " (you)" : ""}
                      {p.mark ? ` · ${p.mark}` : ""}
                    </span>
                    <span className="text-xs text-white/45">
                      {p.connected ? "ready" : "offline"}
                    </span>
                  </li>
                ))}
                {room.players.length < 2 && (
                  <li className="rounded-2xl border border-dashed border-white/15 px-4 py-2.5 text-sm text-white/40">
                    Waiting for opponent…
                  </li>
                )}
              </ul>
              {error && <p className="mt-3 text-sm text-[#E85D75]">{error}</p>}
              <div className="mt-5 flex flex-col gap-2">
                {isHost ? (
                  <button
                    type="button"
                    className="btn-primary w-full disabled:opacity-50"
                    disabled={room.players.filter((p) => p.connected).length < 2 || starting}
                    onClick={onStart}
                  >
                    {starting ? "Starting…" : "Start match"}
                  </button>
                ) : (
                  <p className="text-center text-xs text-white/45">Waiting for host to start…</p>
                )}
                <button type="button" className="btn-ghost w-full" onClick={onLeave}>
                  Leave
                </button>
              </div>
            </div>
          ) : null}
        </main>
      </div>
    );
  }

  const youWon = !!(snap?.winnerId && playerId && snap.winnerId === playerId);
  const winnerName = snap?.players.find((p) => p.id === snap.winnerId)?.name ?? null;

  return (
    <div className="flex min-h-dvh flex-col overflow-y-auto safe-pb">
      <header className="mx-auto flex w-full max-w-lg items-center gap-2 px-3 py-3 sm:px-4">
        <button
          type="button"
          onClick={onLeave}
          className="shrink-0 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] text-white/80 hover:bg-white/16"
        >
          ← Leave
        </button>
        <div className="min-w-0 flex-1 rounded-xl bg-white/[0.07] px-3 py-1.5">
          <p className="truncate font-[family-name:var(--font-space)] text-sm text-white">
            {finished
              ? snap?.draw
                ? "Draw"
                : youWon
                  ? "You win!"
                  : `${winnerName ?? "Opponent"} wins`
              : yourTurn
                ? "Your turn"
                : "Opponent’s turn"}
            {room ? (
              <span className="font-[family-name:var(--font-inter)] font-normal text-white/40">
                {" · "}
                {room.code}
              </span>
            ) : null}
          </p>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center px-4 pb-8 pt-2">
        <div className="mb-5 flex w-full items-center justify-between gap-3">
          {room?.players.map((p) => (
            <div
              key={p.id}
              className="flex-1 rounded-2xl bg-white/8 px-3 py-2 text-center"
              style={{
                boxShadow:
                  snap?.currentMark === p.mark && !finished
                    ? `inset 0 0 0 1px ${p.mark === "X" ? COLORS.x : COLORS.o}66`
                    : undefined,
              }}
            >
              <p
                className="label text-[9px]"
                style={{ color: p.mark === "O" ? COLORS.o : COLORS.x }}
              >
                {p.name}
                {p.id === room.youId ? " · you" : ""}
              </p>
              <p
                className="font-[family-name:var(--font-space)] text-2xl"
                style={{ color: p.mark === "O" ? COLORS.o : COLORS.x }}
              >
                {p.mark}
              </p>
            </div>
          ))}
        </div>

        {snap && (
          <TttBoard
            board={snap.board}
            winLine={snap.winLine}
            lastMove={snap.lastMove}
            canPlay={yourTurn}
            onCell={onCell}
            youMark={you?.mark}
          />
        )}

        {finished && (
          <div className="mt-6 flex w-full max-w-[380px] flex-col gap-2">
            {isHost && (
              <button type="button" className="btn-primary w-full" onClick={onPlayAgain}>
                Play again
              </button>
            )}
            {!isHost && (
              <p className="text-center text-xs text-white/45">Waiting for host to restart…</p>
            )}
            <button type="button" className="btn-ghost w-full" onClick={onLeave}>
              Leave
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
