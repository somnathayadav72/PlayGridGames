"use client";

import { COLORS } from "@snack/shared";
import type { RoomPublicState } from "@snack/shared";
import { SensitivityControl } from "@/games/snake/components/SensitivityControl";

type Props = {
  room: RoomPublicState;
  onStart: () => void;
  onLeave: () => void;
  starting?: boolean;
  error?: string | null;
  sensitivity: number;
  onSensitivityChange: (v: number) => void;
};

export function Lobby({
  room,
  onStart,
  onLeave,
  starting,
  error,
  sensitivity,
  onSensitivityChange,
}: Props) {
  const isHost = room.youId === room.hostId;
  const canStart = isHost && room.players.filter((p) => p.connected).length >= room.minPlayersToStart;

  return (
    <div className="modal-card max-h-[min(88dvh,720px)] w-[min(92vw,440px)] overflow-y-auto">
      <p className="label">Room lobby</p>
      <h2 className="mt-1 font-[family-name:var(--font-space)] text-3xl text-white">
        Code{" "}
        <span className="tracking-[0.2em] text-[#FFE9A8]">{room.code}</span>
      </h2>
      <p className="mt-2 font-[family-name:var(--font-inter)] text-sm text-white/60">
        Share this code with friends (2–4 players). Host starts when ready.
      </p>

      <ul className="mt-5 space-y-2">
        {room.players.map((p) => {
          const color = COLORS.players[p.colorIndex % COLORS.players.length];
          const you = p.id === room.youId;
          const host = p.id === room.hostId;
          return (
            <li
              key={p.id}
              className="flex items-center justify-between rounded-2xl bg-white/8 px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <span
                  className="inline-block h-3 w-3 rounded-full shadow-[0_0_12px_currentColor]"
                  style={{ background: color, color }}
                />
                <span className="font-[family-name:var(--font-space)] text-white">
                  {p.name}
                  {you ? " (you)" : ""}
                  {host ? " · host" : ""}
                </span>
              </div>
              <span className="font-[family-name:var(--font-inter)] text-xs text-white/45">
                {p.connected ? "ready" : "offline"}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 rounded-2xl bg-white/8 px-4 py-4">
        <SensitivityControl value={sensitivity} onChange={onSensitivityChange} compact />
      </div>

      {error && (
        <p className="mt-3 font-[family-name:var(--font-inter)] text-sm text-[#E85D75]">{error}</p>
      )}

      <div className="mt-6 flex flex-col gap-2">
        {isHost ? (
          <button
            type="button"
            className="btn-primary w-full disabled:opacity-50"
            disabled={!canStart || starting}
            onClick={onStart}
          >
            {starting ? "Starting…" : "Start match"}
          </button>
        ) : (
          <p className="text-center font-[family-name:var(--font-inter)] text-sm text-white/55">
            Waiting for host to start…
          </p>
        )}
        <button type="button" className="btn-ghost w-full" onClick={onLeave}>
          Leave room
        </button>
      </div>
    </div>
  );
}
