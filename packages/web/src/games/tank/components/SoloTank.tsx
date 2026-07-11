"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  COUNTDOWN_SEC,
  TICK_DT,
  beginMatch,
  createLobbyState,
  pickTankAiInput,
  startPlaying,
  step,
  toSnapshot,
  type TankSnapshot,
  type TankState,
} from "@game-arena/tank-shared";
import { TankMobileControls } from "@/games/tank/components/TankMobileControls";
import {
  emptyTankKeys,
  mergeDrive,
  type StickState,
} from "@/games/tank/lib/input";
import { drawTankArena } from "@/games/tank/lib/render";

type Props = {
  playerName: string;
  onExit: () => void;
};

function bootstrap(name: string): TankState {
  const s = createLobbyState();
  beginMatch(s, [
    { id: "human", name: name.trim().slice(0, 16) || "You" },
    { id: "cpu", name: "Computer" },
  ]);
  return s;
}

export function SoloTank({ playerName, onExit }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef(bootstrap(playerName));
  const keysRef = useRef(emptyTankKeys());
  const stickRef = useRef<StickState>(null);
  const lastTs = useRef(0);
  const accumRef = useRef(0);
  const raf = useRef(0);
  const snapRef = useRef(toSnapshot(stateRef.current));
  const pausedRef = useRef(false);

  const [snap, setSnap] = useState(() => toSnapshot(stateRef.current));
  const [paused, setPaused] = useState(false);

  const restart = useCallback(() => {
    stateRef.current = bootstrap(playerName);
    snapRef.current = toSnapshot(stateRef.current);
    setSnap(snapRef.current);
    setPaused(false);
    pausedRef.current = false;
    lastTs.current = 0;
    accumRef.current = 0;
    stickRef.current = null;
    keysRef.current = emptyTankKeys();
  }, [playerName]);

  // PC: arrows + Space only (no cursor)
  useEffect(() => {
    const onKey = (e: KeyboardEvent, down: boolean) => {
      if (down && (e.code === "Escape" || e.code === "KeyP")) {
        if (stateRef.current.status === "playing" || stateRef.current.status === "countdown") {
          e.preventDefault();
          pausedRef.current = !pausedRef.current;
          setPaused(pausedRef.current);
          lastTs.current = 0;
          accumRef.current = 0;
        }
        return;
      }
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
      if (down && e.code === "KeyR" && stateRef.current.status === "gameover") restart();
    };
    const kd = (e: KeyboardEvent) => onKey(e, true);
    const ku = (e: KeyboardEvent) => onKey(e, false);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    return () => {
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  }, [restart]);

  useEffect(() => {
    const onVis = () => {
      if (document.hidden && stateRef.current.status === "playing") {
        pausedRef.current = true;
        setPaused(true);
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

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

    let uiAccum = 0;

    const frame = (ts: number) => {
      if (!lastTs.current) lastTs.current = ts;
      let frameDt = (ts - lastTs.current) / 1000;
      lastTs.current = ts;
      frameDt = Math.min(frameDt, 0.05);

      const state = stateRef.current;

      if (!pausedRef.current) {
        if (state.status === "countdown") {
          state.countdown -= frameDt;
          if (state.countdown <= 0) startPlaying(state);
        } else if (state.status === "playing") {
          accumRef.current += frameDt;
          if (accumRef.current > 0.2) accumRef.current = 0.2;

          while (accumRef.current >= TICK_DT) {
            const drive = mergeDrive(keysRef.current, stickRef.current);
            const humanIn = {
              playerId: "human",
              throttle: drive.throttle,
              turn: drive.turn,
              aim: null as number | null,
              fire: drive.fire,
            };
            const aiIn = pickTankAiInput(state, "cpu", "human");
            step(state, [humanIn, aiIn], TICK_DT);
            accumRef.current -= TICK_DT;
            if (state.status !== "playing") break;
          }
        }
      }

      const live = toSnapshot(state);
      snapRef.current = live;

      uiAccum += frameDt;
      if (uiAccum >= 1 / 20) {
        uiAccum = 0;
        setSnap(live);
      }

      drawTankArena(ctx, wrap.clientWidth, wrap.clientHeight, live);
      raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf.current);
      ro.disconnect();
    };
  }, []);

  const me = snap.tanks.find((t) => t.id === "human");
  const cpu = snap.tanks.find((t) => t.id === "cpu");
  const over = snap.status === "gameover";
  const youWin = snap.winnerId === "human";
  const showMobile = !paused && !over;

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
          onClick={onExit}
        >
          ← Menu
        </button>
        <div className="hud-card flex min-w-0 flex-1 items-center justify-center gap-4 px-3 py-2 sm:max-w-sm sm:flex-none">
          <span className="font-[family-name:var(--font-space)] text-lg tabular-nums text-[#F2A65A]">
            {me?.score ?? 0}
          </span>
          <span className="text-xs text-white/40">first to {snap.scoreToWin}</span>
          <span className="font-[family-name:var(--font-space)] text-lg tabular-nums text-[#7CB342]">
            {cpu?.score ?? 0}
          </span>
        </div>
        <button
          type="button"
          className="pointer-events-auto hud-card px-3 py-2 text-sm text-white/80"
          onClick={() => {
            if (over) return;
            pausedRef.current = !pausedRef.current;
            setPaused(pausedRef.current);
            lastTs.current = 0;
            accumRef.current = 0;
          }}
        >
          {paused ? "Resume" : "Pause"}
        </button>
      </div>

      {/* PC hint only */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 hidden justify-center px-3 safe-pb md:flex"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <div className="hud-card px-4 py-2 text-center text-xs text-white/60 sm:text-sm">
          ↑↓ drive · ←→ turn · Space fire
        </div>
      </div>

      {showMobile && (
        <TankMobileControls
          onStick={(v) => {
            stickRef.current = v;
          }}
          onFire={(down) => {
            keysRef.current.fire = down;
          }}
        />
      )}

      {snap.status === "countdown" && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          <p className="font-[family-name:var(--font-space)] text-6xl text-[#FFE9A8]">
            {Math.max(1, Math.ceil(snap.countdown || COUNTDOWN_SEC))}
          </p>
        </div>
      )}

      {paused && !over && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#1A0F1F]/50 p-4 backdrop-blur-[2px]">
          <div className="modal-card max-w-sm">
            <p className="label">Paused</p>
            <h2 className="mt-1 font-[family-name:var(--font-space)] text-2xl text-white">Tank Duel</h2>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                className="btn-primary w-full"
                onClick={() => {
                  pausedRef.current = false;
                  setPaused(false);
                  lastTs.current = 0;
                  accumRef.current = 0;
                }}
              >
                Resume
              </button>
              <button type="button" className="btn-ghost w-full" onClick={restart}>
                Restart
              </button>
              <button type="button" className="btn-ghost w-full text-white/55" onClick={onExit}>
                Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {over && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#1A0F1F]/45 p-4 backdrop-blur-[2px]">
          <div className="modal-card max-w-sm">
            <p className="label text-[#7CB342]">{youWin ? "Victory" : "Defeat"}</p>
            <h2 className="mt-1 font-[family-name:var(--font-space)] text-3xl text-white">
              {youWin ? "You win!" : "Computer wins"}
            </h2>
            <p className="mt-2 text-sm text-white/60">
              {me?.score ?? 0} – {cpu?.score ?? 0}
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button type="button" className="btn-primary w-full" onClick={restart}>
                Play again
              </button>
              <button type="button" className="btn-ghost w-full" onClick={onExit}>
                Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
