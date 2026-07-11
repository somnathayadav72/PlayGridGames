"use client";

import { useEffect, useRef, useState } from "react";
import type { RoomPublicState, TankSnapshot } from "@game-arena/tank-shared";
import { TankMobileControls } from "@/games/tank/components/TankMobileControls";
import {
  emptyTankKeys,
  mergeDrive,
  type StickState,
} from "@/games/tank/lib/input";
import { pushTankSnap, sampleTankSnap, type TankSnapBuf } from "@/games/tank/lib/interpolate";
import { drawTankArena } from "@/games/tank/lib/render";
import { getTankSocket } from "@/games/tank/lib/socket";

type Props = {
  playerName: string;
  initialMode: "create" | "join";
  joinCode?: string;
  onExit: () => void;
};

export function TankGame({ playerName, initialMode, joinCode, onExit }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const keysRef = useRef(emptyTankKeys());
  const stickRef = useRef<StickState>(null);
  const snapRef = useRef<TankSnapshot | null>(null);
  const bufRef = useRef<TankSnapBuf>({ from: null, to: null, fromAt: 0, toAt: 0 });
  const youIdRef = useRef<string | null>(null);
  const raf = useRef(0);

  const [room, setRoom] = useState<RoomPublicState | null>(null);
  const [snap, setSnap] = useState<TankSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [starting, setStarting] = useState(false);
  const [youId, setYouId] = useState<string | null>(null);

  useEffect(() => {
    const s = getTankSocket();
    const onConnect = () => {
      setConnected(true);
      setError(null);
      if (initialMode === "create") {
        s.emit("room:create", { name: playerName }, (res) => {
          if (!res?.ok) {
            setError(res?.error ?? "Create failed");
            return;
          }
          if (res.playerId) {
            setYouId(res.playerId);
            youIdRef.current = res.playerId;
          }
        });
      } else {
        s.emit("room:join", { code: joinCode ?? "", name: playerName }, (res) => {
          if (!res?.ok) {
            setError(res?.error ?? "Join failed");
            return;
          }
          if (res.playerId) {
            setYouId(res.playerId);
            youIdRef.current = res.playerId;
          }
        });
      }
    };
    const onRoom = (st: RoomPublicState) => {
      setRoom(st);
      setYouId(st.youId);
      youIdRef.current = st.youId;
    };
    const onSnap = (sc: TankSnapshot) => {
      pushTankSnap(bufRef.current, sc);
      snapRef.current = sc;
      setSnap(sc);
    };

    s.on("connect", onConnect);
    s.on("disconnect", () => setConnected(false));
    s.on("room:state", onRoom);
    s.on("game:snapshot", onSnap);
    s.on("room:error", (p) => setError(p.error));

    if (s.connected) onConnect();
    else s.connect();

    return () => {
      s.off("connect", onConnect);
      s.off("room:state", onRoom);
      s.off("game:snapshot", onSnap);
      s.emit("room:leave");
    };
  }, [initialMode, joinCode, playerName]);

  // PC: arrows + Space · Mobile: stick + FIRE · no cursor
  useEffect(() => {
    const onKey = (e: KeyboardEvent, down: boolean) => {
      if (e.code === "ArrowUp") {
        keysRef.current.up = down;
        e.preventDefault();
      }
      if (e.code === "ArrowDown") {
        keysRef.current.down = down;
        e.preventDefault();
      }
      if (e.code === "ArrowLeft") {
        keysRef.current.left = down;
        e.preventDefault();
      }
      if (e.code === "ArrowRight") {
        keysRef.current.right = down;
        e.preventDefault();
      }
      if (e.code === "Space") {
        keysRef.current.fire = down;
        e.preventDefault();
      }
    };
    const kd = (e: KeyboardEvent) => onKey(e, true);
    const ku = (e: KeyboardEvent) => onKey(e, false);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);

    const id = setInterval(() => {
      const st = room?.status;
      if (st !== "playing" && st !== "countdown") return;
      const sock = getTankSocket();
      if (!sock.connected) return;
      const drive = mergeDrive(keysRef.current, stickRef.current);
      sock.emit("input", {
        throttle: drive.throttle,
        turn: drive.turn,
        aim: null,
        fire: drive.fire,
      });
    }, 1000 / 60);

    return () => {
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
      clearInterval(id);
    };
  }, [room?.status]);

  // Render with interpolation every animation frame
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    const frame = () => {
      const sc = sampleTankSnap(bufRef.current) ?? snapRef.current;
      if (sc) drawTankArena(ctx, wrap.clientWidth, wrap.clientHeight, sc);
      raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf.current);
      ro.disconnect();
    };
  }, []);

  const leave = () => {
    getTankSocket().emit("room:leave");
    onExit();
  };

  const inLobby = !room || room.status === "lobby";
  const showArena =
    snap &&
    (snap.status === "countdown" || snap.status === "playing" || snap.status === "gameover");

  if (inLobby && !showArena) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-4 safe-pb">
        <div className="modal-card w-full max-w-md">
          {!connected && !error ? (
            <>
              <p className="font-[family-name:var(--font-space)] text-lg text-white">
                Connecting…
              </p>
              <p className="mt-2 text-sm text-white/55">Server may be waking up.</p>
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
              <p className="mt-2 text-sm text-white/60">2 players · host starts the duel</p>
              <ul className="mt-5 space-y-2">
                {room.players.map((p) => (
                  <li
                    key={p.id}
                    className="flex justify-between rounded-2xl bg-white/8 px-4 py-3"
                  >
                    <span className="text-white">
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
              <div className="mt-6 flex flex-col gap-2">
                {room.youId === room.hostId ? (
                  <button
                    type="button"
                    className="btn-primary w-full"
                    disabled={!room.canStart || starting}
                    onClick={() => {
                      setStarting(true);
                      getTankSocket().emit("room:start", (res) => {
                        setStarting(false);
                        if (!res?.ok) setError(res?.error ?? "Start failed");
                      });
                    }}
                  >
                    {starting ? "Starting…" : "Start duel"}
                  </button>
                ) : (
                  <p className="text-center text-sm text-white/55">Waiting for host…</p>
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

  const me = snap?.tanks.find((t) => t.id === youId);
  const foe = snap?.tanks.find((t) => t.id !== youId);
  const over = snap?.status === "gameover";
  const youWin = snap?.winnerId === youId;
  const isHost = room?.hostId === youId;

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#1A0F1F] select-none">
      <div
        ref={wrapRef}
        className="absolute inset-0 touch-none"
        style={{ touchAction: "none" }}
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-2 safe-pt sm:p-4">
        <button
          type="button"
          className="pointer-events-auto hud-card px-3 py-2 text-sm text-white/80"
          onClick={leave}
        >
          ← Leave
        </button>
        <div className="hud-card flex flex-1 items-center justify-center gap-4 px-3 py-2 sm:max-w-sm sm:flex-none">
          <span className="font-[family-name:var(--font-space)] text-lg tabular-nums text-[#F2A65A]">
            {me?.score ?? 0}
          </span>
          <span className="text-xs text-white/40">Room {room?.code}</span>
          <span className="font-[family-name:var(--font-space)] text-lg tabular-nums text-[#7CB342]">
            {foe?.score ?? 0}
          </span>
        </div>
        <div className="w-16" />
      </div>

      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 hidden justify-center px-3 safe-pb md:flex"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <div className="hud-card px-4 py-2 text-center text-xs text-white/60 sm:text-sm">
          ↑↓ drive · ←→ turn · Space fire
        </div>
      </div>

      {!over && snap?.status !== "lobby" && (
        <TankMobileControls
          onStick={(v) => {
            stickRef.current = v;
          }}
          onFire={(down) => {
            keysRef.current.fire = down;
          }}
        />
      )}

      {snap?.status === "countdown" && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          <p className="font-[family-name:var(--font-space)] text-6xl text-[#FFE9A8]">
            {Math.max(1, Math.ceil(snap.countdown))}
          </p>
        </div>
      )}

      {over && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#1A0F1F]/45 p-4 backdrop-blur-[2px]">
          <div className="modal-card max-w-sm">
            <p className="label">{youWin ? "Victory" : "Defeat"}</p>
            <h2 className="mt-1 font-[family-name:var(--font-space)] text-3xl text-white">
              {youWin ? "You win!" : `${foe?.name ?? "Opponent"} wins`}
            </h2>
            <div className="mt-5 flex flex-col gap-2">
              {isHost ? (
                <button
                  type="button"
                  className="btn-primary w-full"
                  onClick={() => getTankSocket().emit("room:playAgain")}
                >
                  Play again
                </button>
              ) : (
                <p className="text-center text-sm text-white/55">Waiting for host…</p>
              )}
              <button type="button" className="btn-ghost w-full" onClick={leave}>
                Leave
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
