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
import { Hud } from "@/games/snake/components/Hud";
import { GameOverCard } from "@/games/snake/components/GameOverCard";
import { MobileControls } from "@/games/snake/components/MobileControls";
import { SettingsButton, useTurnSensitivity } from "@/games/snake/components/SettingsButton";
import { attachSwipe, scaleTurn, turnFromKeysScaled } from "@/games/snake/lib/input";
import { sfxDeath, sfxEat, sfxShrink } from "@/games/snake/lib/sfx";

type Props = {
  playerName?: string;
  onExit?: () => void;
};

export function GameCanvas({ playerName = "You", onExit }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<GameState>(createLocalGame(playerName));
  const turnRef = useRef(0);
  const keysRef = useRef({ left: false, right: false });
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
  const { sensitivity, setSensitivity } = useTurnSensitivity();
  const sensitivityRef = useRef(sensitivity);
  sensitivityRef.current = sensitivity;

  const [hud, setHud] = useState({
    score: 0,
    displayScore: 0,
    timeToShrink: 20,
    arenaRadius: ARENA_RADIUS_INITIAL,
    status: "playing" as GameState["status"],
    alive: true,
  });
  const [gameOver, setGameOver] = useState(false);

  const recomputeTurn = useCallback(() => {
    turnRef.current = turnFromKeysScaled(
      keysRef.current.left,
      keysRef.current.right,
      sensitivityRef.current,
    );
  }, []);

  const restart = useCallback(() => {
    stateRef.current = createLocalGame(playerName);
    particlesRef.current = [];
    trailsRef.current = [];
    turnRef.current = 0;
    keysRef.current = { left: false, right: false };
    vignetteRef.current = 0;
    shakeRef.current = 0;
    displayScoreRef.current = 0;
    accumRef.current = 0;
    setGameOver(false);
    setHud({
      score: 0,
      displayScore: 0,
      timeToShrink: stateRef.current.timeToShrink,
      arenaRadius: stateRef.current.arenaRadius,
      status: "playing",
      alive: true,
    });
  }, [playerName]);

  // Re-apply turn when sensitivity changes while keys are held
  useEffect(() => {
    recomputeTurn();
  }, [sensitivity, recomputeTurn]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent, down: boolean) => {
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
      recomputeTurn();
    };
    const kd = (e: KeyboardEvent) => onKey(e, true);
    const ku = (e: KeyboardEvent) => onKey(e, false);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);

    const wrap = wrapRef.current;
    const detachSwipe = wrap
      ? attachSwipe(wrap, (dir) => {
          turnRef.current = scaleTurn(dir, sensitivityRef.current);
        })
      : () => {};

    return () => {
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
      detachSwipe();
    };
  }, [restart, recomputeTurn]);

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
          setGameOver(true);
        }
      }
    };

    const frame = (ts: number) => {
      if (!lastTsRef.current) lastTsRef.current = ts;
      let frameDt = (ts - lastTsRef.current) / 1000;
      lastTsRef.current = ts;
      frameDt = Math.min(frameDt, 0.05);

      const state = stateRef.current;

      // Fixed-step sim at TICK_DT while playing
      if (state.status === "playing") {
        accumRef.current += frameDt;
        while (accumRef.current >= TICK_DT) {
          const events = step(state, [{ playerId: "local", turn: turnRef.current }], TICK_DT);
          handleEvents(events, state);
          accumRef.current -= TICK_DT;
        }
      }

      // Score tween
      const targetScore = state.players[0]?.score ?? 0;
      displayScoreRef.current += (targetScore - displayScoreRef.current) * Math.min(1, frameDt * 8);
      if (Math.abs(targetScore - displayScoreRef.current) < 0.05) {
        displayScoreRef.current = targetScore;
      }

      vignetteRef.current = Math.max(0, vignetteRef.current - frameDt / 0.3);
      shakeRef.current = Math.max(0, shakeRef.current - frameDt * 2.5);

      particlesRef.current = updateParticles(particlesRef.current, frameDt);
      trailsRef.current = updateTrails(trailsRef.current, frameDt);

      // Trail spawn
      const me = state.players[0];
      if (me?.alive) {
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
          status: state.status,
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
      <div ref={wrapRef} className="absolute inset-0 touch-none">
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>
      <Hud
        score={hud.displayScore}
        timeToShrink={hud.timeToShrink}
        arenaRadius={hud.arenaRadius}
        alive={hud.alive}
        status={hud.status}
      />
      <SettingsButton sensitivity={sensitivity} onSensitivityChange={setSensitivity} />
      {onExit && (
        <button
          type="button"
          className="pointer-events-auto absolute left-2 top-[4.75rem] z-20 rounded-xl bg-white/12 px-2.5 py-1.5 font-[family-name:var(--font-inter)] text-[11px] text-white/80 shadow-[0_8px_24px_rgba(0,0,0,0.25)] backdrop-blur-md hover:bg-white/18 sm:left-5 sm:top-24 sm:rounded-2xl sm:px-3 sm:py-2 sm:text-xs"
          onClick={onExit}
        >
          Menu
        </button>
      )}
      <MobileControls
        onLeft={(d) => {
          keysRef.current.left = d;
          recomputeTurn();
        }}
        onRight={(d) => {
          keysRef.current.right = d;
          recomputeTurn();
        }}
      />
      {gameOver && (
        <GameOverCard
          score={hud.score}
          onRestart={restart}
          onLeave={onExit}
        />
      )}
      <div
        className="pointer-events-none absolute left-1/2 z-10 hidden -translate-x-1/2 text-center text-sm text-white/55 font-[family-name:var(--font-inter)] sm:block"
        style={{ bottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
      >
        ← → / A D / swipe · ⚙ sensitivity
      </div>
    </div>
  );
}
