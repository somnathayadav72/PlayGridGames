"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  LEVELS,
  beginAttempt,
  createReadyState,
  nextLevel,
  selectLevel,
  setHolding,
  step,
  toSnapshot,
  type WaveSnapshot,
  type WaveState,
} from "@game-arena/wave-shared";
import { LevelSelect } from "@/games/wave/components/LevelSelect";
import { drawWave } from "@/games/wave/lib/render";
import { loadWaveBest, saveWaveProgress } from "@/games/wave/lib/scores";

type Props = {
  onExit: () => void;
  startLevel?: number;
};

function pct(n: number) {
  return `${Math.round(n * 100)}%`;
}

function fmtTime(s: number) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  const cs = Math.floor((s % 1) * 100);
  if (m > 0) return `${m}:${sec.toString().padStart(2, "0")}.${cs.toString().padStart(2, "0")}`;
  return `${sec}.${cs.toString().padStart(2, "0")}s`;
}

export function SoloWave({ onExit, startLevel = 0 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<WaveState>(createReadyState(startLevel));
  const snapRef = useRef<WaveSnapshot>(toSnapshot(stateRef.current));
  const trailRef = useRef<{ x: number; y: number }[]>([]);
  /** Bumps on every respawn so trail can never reconnect to a prior crash. */
  const trailGenRef = useRef(0);
  const holdRef = useRef(false);
  const pausedRef = useRef(false);
  const accumRef = useRef(0);
  const lastTsRef = useRef(0);
  const rafRef = useRef(0);
  const lastStatusRef = useRef(stateRef.current.status);
  const savedProgRef = useRef(0);

  const resetTrail = useCallback(() => {
    trailRef.current = [];
    trailGenRef.current += 1;
  }, []);

  const [snap, setSnap] = useState<WaveSnapshot>(() => toSnapshot(stateRef.current));
  const [paused, setPaused] = useState(false);
  const [bestMap, setBestMap] = useState(() => loadWaveBest());

  const publish = useCallback(() => {
    const sc = toSnapshot(stateRef.current);
    snapRef.current = sc;
    setSnap(sc);
  }, []);

  const clearHold = useCallback(() => {
    holdRef.current = false;
    setHolding(stateRef.current, false);
  }, []);

  const startRun = useCallback(() => {
    beginAttempt(stateRef.current);
    resetTrail();
    accumRef.current = 0;
    lastTsRef.current = 0;
    pausedRef.current = false;
    setPaused(false);
    clearHold();
    savedProgRef.current = 0;
    lastStatusRef.current = "playing";
    publish();
  }, [clearHold, publish, resetTrail]);

  const setPausedState = useCallback(
    (next: boolean) => {
      if (stateRef.current.status === "won") return;
      if (stateRef.current.status === "ready") return;
      pausedRef.current = next;
      setPaused(next);
      if (next) clearHold();
      lastTsRef.current = 0;
      accumRef.current = 0;
    },
    [clearHold],
  );

  const goLevel = useCallback(
    (idx: number) => {
      selectLevel(stateRef.current, idx);
      resetTrail();
      clearHold();
      pausedRef.current = false;
      setPaused(false);
      lastStatusRef.current = "ready";
      publish();
    },
    [clearHold, publish, resetTrail],
  );

  const advance = useCallback(() => {
    nextLevel(stateRef.current);
    resetTrail();
    clearHold();
    pausedRef.current = false;
    setPaused(false);
    lastStatusRef.current = "ready";
    publish();
  }, [clearHold, publish, resetTrail]);

  // Persist progress on death / win / best
  useEffect(() => {
    const levelId = LEVELS[snap.levelIndex]?.id ?? String(snap.levelIndex);
    if (snap.status === "playing" && snap.progress > savedProgRef.current + 0.02) {
      savedProgRef.current = snap.progress;
      saveWaveProgress(levelId, snap.progress, false, false);
      setBestMap(loadWaveBest());
    }
    if (snap.status === "dead" && lastStatusRef.current !== "dead") {
      saveWaveProgress(levelId, snap.progress, true, false);
      setBestMap(loadWaveBest());
    }
    if (snap.status === "won" && lastStatusRef.current !== "won") {
      saveWaveProgress(levelId, 1, false, true);
      setBestMap(loadWaveBest());
    }
    lastStatusRef.current = snap.status;
  }, [snap.status, snap.progress, snap.levelIndex]);

  // Input: keyboard
  useEffect(() => {
    const setHold = (down: boolean) => {
      if (pausedRef.current) return;
      const st = stateRef.current;
      if (st.status === "ready" && down) {
        startRun();
        holdRef.current = true;
        setHolding(stateRef.current, true);
        return;
      }
      if (st.status === "won" && down) return;
      if (st.status !== "playing") return;
      holdRef.current = down;
      setHolding(st, down);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat && (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW")) {
        e.preventDefault();
        return;
      }
      if (e.code === "Escape" || e.code === "KeyP") {
        if (stateRef.current.status === "playing" || pausedRef.current) {
          e.preventDefault();
          setPausedState(!pausedRef.current);
        }
        return;
      }
      if (pausedRef.current) {
        if (e.code === "Space" || e.code === "Enter") {
          e.preventDefault();
          setPausedState(false);
        }
        return;
      }
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        setHold(true);
      }
      if (e.code === "KeyR" && stateRef.current.status !== "ready") {
        e.preventDefault();
        startRun();
      }
      if (e.code === "Enter" && stateRef.current.status === "won") {
        e.preventDefault();
        advance();
        startRun();
      }
      if (e.code === "Enter" && stateRef.current.status === "ready") {
        e.preventDefault();
        startRun();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        setHold(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [advance, setPausedState, startRun]);

  // Pointer / touch hold on play surface
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const pointers = new Set<number>();

    const applyHold = () => {
      if (pausedRef.current) return;
      const down = pointers.size > 0;
      const st = stateRef.current;
      if (st.status === "ready" && down) {
        startRun();
        holdRef.current = true;
        setHolding(stateRef.current, true);
        return;
      }
      if (st.status !== "playing") return;
      holdRef.current = down;
      setHolding(st, down);
    };

    const onDown = (e: PointerEvent) => {
      // Ignore UI buttons (they stop propagation)
      if ((e.target as HTMLElement).closest("[data-ui]")) return;
      e.preventDefault();
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      pointers.add(e.pointerId);
      applyHold();
    };
    const onUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      applyHold();
    };
    const onCancel = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      applyHold();
    };

    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onCancel);
    el.addEventListener("lostpointercapture", onUp);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onCancel);
      el.removeEventListener("lostpointercapture", onUp);
    };
  }, [startRun]);

  // Blur / tab hide → pause
  useEffect(() => {
    const onVis = () => {
      if (document.hidden && stateRef.current.status === "playing") {
        setPausedState(true);
      }
    };
    const onBlur = () => {
      if (stateRef.current.status === "playing") {
        clearHold();
      }
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("blur", onBlur);
    };
  }, [clearHold, setPausedState]);

  // Prevent scroll / long-press
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const prevent = (e: Event) => e.preventDefault();
    el.addEventListener("touchmove", prevent, { passive: false });
    el.addEventListener("gesturestart", prevent as EventListener);
    return () => {
      el.removeEventListener("touchmove", prevent);
      el.removeEventListener("gesturestart", prevent as EventListener);
    };
  }, []);

  // Sim + render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    let uiAccum = 0;
    let prevStatus = stateRef.current.status;
    let prevAttempts = stateRef.current.attempts;
    let prevX = stateRef.current.x;
    let prevGen = trailGenRef.current;

    const wipeTrail = () => {
      trailRef.current = [];
      trailGenRef.current += 1;
      prevGen = trailGenRef.current;
    };

    const frame = (ts: number) => {
      if (!lastTsRef.current) lastTsRef.current = ts;
      let dt = (ts - lastTsRef.current) / 1000;
      lastTsRef.current = ts;
      dt = Math.min(dt, 0.05);

      const state = stateRef.current;
      if (!pausedRef.current && (state.status === "playing" || state.status === "dead")) {
        if (state.status === "playing") {
          setHolding(state, holdRef.current);
        }
        accumRef.current += dt;
        while (accumRef.current >= 1 / 120) {
          step(state, 1 / 120);
          accumRef.current -= 1 / 120;
        }

        // Any death or respawn → trail length 0 (auto-retry calls beginAttempt in sim)
        const died = state.status === "dead" && prevStatus !== "dead";
        const respawned =
          state.attempts !== prevAttempts ||
          (prevStatus === "dead" && state.status === "playing") ||
          (state.status === "playing" && state.x + 1.5 < prevX) ||
          trailGenRef.current !== prevGen;

        if (died || respawned) {
          wipeTrail();
        }

        if (state.status === "playing") {
          // No trail during spawn grace — arrow alone, then rope grows from here
          if (state.graceLeft > 0) {
            trailRef.current = [];
          } else {
            const trail = trailRef.current;
            const last = trail[trail.length - 1];
            const dx = last ? state.x - last.x : 0;
            const dy = last ? state.y - last.y : 0;
            const dist2 = dx * dx + dy * dy;
            // Teleport / gap guard
            if (last && dist2 > 1.0) {
              trail.length = 0;
            }
            if (trail.length === 0 || dist2 >= 0.045) {
              trail.push({ x: state.x, y: state.y });
              const maxLen = 36 + Math.floor(state.progress * 18);
              while (trail.length > maxLen) trail.shift();
            }
          }
        } else if (state.status === "dead") {
          // Keep trail empty while dead so crash never freezes a rope across the map
          trailRef.current = [];
        }

        prevStatus = state.status;
        prevAttempts = state.attempts;
        prevX = state.x;
        prevGen = trailGenRef.current;
      }

      // Always render from live sim — throttled snap lagged x/y and stretched the tail
      // from the old crash site to the new spawn.
      const live = toSnapshot(state);
      snapRef.current = live;

      uiAccum += dt;
      if (uiAccum >= 1 / 20) {
        uiAccum = 0;
        setSnap(live);
      }

      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      drawWave(ctx, live, w, h, trailRef.current);

      rafRef.current = requestAnimationFrame(frame);
    };
    rafRef.current = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafRef.current);
      ro.disconnect();
    };
  }, []);

  const levelId = LEVELS[snap.levelIndex]?.id ?? "";
  const storedBest = bestMap.byLevel[levelId] ?? 0;
  const best = Math.max(storedBest, snap.bestProgress);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#1A0F1F] select-none">
      <div
        ref={wrapRef}
        className="absolute inset-0 touch-none"
        style={{ touchAction: "none", WebkitUserSelect: "none", userSelect: "none" }}
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>

      {/* HUD */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-2 safe-pt sm:gap-3 sm:p-4"
        data-ui
      >
        <div className="pointer-events-auto flex flex-col gap-2">
          <button
            type="button"
            data-ui
            className="hud-card px-3 py-2 text-left text-sm text-white/80"
            onClick={onExit}
          >
            ← Menu
          </button>
        </div>

        <div className="hud-card min-w-0 flex-1 px-3 py-2 sm:max-w-xs sm:flex-none">
          <div className="flex items-center justify-between gap-2">
            <span className="label !normal-case tracking-wide text-white/55">
              {snap.levelIndex + 1}/{snap.levelCount} · {snap.levelName}
            </span>
            <span className="score-num text-sm text-[#FFE9A8]">{pct(snap.progress)}</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#5FD9C6] to-[#FFE9A8] transition-[width] duration-100"
              style={{ width: `${Math.min(100, snap.progress * 100)}%` }}
            />
          </div>
          <div className="mt-1 flex justify-between font-[family-name:var(--font-inter)] text-[11px] text-white/45">
            <span>Best {pct(best)}</span>
            <span>
              {snap.status === "playing" || snap.status === "won"
                ? `${snap.speed.toFixed(1)} u/s`
                : snap.attempts > 0
                  ? `Try ${snap.attempts}`
                  : "—"}
              {" · "}☠ {snap.deaths}
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <button
            type="button"
            data-ui
            className="hud-card px-3 py-2 text-sm text-white/80"
            onClick={() => {
              if (snap.status === "playing" || paused) setPausedState(!paused);
            }}
            disabled={snap.status === "ready" || snap.status === "won"}
          >
            {paused ? "Resume" : "Pause"}
          </button>
          <button
            type="button"
            data-ui
            className="hud-card px-3 py-2 text-sm text-white/70"
            onClick={() => startRun()}
          >
            Restart
          </button>
        </div>
      </div>

      {/* Crash banner */}
      {snap.status === "dead" && !paused && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          <p className="font-[family-name:var(--font-space)] text-3xl tracking-tight text-[#E85D75] drop-shadow-lg sm:text-4xl">
            Crash
          </p>
        </div>
      )}

      {/* Hold hint — only while flying (not on ready modal) */}
      {snap.status === "playing" && !paused && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center px-4 safe-pb"
          style={{ paddingBottom: "max(0.85rem, env(safe-area-inset-bottom))" }}
        >
          <div className="hud-card flex items-center gap-3 px-4 py-2 font-[family-name:var(--font-inter)] text-xs sm:text-sm">
            <span className={snap.holding ? "text-[#5FD9C6]" : "text-white/35"}>Hold ↑</span>
            <span className="text-white/20">·</span>
            <span className={!snap.holding ? "text-[#F2A65A]" : "text-white/35"}>Release ↓</span>
            {snap.time > 0 && (
              <>
                <span className="text-white/20">·</span>
                <span className="tabular-nums text-white/45">{fmtTime(snap.time)}</span>
              </>
            )}
          </div>
        </div>
      )}

      {/* Ready overlay */}
      {snap.status === "ready" && !paused && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-[#1A0F1F]/40 p-3 backdrop-blur-[2px] safe-pb sm:p-4">
          <div className="modal-card pointer-events-auto w-full max-w-[400px]" data-ui>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 text-left">
                <p className="label">Wave mode</p>
                <h2 className="mt-1.5 font-[family-name:var(--font-space)] text-2xl tracking-tight text-white sm:text-3xl">
                  {snap.levelName}
                </h2>
                <p className="mt-1 font-[family-name:var(--font-inter)] text-sm text-white/55">
                  Level {snap.levelIndex + 1} of {snap.levelCount}
                </p>
              </div>
              <div className="shrink-0 rounded-2xl bg-white/[0.06] px-3 py-2 text-right">
                <p className="label !normal-case tracking-normal">Best</p>
                <p className="mt-0.5 font-[family-name:var(--font-space)] text-lg tabular-nums text-[#FFE9A8]">
                  {pct(best)}
                </p>
              </div>
            </div>

            <p className="mt-4 text-left font-[family-name:var(--font-inter)] text-sm leading-relaxed text-white/65">
              Hold to rise · release to fall · always 45°.
            </p>

            <button type="button" className="btn-primary mt-5 w-full" onClick={startRun} data-ui>
              Start level
            </button>

            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="label">Select level</p>
                <p className="font-[family-name:var(--font-inter)] text-[11px] text-white/40">
                  {bestMap.cleared.length}/{snap.levelCount} cleared
                </p>
              </div>
              <LevelSelect
                compact
                activeIndex={snap.levelIndex}
                clearedIds={bestMap.cleared}
                onSelect={goLevel}
              />
            </div>

            <button
              type="button"
              className="btn-ghost mt-4 w-full text-white/55"
              data-ui
              onClick={onExit}
            >
              Back to menu
            </button>
          </div>
        </div>
      )}

      {/* Pause */}
      {paused && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#1A0F1F]/55 p-3 backdrop-blur-[3px] safe-pb sm:p-4">
          <div className="modal-card w-full max-w-[400px]" data-ui>
            <p className="label">Paused</p>
            <h2 className="mt-1.5 text-left font-[family-name:var(--font-space)] text-2xl tracking-tight text-white">
              {snap.levelName}
            </h2>
            <div className="mt-3 flex gap-3 text-left font-[family-name:var(--font-inter)] text-sm text-white/60">
              <span>
                Progress <span className="tabular-nums text-white/85">{pct(snap.progress)}</span>
              </span>
              <span className="text-white/25">·</span>
              <span>
                Best <span className="tabular-nums text-[#FFE9A8]">{pct(best)}</span>
              </span>
            </div>
            <div className="mt-5 flex flex-col gap-2">
              <button type="button" className="btn-primary w-full" data-ui onClick={() => setPausedState(false)}>
                Resume
              </button>
              <button type="button" className="btn-ghost w-full" data-ui onClick={() => startRun()}>
                Restart attempt
              </button>
              <button type="button" className="btn-ghost w-full text-white/55" data-ui onClick={onExit}>
                Back to menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Win */}
      {snap.status === "won" && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#1A0F1F]/50 p-3 backdrop-blur-[3px] safe-pb sm:p-4">
          <div className="modal-card w-full max-w-[400px]" data-ui>
            <p className="label text-[#5FD9C6]">Cleared</p>
            <h2 className="mt-1.5 text-left font-[family-name:var(--font-space)] text-2xl tracking-tight text-white sm:text-3xl">
              {snap.levelName}
            </h2>
            <ul className="mt-4 grid grid-cols-3 gap-2 text-center">
              <li className="rounded-xl bg-white/[0.06] px-2 py-2.5">
                <p className="label !normal-case tracking-normal">Time</p>
                <p className="mt-1 font-[family-name:var(--font-space)] text-sm tabular-nums text-white">
                  {fmtTime(snap.time)}
                </p>
              </li>
              <li className="rounded-xl bg-white/[0.06] px-2 py-2.5">
                <p className="label !normal-case tracking-normal">Tries</p>
                <p className="mt-1 font-[family-name:var(--font-space)] text-sm tabular-nums text-white">
                  {snap.attempts}
                </p>
              </li>
              <li className="rounded-xl bg-white/[0.06] px-2 py-2.5">
                <p className="label !normal-case tracking-normal">Deaths</p>
                <p className="mt-1 font-[family-name:var(--font-space)] text-sm tabular-nums text-white">
                  {snap.deaths}
                </p>
              </li>
            </ul>
            <div className="mt-5 flex flex-col gap-2">
              {snap.levelIndex < snap.levelCount - 1 ? (
                <button
                  type="button"
                  className="btn-primary w-full"
                  data-ui
                  onClick={() => {
                    advance();
                    startRun();
                  }}
                >
                  Next level
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-primary w-full"
                  data-ui
                  onClick={() => {
                    goLevel(0);
                    startRun();
                  }}
                >
                  Play from start
                </button>
              )}
              <button type="button" className="btn-ghost w-full" data-ui onClick={() => startRun()}>
                Replay level
              </button>
              <button type="button" className="btn-ghost w-full text-white/55" data-ui onClick={onExit}>
                Back to menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
