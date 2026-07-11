"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  COURT_H,
  type PongRoomPublic,
  type PongSnapshot,
  type Side,
} from "@game-arena/pong-shared";
import { Lobby } from "@/games/pong/components/Lobby";
import { Hud } from "@/games/pong/components/Hud";
import { CountdownOverlay } from "@/games/pong/components/CountdownOverlay";
import { GameOverCard } from "@/games/pong/components/GameOverCard";
import { getPongSocket } from "@/games/pong/lib/socket";
import { emptyKeys, integrateKeys, y01FromClientY } from "@/games/pong/lib/input";
import { drawPong } from "@/games/pong/lib/render";

type Props = {
  playerName: string;
  initialMode: "create" | "join";
  joinCode?: string;
  onExit: () => void;
};

export function PongGame({ playerName, initialMode, joinCode, onExit }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const y01Ref = useRef(0.5);
  const keysRef = useRef(emptyKeys());
  const localYCourtRef = useRef(COURT_H / 2);
  const snapRef = useRef<PongSnapshot | null>(null);
  const sideRef = useRef<Side | null>(null);
  const lastTsRef = useRef(0);
  const rafRef = useRef(0);

  const [room, setRoom] = useState<PongRoomPublic | null>(null);
  const [snap, setSnap] = useState<PongSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [starting, setStarting] = useState(false);

  const emitInput = useCallback(() => {
    const s = getPongSocket();
    if (s.connected) s.emit("input", { y: y01Ref.current });
  }, []);

  useEffect(() => {
    const s = getPongSocket();

    const onConnect = () => {
      setConnected(true);
      setError(null);
      if (initialMode === "create") {
        s.emit("room:create", { name: playerName }, (res) => {
          if (!res?.ok) {
            setError(res && "error" in res ? res.error : "Couldn’t create the room. Try again.");
          }
        });
      } else {
        s.emit("room:join", { code: joinCode ?? "", name: playerName }, (res) => {
          if (!res?.ok) {
            setError(res && "error" in res ? res.error : "Couldn’t join. Check the code and try again.");
          }
        });
      }
    };

    const onDisconnect = () => setConnected(false);

    const onRoomState = (st: PongRoomPublic) => {
      setRoom(st);
      const me = st.players.find((p) => p.id === st.youId);
      sideRef.current = me?.side ?? null;
    };

    const onSnapshot = (sc: PongSnapshot) => {
      snapRef.current = sc;
      setSnap(sc);
    };

    const onError = (p: { message: string }) => setError(p.message);

    s.on("connect", onConnect);
    s.on("disconnect", onDisconnect);
    s.on("room:state", onRoomState);
    s.on("game:snapshot", onSnapshot);
    s.on("room:error", onError);

    if (s.connected) onConnect();
    else s.connect();

    return () => {
      s.off("connect", onConnect);
      s.off("disconnect", onDisconnect);
      s.off("room:state", onRoomState);
      s.off("game:snapshot", onSnapshot);
      s.off("room:error", onError);
      s.emit("room:leave");
    };
  }, [initialMode, joinCode, playerName]);

  // Keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent, down: boolean) => {
      if (e.code === "ArrowUp" || e.code === "KeyW") {
        keysRef.current.up = down;
        e.preventDefault();
      }
      if (e.code === "ArrowDown" || e.code === "KeyS") {
        keysRef.current.down = down;
        e.preventDefault();
      }
    };
    const kd = (e: KeyboardEvent) => onKey(e, true);
    const ku = (e: KeyboardEvent) => onKey(e, false);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    return () => {
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  }, []);

  // Pointer aim on canvas wrap
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;

    const setFromEvent = (clientY: number) => {
      const rect = el.getBoundingClientRect();
      y01Ref.current = y01FromClientY(clientY, rect);
      emitInput();
    };

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.buttons === 0 && e.type !== "pointermove") return;
      // Always track move when over canvas for mouse; touch requires contact
      if (e.pointerType === "mouse" || e.pressure > 0 || e.buttons > 0 || e.type === "pointerdown") {
        setFromEvent(e.clientY);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse" || el.hasPointerCapture(e.pointerId)) {
        setFromEvent(e.clientY);
      }
    };

    const onDown = (e: PointerEvent) => {
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      setFromEvent(e.clientY);
    };

    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onPointer);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onPointer);
    };
  }, [emitInput, room?.status]);

  // Keyboard integrate + input emit ~25 Hz
  useEffect(() => {
    let last = performance.now();
    const id = setInterval(() => {
      const st = room?.status;
      if (st !== "playing" && st !== "countdown") return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      y01Ref.current = integrateKeys(y01Ref.current, keysRef.current, dt);
      // Local prediction court Y
      const half = 44;
      localYCourtRef.current = half + y01Ref.current * (COURT_H - 88);
      emitInput();
    }, 40);
    return () => clearInterval(id);
  }, [emitInput, room?.status]);

  // Render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { clientWidth: w, clientHeight: h } = wrap;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const frame = (ts: number) => {
      if (!lastTsRef.current) lastTsRef.current = ts;
      lastTsRef.current = ts;
      const sc = snapRef.current;
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;

      if (sc && (sc.status === "playing" || sc.status === "countdown" || sc.status === "gameover")) {
        drawPong(ctx, w, h, {
          leftY: sc.left.y,
          rightY: sc.right.y,
          ball: sc.ball,
          localSide: sideRef.current ?? undefined,
          localY:
            sc.status === "playing" || sc.status === "countdown"
              ? localYCourtRef.current
              : undefined,
        });
      } else {
        ctx.fillStyle = "#1A0F1F";
        ctx.fillRect(0, 0, w, h);
      }
      rafRef.current = requestAnimationFrame(frame);
    };
    rafRef.current = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafRef.current);
      ro.disconnect();
    };
  }, []);

  const onStart = () => {
    setStarting(true);
    getPongSocket().emit("room:start", (res) => {
      setStarting(false);
      if (res && !res.ok) setError(res.error ?? "Couldn’t start the match. Try again.");
    });
  };

  const onPlayAgain = () => {
    getPongSocket().emit("room:playAgain", (res) => {
      if (res && !res.ok) setError(res.error ?? "Restart failed");
    });
  };

  const onLeave = () => {
    getPongSocket().emit("room:leave");
    onExit();
  };

  const showGame =
    room &&
    (room.status === "playing" ||
      room.status === "countdown" ||
      room.status === "gameover" ||
      !!snap);
  const isHost = room?.youId === room?.hostId;
  const youWon = !!(snap?.winnerId && room && snap.winnerId === room.youId);
  const winnerName =
    snap?.players.find((p) => p.id === snap.winnerId)?.name ?? null;

  // Lobby overlay when not actively in a match view
  const showLobbyOverlay =
    !room ||
    room.status === "lobby" ||
    (!connected && !error) ||
    (error && !room);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#1A0F1F]">
      <div
        ref={wrapRef}
        className="absolute inset-0 touch-none select-none"
        style={{ touchAction: "none", cursor: "ns-resize" }}
        aria-label="Pong court. Drag or use W/S and arrows to move your paddle."
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>

      {showLobbyOverlay && (
        <div className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-[#1A0F1F]/35 p-3 backdrop-blur-[2px] safe-pb sm:p-6">
          {!connected && !error ? (
            <div className="modal-card text-center">
              <p className="font-[family-name:var(--font-space)] text-lg text-white">
                Getting you into the arena…
              </p>
              <p className="mt-2 font-[family-name:var(--font-inter)] text-sm text-white/55">
                This can take a few seconds if the lobby is waking up. Hang tight.
              </p>
            </div>
          ) : error && !room ? (
            <div className="modal-card text-center">
              <p className="text-[#E85D75]">{error}</p>
              <button type="button" className="btn-primary mt-4 w-full" onClick={onLeave}>
                Back
              </button>
            </div>
          ) : room && room.status === "lobby" ? (
            <Lobby
              room={room}
              onStart={onStart}
              onLeave={onLeave}
              starting={starting}
              error={error}
            />
          ) : null}
        </div>
      )}

      {showGame && room && room.status !== "lobby" && (
        <>
          <Hud
            scoreLeft={snap?.scoreLeft ?? room.scoreLeft}
            scoreRight={snap?.scoreRight ?? room.scoreRight}
            status={snap?.status ?? room.status}
            roomCode={room.code}
            serveTimer={snap?.serveTimer}
          />
          <CountdownOverlay value={room.status === "countdown" ? room.countdown : null} />
          {snap?.status === "gameover" && (
            <GameOverCard
              scoreLeft={snap.scoreLeft}
              scoreRight={snap.scoreRight}
              winnerName={winnerName}
              youWon={youWon}
              isHost={!!isHost}
              onPlayAgain={isHost ? onPlayAgain : undefined}
              onLeave={onLeave}
            />
          )}
          <button
            type="button"
            className="pointer-events-auto absolute left-2 top-[4.75rem] z-20 rounded-xl bg-white/12 px-2.5 py-1.5 font-[family-name:var(--font-inter)] text-[11px] text-white/80 backdrop-blur-md hover:bg-white/18 sm:left-5 sm:top-24 sm:rounded-2xl sm:px-3 sm:py-2 sm:text-xs"
            onClick={onLeave}
          >
            Leave
          </button>
          <div
            className="pointer-events-none absolute left-1/2 z-10 hidden -translate-x-1/2 text-center font-[family-name:var(--font-inter)] text-xs text-white/50 sm:block"
            style={{ bottom: "max(1rem, env(safe-area-inset-bottom))" }}
          >
            Drag · W/S or ↑↓ · first to 7
          </div>
        </>
      )}
    </div>
  );
}
