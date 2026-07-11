"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  COUNTDOWN_SEC,
  COURT_H,
  TICK_DT,
  aiTargetY01,
  beginMatch,
  createLobbyState,
  startPlaying,
  step,
  toSnapshot,
  y01ToCourt,
  type PongSnapshot,
  type PongState,
} from "@game-arena/pong-shared";
import { Hud } from "@/games/pong/components/Hud";
import { CountdownOverlay } from "@/games/pong/components/CountdownOverlay";
import { GameOverCard } from "@/games/pong/components/GameOverCard";
import { emptyKeys, integrateKeys, y01FromClientY } from "@/games/pong/lib/input";
import { drawPong } from "@/games/pong/lib/render";

type Props = {
  playerName?: string;
  onExit: () => void;
};

function bootstrapSolo(playerName: string): PongState {
  const state = createLobbyState();
  state.players = [
    { id: "cpu", name: "Computer", side: "left", connected: true },
    { id: "human", name: playerName.trim().slice(0, 16) || "You", side: "right", connected: true },
  ];
  beginMatch(state);
  return state;
}

export function SoloPong({ playerName = "You", onExit }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<PongState>(bootstrapSolo(playerName));
  const y01Ref = useRef(0.5);
  const keysRef = useRef(emptyKeys());
  const localYCourtRef = useRef(COURT_H / 2);
  const snapRef = useRef<PongSnapshot | null>(toSnapshot(stateRef.current));
  const accumRef = useRef(0);
  const lastTsRef = useRef(0);
  const rafRef = useRef(0);
  const countdownRef = useRef(COUNTDOWN_SEC);
  const pausedRef = useRef(false);

  const [snap, setSnap] = useState<PongSnapshot | null>(() => toSnapshot(stateRef.current));
  const [countdown, setCountdown] = useState(COUNTDOWN_SEC);
  const [paused, setPaused] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const clearInput = useCallback(() => {
    keysRef.current = emptyKeys();
    y01Ref.current = 0.5;
  }, []);

  const restart = useCallback(() => {
    stateRef.current = bootstrapSolo(playerName);
    countdownRef.current = COUNTDOWN_SEC;
    accumRef.current = 0;
    lastTsRef.current = 0;
    y01Ref.current = 0.5;
    localYCourtRef.current = COURT_H / 2;
    pausedRef.current = false;
    setPaused(false);
    setGameOver(false);
    setCountdown(COUNTDOWN_SEC);
    const sc = toSnapshot(stateRef.current);
    snapRef.current = sc;
    setSnap(sc);
  }, [playerName]);

  const setPausedState = useCallback(
    (next: boolean) => {
      if (stateRef.current.status === "gameover") return;
      pausedRef.current = next;
      setPaused(next);
      if (next) clearInput();
      lastTsRef.current = 0;
      accumRef.current = 0;
    },
    [clearInput],
  );

  // Keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent, down: boolean) => {
      if (down && (e.code === "Escape" || e.code === "KeyP")) {
        if (stateRef.current.status !== "gameover") {
          e.preventDefault();
          setPausedState(!pausedRef.current);
        }
        return;
      }
      if (pausedRef.current) {
        if (down && (e.code === "Space" || e.code === "Enter")) {
          e.preventDefault();
          setPausedState(false);
        }
        return;
      }
      if (e.code === "ArrowUp" || e.code === "KeyW") {
        keysRef.current.up = down;
        e.preventDefault();
      }
      if (e.code === "ArrowDown" || e.code === "KeyS") {
        keysRef.current.down = down;
        e.preventDefault();
      }
      if (down && (e.code === "Space" || e.code === "Enter") && stateRef.current.status === "gameover") {
        restart();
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
  }, [restart, setPausedState]);

  // Pointer
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const setFromEvent = (clientY: number) => {
      if (pausedRef.current || stateRef.current.status === "gameover") return;
      const rect = el.getBoundingClientRect();
      y01Ref.current = y01FromClientY(clientY, rect);
    };
    const onDown = (e: PointerEvent) => {
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      setFromEvent(e.clientY);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse" || el.hasPointerCapture(e.pointerId)) {
        setFromEvent(e.clientY);
      }
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
    };
  }, []);

  // Auto-pause when leaving tab
  useEffect(() => {
    const onVis = () => {
      if (document.hidden && stateRef.current.status !== "gameover") {
        setPausedState(true);
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [setPausedState]);

  // Sim + render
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
      let dt = (ts - lastTsRef.current) / 1000;
      lastTsRef.current = ts;
      dt = Math.min(dt, 0.05);

      const state = stateRef.current;
      const isPaused = pausedRef.current;

      if (!isPaused && state.status !== "gameover") {
        // Keyboard toward target
        y01Ref.current = integrateKeys(y01Ref.current, keysRef.current, dt);
        localYCourtRef.current = y01ToCourt(y01Ref.current);

        accumRef.current += dt;
        while (accumRef.current >= TICK_DT) {
          if (state.status === "countdown") {
            countdownRef.current -= TICK_DT;
            if (countdownRef.current <= 0) {
              countdownRef.current = 0;
              startPlaying(state);
              setCountdown(0);
            } else {
              setCountdown(Math.ceil(countdownRef.current));
            }
          } else if (state.status === "playing") {
            // AI left + human right
            const aiY = aiTargetY01(state, "left", 0.7);
            step(
              state,
              [
                { playerId: "cpu", y: aiY },
                { playerId: "human", y: y01Ref.current },
              ],
              TICK_DT,
            );
            if (stateRef.current.status === "gameover") {
              setGameOver(true);
            }
          }
          accumRef.current -= TICK_DT;
        }

        const sc = toSnapshot(state);
        // Right paddle uses local prediction
        snapRef.current = sc;
        setSnap(sc);
      }

      const sc = snapRef.current;
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      if (sc) {
        drawPong(ctx, w, h, {
          leftY: sc.left.y,
          rightY: sc.right.y,
          ball: sc.ball,
          localSide: "right",
          localY:
            sc.status === "playing" || sc.status === "countdown"
              ? localYCourtRef.current
              : undefined,
        });
      }

      rafRef.current = requestAnimationFrame(frame);
    };

    rafRef.current = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafRef.current);
      ro.disconnect();
    };
  }, []);

  const winnerName =
    snap?.winnerId === "human"
      ? playerName.trim() || "You"
      : snap?.winnerId === "cpu"
        ? "Computer"
        : null;
  const youWon = snap?.winnerId === "human";

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#1A0F1F]">
      <div
        ref={wrapRef}
        className="absolute inset-0 touch-none select-none"
        style={{ touchAction: "none", cursor: "ns-resize" }}
        aria-label="Pong vs computer. Drag or use W/S to move your paddle."
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>

      <Hud
        scoreLeft={snap?.scoreLeft ?? 0}
        scoreRight={snap?.scoreRight ?? 0}
        status={paused ? "paused" : (snap?.status ?? "countdown")}
        roomCode="CPU"
        serveTimer={snap?.serveTimer}
      />
      {!paused && !gameOver && (
        <CountdownOverlay value={snap?.status === "countdown" ? countdown : null} />
      )}

      <button
        type="button"
        className="pointer-events-auto absolute left-2 top-[4.75rem] z-20 rounded-xl bg-white/12 px-2.5 py-1.5 font-[family-name:var(--font-inter)] text-[11px] text-white/80 backdrop-blur-md hover:bg-white/18 sm:left-5 sm:top-24 sm:rounded-2xl sm:px-3 sm:py-2 sm:text-xs"
        onClick={onExit}
      >
        Menu
      </button>
      {!gameOver && !paused && (
        <button
          type="button"
          className="pointer-events-auto absolute right-2 top-[4.75rem] z-20 rounded-xl bg-white/12 px-2.5 py-1.5 font-[family-name:var(--font-inter)] text-[11px] text-white/80 backdrop-blur-md hover:bg-white/18 sm:right-5 sm:top-24 sm:rounded-2xl sm:px-3 sm:py-2 sm:text-xs"
          onClick={() => setPausedState(true)}
        >
          Pause
        </button>
      )}

      {paused && !gameOver && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#1A0F1F]/45 p-3 backdrop-blur-[3px] safe-pb">
          <div className="modal-card text-center">
            <p className="label mb-2">Offline</p>
            <h2 className="font-[family-name:var(--font-space)] text-3xl text-white">Paused</h2>
            <p className="mt-3 font-[family-name:var(--font-inter)] text-sm text-white/60">
              Playing vs Computer on this device.
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <button type="button" className="btn-primary w-full" onClick={() => setPausedState(false)}>
                Resume
              </button>
              <button type="button" className="btn-ghost w-full" onClick={onExit}>
                Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {gameOver && snap && (
        <GameOverCard
          scoreLeft={snap.scoreLeft}
          scoreRight={snap.scoreRight}
          winnerName={winnerName}
          youWon={youWon}
          isHost
          onPlayAgain={restart}
          onLeave={onExit}
        />
      )}

      <div
        className="pointer-events-none absolute left-1/2 z-10 hidden -translate-x-1/2 text-center font-[family-name:var(--font-inter)] text-xs text-white/50 sm:block"
        style={{ bottom: "max(1rem, env(safe-area-inset-bottom))" }}
      >
        Computer (left) vs You (right) · Drag · W/S · Esc pause
      </div>
    </div>
  );
}
