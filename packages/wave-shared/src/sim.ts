import {
  DEATH_HOLD_SEC,
  SPAWN_GRACE_SEC,
  TICK_DT,
  WORLD_H,
  speedAtProgress,
} from "./constants";
import { collides } from "./collision";
import { getLevel, levelCount, LEVELS } from "./levels";
import type { WaveSnapshot, WaveState } from "./types";

const START_X = 2.5;
const START_Y = WORLD_H * 0.5;

export function createReadyState(levelIndex = 0): WaveState {
  return {
    status: "ready",
    levelIndex: ((levelIndex % LEVELS.length) + LEVELS.length) % LEVELS.length,
    x: START_X,
    y: START_Y,
    holding: false,
    progress: 0,
    attempts: 0,
    deaths: 0,
    time: 0,
    graceLeft: 0,
    deathTimer: 0,
    bestProgress: 0,
    levelsCleared: 0,
  };
}

export function beginAttempt(state: WaveState): void {
  const level = getLevel(state.levelIndex);
  state.status = "playing";
  state.x = START_X;
  state.y = START_Y;
  state.holding = false;
  state.progress = 0;
  state.time = 0;
  state.graceLeft = SPAWN_GRACE_SEC;
  state.deathTimer = 0;
  state.attempts += 1;
  // Nudge spawn if somehow inside geometry (shouldn't be).
  if (collides(state.x, state.y, level.solids, level.spikes)) {
    state.y = WORLD_H * 0.55;
  }
}

export function setHolding(state: WaveState, holding: boolean): void {
  if (state.status !== "playing") return;
  state.holding = holding;
}

export function selectLevel(state: WaveState, levelIndex: number): void {
  state.levelIndex = ((levelIndex % LEVELS.length) + LEVELS.length) % LEVELS.length;
  state.bestProgress = 0;
  state.status = "ready";
  state.x = START_X;
  state.y = START_Y;
  state.holding = false;
  state.progress = 0;
  state.time = 0;
  state.graceLeft = 0;
  state.deathTimer = 0;
}

export function nextLevel(state: WaveState): void {
  selectLevel(state, state.levelIndex + 1);
}

/**
 * Fixed-step simulation. Call with accumulated dt; returns true if snapshot-worthy.
 */
export function step(state: WaveState, dt: number): void {
  if (state.status === "ready" || state.status === "won") return;

  if (state.status === "dead") {
    state.deathTimer -= dt;
    if (state.deathTimer <= 0) {
      // Auto-retry same level
      beginAttempt(state);
    }
    return;
  }

  // playing
  let remaining = Math.min(dt, 0.05);
  const level = getLevel(state.levelIndex);

  while (remaining > 0) {
    const stepDt = Math.min(TICK_DT, remaining);
    remaining -= stepDt;

    state.time += stepDt;
    if (state.graceLeft > 0) state.graceLeft -= stepDt;

    // Progress-based speed: slow launch → builds as you fly forward
    const prog = Math.min(1, Math.max(0, state.x / level.length));
    const speed = speedAtProgress(prog);
    const vx = speed;
    const vy = state.holding ? speed : -speed;

    const nx = state.x + vx * stepDt;
    const ny = state.y + vy * stepDt;

    state.x = nx;
    state.y = ny;

    // World bounds (soft kill if leave vertical range)
    if (state.y < -0.5 || state.y > WORLD_H + 0.5) {
      kill(state);
      return;
    }

    state.progress = Math.min(1, Math.max(0, state.x / level.length));
    if (state.progress > state.bestProgress) {
      state.bestProgress = state.progress;
    }

    if (state.x >= level.length) {
      state.status = "won";
      state.progress = 1;
      state.bestProgress = 1;
      state.levelsCleared += 1;
      state.holding = false;
      return;
    }

    if (state.graceLeft <= 0 && collides(state.x, state.y, level.solids, level.spikes)) {
      kill(state);
      return;
    }
  }
}

function kill(state: WaveState): void {
  state.status = "dead";
  state.deaths += 1;
  state.deathTimer = DEATH_HOLD_SEC;
  state.holding = false;
}

export function toSnapshot(state: WaveState): WaveSnapshot {
  const level = getLevel(state.levelIndex);
  const progress =
    state.status === "won" ? 1 : Math.min(1, Math.max(0, state.x / level.length));
  return {
    status: state.status,
    levelIndex: state.levelIndex,
    levelName: level.name,
    levelCount: levelCount(),
    x: state.x,
    y: state.y,
    holding: state.holding,
    progress: state.progress,
    speed: speedAtProgress(progress),
    attempts: state.attempts,
    deaths: state.deaths,
    time: state.time,
    bestProgress: state.bestProgress,
    levelsCleared: state.levelsCleared,
    length: level.length,
    solids: level.solids,
    spikes: level.spikes,
    zones: level.zones ?? [],
  };
}


