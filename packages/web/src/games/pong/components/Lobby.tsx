"use client";

import { COLORS } from "@game-arena/pong-shared";
import type { PongRoomPublic } from "@game-arena/pong-shared";

type Props = {
  room: PongRoomPublic;
  onStart: () => void;
  onLeave: () => void;
  starting?: boolean;
  error?: string | null;
};

export function Lobby({ room, onStart, onLeave, starting, error }: Props) {
  const isHost = room.youId === room.hostId;
  const ready = room.players.filter((p) => p.connected).length >= room.minPlayers;
  const you = room.players.find((p) => p.id === room.youId);

  return (
    <div className="modal-card text-left">
      <p className="label">Room lobby</p>
      <h2 className="mt-1 font-[family-name:var(--font-space)] text-2xl text-white sm:text-3xl">
        Arena Pong
      </h2>
      <p className="mt-2 font-[family-name:var(--font-inter)] text-sm text-white/55">
        First to 7. You are{" "}
        <span style={{ color: you?.side === "left" ? COLORS.leftPaddle : COLORS.rightPaddle }}>
          {you?.side === "left" ? "Left (amber)" : "Right (teal)"}
        </span>
        .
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
            className="flex items-center justify-between rounded-2xl bg-white/8 px-4 py-2.5"
          >
            <span className="flex items-center gap-2 font-[family-name:var(--font-space)] text-white">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{
                  background: p.side === "left" ? COLORS.leftPaddle : COLORS.rightPaddle,
                  opacity: p.connected ? 1 : 0.35,
                }}
              />
              {p.name}
              {p.id === room.youId ? " (you)" : ""}
              {p.id === room.hostId ? " · host" : ""}
            </span>
            <span className="font-[family-name:var(--font-inter)] text-xs text-white/45">
              {p.connected ? "ready" : "offline"}
            </span>
          </li>
        ))}
        {room.players.length < 2 && (
          <li className="rounded-2xl border border-dashed border-white/15 px-4 py-2.5 font-[family-name:var(--font-inter)] text-sm text-white/40">
            Waiting for opponent…
          </li>
        )}
      </ul>

      {error && (
        <p className="mt-3 font-[family-name:var(--font-inter)] text-sm text-[#E85D75]">{error}</p>
      )}

      <div className="mt-5 flex flex-col gap-2">
        {isHost ? (
          <button
            type="button"
            className="btn-primary w-full disabled:opacity-50"
            disabled={!ready || starting}
            onClick={onStart}
          >
            {starting ? "Starting…" : ready ? "Start match" : "Need 2 players"}
          </button>
        ) : (
          <p className="text-center font-[family-name:var(--font-inter)] text-xs text-white/45">
            Waiting for host to start…
          </p>
        )}
        <button type="button" className="btn-ghost w-full" onClick={onLeave}>
          Leave
        </button>
      </div>
    </div>
  );
}
