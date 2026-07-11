"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ARENA_RADIUS_INITIAL,
  COLORS,
  PLAYER_TRAILS,
  TICK_DT,
  createLocalGame,
  step,
  type GameEvent,
  type GameState,
} from "@snack/shared";
import { drawArena } from "@/games/snake/lib/render/arena";
import { drawFood } from "@/games/snake/lib/render/food";
import { drawSnake } from "@/games/snake/lib/render/snake";
import {
  drawParticles,
  spawnDeathShock,
  spawnEatBurst,
  updateParticles,
  type Particle,
} from "@/games/snake/lib/render/particles";
import {
  drawTrails,
  spawnTrail,
  updateTrails,
  type TrailParticle,
} from "@/games/snake/lib/render/trails";
import { AnalogStick } from "@/games/snake/components/AnalogStick";
import { Hud } from "@/games/snake/components/Hud";
import { GameOverCard } from "@/games/snake/components/GameOverCard";
import { SettingsButton, useSnakeSettings } from "@/games/snake/components/SettingsButton";
import {
  aimFromDir,
  aimFromPointerToHead,
  attachPointerAim,
  clampSensitivity,
  dirFromState,
  emptyDirState,
  type PointerClient,
} from "@/games/snake/lib/input";
import type { SteerMode } from "@/games/snake/lib/settings";
import { loadSoloScores, recordSoloGame } from "@/games/snake/lib/scores";
import { sfxDeath, sfxEat, sfxShrink } from "@/games/snake/lib/sfx";

type Props = {
  playerName?: string;
  onExit?: () => void;
};

export function GameCanvas({ playerName = "You", onExit }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<GameState>(createLocalGame(playerName));
  /** Merged aim heading (radians) or null */
  const aimRef = useRef<number | null>(null);
  /** Cursor / touch: client pointer → head-relative aim */
  const pointerPointRef = useRef<PointerClient | null>(null);
  /** On-screen stick (when active, overrides cursor) */
  const analogRef = useRef<{ x: number; y: number } | null>(null);
  /** WASD / arrows backup */
  const keysRef = useRef(emptyDirState());
  const particlesRef = useRef<Particle[]>([]);
  const trailsRef = useRef<TrailParticle[]>([]);
  const trailAccRef = useRef(0);
  const vignetteRef = useRef(0);
  const shakeRef = useRef(0);
  const displayScoreRef = useRef(0);
  const accumRef = useRef(0);
  const lastTsRef = useRef(0);
  const rafRef = useRef(0);
  const hudAccRef = useRef(0);
  const { sensitivity, setSensitivity, steerMode, setSteerMode } = useSnakeSettings();
  const sensitivityRef = useRef(sensitivity);
  sensitivityRef.current = sensitivity;
  const steerModeRef = useRef<SteerMode>(steerMode);
  steerModeRef.current = steerMode;

  const [hud, setHud] = useState({
    score: 0,
    displayScore: 0,
    timeToShrink: 20,
    arenaRadius: ARENA_RADIUS_INITIAL,
    status: "playing" as GameState["status"] | "paused",
    alive: true,
  });
  const [gameOver, setGameOver] = useState(false);
  const [paused, setPaused] = useState(false);
  const [bestScore, setBestScore] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);
  const scoredRunRef = useRef(false);
  const pausedRef = useRef(false);
  /** Settings sheet open — freeze sim without full pause UI */
  const settingsHoldRef = useRef(false);
  const gameOverRef = useRef(false);

  useEffect(() => {
    setBestScore(loadSoloScores().bestScore);
  }, []);

  const clearSteer = useCallback(() => {
    pointerPointRef.current = null;
    analogRef.current = null;
    keysRef.current = emptyDirState();
    aimRef.current = null;
  }, []);

  const setPausedState = useCallback(
    (next: boolean) => {
      if (gameOverRef.current) return;
      if (stateRef.current.status !== "playing") return;
      pausedRef.current = next;
      setPaused(next);
      if (next) {
        clearSteer();
        lastTsRef.current = 0; // avoid huge dt on resume
        accumRef.current = 0;
      } else {
        lastTsRef.current = 0;
      }
    },
    [clearSteer],
  );

  const recomputeAim = useCallback(() => {
    if (pausedRef.current) {
      aimRef.current = null;
      return;
    }
    // Priority: stick (when held) → keyboard → cursor
    const stick = analogRef.current;
    if (stick) {
      aimRef.current = Math.atan2(stick.y, stick.x);
      return;
    }
    const cardinal = dirFromState(keysRef.current);
    if (cardinal) {
      aimRef.current = aimFromDir(cardinal);
      return;
    }
    const me = stateRef.current.players[0];
    const head = me?.alive ? me : null;
    const next = aimFromPointerToHead(pointerPointRef.current, wrapRef.current, head);
    // Keep last heading in head dead-zone while pointer is still active
    if (next !== null || !pointerPointRef.current) {
      aimRef.current = next;
    }
  }, []);

  const restart = useCallback(() => {
    stateRef.current = createLocalGame(playerName);
    particlesRef.current = [];
    trailsRef.current = [];
    aimRef.current = null;
    pointerPointRef.current = null;
    analogRef.current = null;
    keysRef.current = emptyDirState();
    vignetteRef.current = 0;
    shakeRef.current = 0;
    displayScoreRef.current = 0;
    accumRef.current = 0;
    scoredRunRef.current = false;
    pausedRef.current = false;
    gameOverRef.current = false;
    lastTsRef.current = 0;
    setIsNewBest(false);
    setBestScore(loadSoloScores().bestScore);
    setGameOver(false);
    setPaused(false);
    setHud({
      score: 0,
      displayScore: 0,
      timeToShrink: stateRef.current.timeToShrink,
      arenaRadius: stateRef.current.arenaRadius,
      status: "playing",
      alive: true,
    });
  }, [playerName]);

  // Auto-pause when leaving the tab / app (iPhone home, switch apps, other tab)
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && !gameOverRef.current && stateRef.current.status === "playing") {
        setPausedState(true);
      }
    };
    const onPageHide = () => {
      if (!gameOverRef.current && stateRef.current.status === "playing") {
        setPausedState(true);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [setPausedState]);

  useEffect(() => {
    recomputeAim();
  }, [sensitivity, steerMode, recomputeAim]);

  // Keyboard: pause + WASD/arrows (always available)
  useEffect(() => {
    const onKey = (e: KeyboardEvent, down: boolean) => {
      if (down && (e.code === "Escape" || e.code === "KeyP")) {
        if (stateRef.current.status === "playing" && !gameOverRef.current) {
          e.preventDefault();
          setPausedState(!pausedRef.current);
        }
        return;
      }
      if (pausedRef.current) {
        if (down && (e.code === "Space" || e.code === "Enter") && stateRef.current.status === "playing") {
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
      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        keysRef.current.left = down;
        e.preventDefault();
      }
      if (e.code === "ArrowRight" || e.code === "KeyD") {
        keysRef.current.right = down;
        e.preventDefault();
      }
      if (down && (e.code === "Space" || e.code === "Enter") && stateRef.current.status === "gameover") {
        restart();
      }
      recomputeAim();
    };
    const kd = (e: KeyboardEvent) => onKey(e, true);
    const ku = (e: KeyboardEvent) => onKey(e, false);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    return () => {
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  }, [restart, setPausedState, recomputeAim]);

  // Cursor / touch aim — always on (not disabled by Analog settings)
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    return attachPointerAim(
      wrap,
      (point) => {
        pointerPointRef.current = point;
        recomputeAim();
      },
      {
        isBlocked: () => pausedRef.current || gameOverRef.current,
      },
    );
  }, [recomputeAim]);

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

    const handleEvents = (events: GameEvent[], state: GameState) => {
      for (const ev of events) {
        if (ev.type === "eat") {
          const color = COLORS.players[state.players.find((p) => p.id === ev.playerId)?.colorIndex ?? 0];
          particlesRef.current.push(...spawnEatBurst(ev.x, ev.y, color));
          shakeRef.current = Math.min(1, shakeRef.current + 0.25);
          sfxEat();
        } else if (ev.type === "death") {
          const color = COLORS.players[state.players.find((p) => p.id === ev.playerId)?.colorIndex ?? 0];
          particlesRef.current.push(...spawnDeathShock(ev.x, ev.y, color));
          shakeRef.current = 1;
          sfxDeath();
        } else if (ev.type === "shrink") {
          vignetteRef.current = 1;
          sfxShrink();
        } else if (ev.type === "gameover") {
          if (!scoredRunRef.current) {
            scoredRunRef.current = true;
            const finalScore = state.players[0]?.score ?? 0;
            const result = recordSoloGame(finalScore);
            setBestScore(result.bestScore);
            setIsNewBest(result.isNewBest);
          }
          gameOverRef.current = true;
          pausedRef.current = false;
          setPaused(false);
          setGameOver(true);
        }
      }
    };

    const frame = (ts: number) => {
      const isPaused = pausedRef.current || settingsHoldRef.current;
      if (!lastTsRef.current) lastTsRef.current = ts;
      let frameDt = (ts - lastTsRef.current) / 1000;
      lastTsRef.current = ts;
      frameDt = Math.min(frameDt, 0.05);

      const state = stateRef.current;

      // Fixed-step sim at TICK_DT while playing (frozen while paused)
      if (state.status === "playing" && !isPaused) {
        accumRef.current += frameDt;
        while (accumRef.current >= TICK_DT) {
          // Refresh head→pointer aim each tick (snake moves under a still cursor)
          recomputeAim();
          const events = step(
            state,
            [
              {
                playerId: "local",
                aim: aimRef.current,
                gain: clampSensitivity(sensitivityRef.current),
              },
            ],
            TICK_DT,
          );
          handleEvents(events, state);
          accumRef.current -= TICK_DT;
        }
      }

      // Score tween / FX only when not paused
      const targetScore = state.players[0]?.score ?? 0;
      if (!isPaused) {
        displayScoreRef.current += (targetScore - displayScoreRef.current) * Math.min(1, frameDt * 8);
        if (Math.abs(targetScore - displayScoreRef.current) < 0.05) {
          displayScoreRef.current = targetScore;
        }
        vignetteRef.current = Math.max(0, vignetteRef.current - frameDt / 0.3);
        shakeRef.current = Math.max(0, shakeRef.current - frameDt * 2.5);
        particlesRef.current = updateParticles(particlesRef.current, frameDt);
        trailsRef.current = updateTrails(trailsRef.current, frameDt);
      }

      // Trail spawn
      const me = state.players[0];
      if (me?.alive && !isPaused) {
        trailAccRef.current += frameDt;
        if (trailAccRef.current > 0.04) {
          trailAccRef.current = 0;
          const style = PLAYER_TRAILS[me.colorIndex % PLAYER_TRAILS.length];
          const color = COLORS.players[me.colorIndex % COLORS.players.length];
          const t = spawnTrail(me.x, me.y, me.angle, color, style);
          if (t) trailsRef.current.push(t);
        }
      }

      // Render
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      const pad = 24;
      const scale = Math.min(w, h) / (ARENA_RADIUS_INITIAL * 2 + pad * 2);
      const shakeAmp = shakeRef.current * 4;
      const sx = (Math.random() - 0.5) * shakeAmp;
      const sy = (Math.random() - 0.5) * shakeAmp;
      const cx = w / 2 + sx;
      const cy = h / 2 + sy;

      const worldToScreen = (x: number, y: number) => ({
        x: cx + x * scale,
        y: cy + y * scale,
      });

      drawArena(ctx, w, h, state.arenaRadius, worldToScreen, scale, vignetteRef.current);
      drawFood(ctx, state.food, worldToScreen, scale, ts / 1000);
      drawTrails(ctx, trailsRef.current, worldToScreen, scale);

      for (const p of state.players) {
        const color = COLORS.players[p.colorIndex % COLORS.players.length];
        drawSnake(ctx, p.segments, color, worldToScreen, scale, p.alive);
      }

      drawParticles(ctx, particlesRef.current, worldToScreen, scale);

      // Throttle React HUD (~10 Hz) — never drive React from every paint
      hudAccRef.current += frameDt;
      if (hudAccRef.current >= 0.1 || state.status === "gameover") {
        hudAccRef.current = 0;
        setHud({
          score: targetScore,
          displayScore: displayScoreRef.current,
          timeToShrink: state.timeToShrink,
          arenaRadius: state.arenaRadius,
          status: isPaused ? "paused" : state.status,
          alive: me?.alive ?? false,
        });
      }

      rafRef.current = requestAnimationFrame(frame);
    };

    rafRef.current = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafRef.current);
      ro.disconnect();
      lastTsRef.current = 0;
    };
  }, []);

  return (
    <div className="relative h-dvh w-full overflow-hidden">
      <div
        ref={wrapRef}
        className="absolute inset-0 touch-none select-none"
        style={{ touchAction: "none", cursor: "crosshair" }}
        aria-label="Game area. Point with cursor or finger — snake turns toward that spot from its head."
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>
      <Hud
        score={hud.displayScore}
        timeToShrink={hud.timeToShrink}
        arenaRadius={hud.arenaRadius}
        alive={hud.alive}
        status={hud.status}
      />
      <SettingsButton
        sensitivity={sensitivity}
        onSensitivityChange={setSensitivity}
        steerMode={steerMode}
        onSteerModeChange={(m) => {
          setSteerMode(m);
          clearSteer();
        }}
        onOpenChange={(open) => {
          settingsHoldRef.current = open;
          if (open) {
            clearSteer();
            lastTsRef.current = 0;
            accumRef.current = 0;
          } else {
            lastTsRef.current = 0;
          }
        }}
      />
      {onExit && (
        <button
          type="button"
          className="pointer-events-auto absolute left-2 top-[4.75rem] z-20 rounded-xl bg-white/12 px-2.5 py-1.5 font-[family-name:var(--font-inter)] text-[11px] text-white/80 shadow-[0_8px_24px_rgba(0,0,0,0.25)] backdrop-blur-md hover:bg-white/18 sm:left-5 sm:top-24 sm:rounded-2xl sm:px-3 sm:py-2 sm:text-xs"
          onClick={onExit}
        >
          Menu
        </button>
      )}
      {!gameOver && !paused && (
        <button
          type="button"
          className="pointer-events-auto absolute right-[3.25rem] top-[4.75rem] z-20 rounded-xl bg-white/12 px-2.5 py-1.5 font-[family-name:var(--font-inter)] text-[11px] text-white/80 shadow-[0_8px_24px_rgba(0,0,0,0.25)] backdrop-blur-md hover:bg-white/18 sm:right-[4.25rem] sm:top-24 sm:rounded-2xl sm:px-3 sm:py-2 sm:text-xs"
          onClick={() => setPausedState(true)}
          aria-label="Pause"
        >
          Pause
        </button>
      )}
      {/* Stick: always on phone; on desktop only if settings = Analog */}
      {!gameOver && !paused && (
        <div className={steerMode === "analog" ? "" : "md:hidden"}>
          <AnalogStick
            onVector={(v) => {
              if (pausedRef.current) return;
              analogRef.current = v;
              recomputeAim();
            }}
          />
        </div>
      )}
      {paused && !gameOver && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#1A0F1F]/45 p-3 backdrop-blur-[3px] safe-pb sm:p-4">
          <div className="modal-card text-center">
            <p className="label mb-2">Solo practice</p>
            <h2 className="font-[family-name:var(--font-space)] text-3xl tracking-tight text-white sm:text-4xl">
              Paused
            </h2>
            <p className="mt-3 font-[family-name:var(--font-inter)] text-sm text-white/60">
              Game freezes when you leave this tab or app. Score is safe.
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <button type="button" className="btn-primary w-full" onClick={() => setPausedState(false)}>
                Resume
              </button>
              {onExit && (
                <button type="button" className="btn-ghost w-full" onClick={onExit}>
                  Menu
                </button>
              )}
              <p className="mt-1 font-[family-name:var(--font-inter)] text-xs text-white/40">
                Esc / P to toggle · Space to resume
              </p>
            </div>
          </div>
        </div>
      )}
      {gameOver && (
        <GameOverCard
          score={hud.score}
          bestScore={bestScore}
          isNewBest={isNewBest}
          onRestart={restart}
          onLeave={onExit}
        />
      )}
      <div
        className="pointer-events-none absolute left-1/2 z-10 hidden -translate-x-1/2 text-center text-sm text-white/55 font-[family-name:var(--font-inter)] sm:block"
        style={{ bottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
      >
        Cursor · WASD · stick on phone · Esc pause
      </div>
    </div>
  );
}
