import {
  ARENA_RADIUS_INITIAL,
  FOOD_BASE_VALUE,
  FOOD_EDGE_BONUS,
  FOOD_EDGE_POWER,
  FOOD_MAX_VALUE,
  FOOD_TARGET_COUNT,
} from "./constants";
import { randRange } from "./rng";
import type { Food, GameState } from "./types";

export function foodValueAt(x: number, y: number, arenaRadius: number): number {
  const dist = Math.hypot(x, y);
  const t = Math.min(1, Math.max(0, dist / Math.max(arenaRadius, 1)));
  const value = FOOD_BASE_VALUE + FOOD_EDGE_BONUS * Math.pow(t, FOOD_EDGE_POWER);
  return Math.min(FOOD_MAX_VALUE, Math.round(value * 10) / 10);
}

export function spawnFood(state: GameState, count = 1): void {
  const margin = 24;
  for (let i = 0; i < count; i++) {
    let rng = state.rngState;
    // polar sample biased slightly inward of current safe radius
    const ang = randRange(rng, 0, Math.PI * 2);
    rng = ang.state;
    const maxR = Math.max(margin, state.arenaRadius - margin);
    const rad = randRange(rng, 0, maxR);
    rng = rad.state;
    // sqrt for uniform disk
    const r = Math.sqrt(rad.value / Math.max(maxR, 1)) * maxR;
    const x = Math.cos(ang.value) * r;
    const y = Math.sin(ang.value) * r;
    const food: Food = {
      id: state.nextFoodId++,
      x,
      y,
      value: foodValueAt(x, y, state.arenaRadius),
    };
    state.food.push(food);
    state.rngState = rng;
  }
}

export function ensureFoodCount(state: GameState): void {
  const missing = FOOD_TARGET_COUNT - state.food.length;
  if (missing > 0) spawnFood(state, missing);
}

export function revalueFood(state: GameState): void {
  for (const f of state.food) {
    f.value = foodValueAt(f.x, f.y, state.arenaRadius);
  }
}

/** Cull food outside safe zone after shrink */
export function cullFoodOutside(state: GameState): void {
  const r2 = state.arenaRadius * state.arenaRadius;
  state.food = state.food.filter((f) => f.x * f.x + f.y * f.y <= r2);
  ensureFoodCount(state);
  revalueFood(state);
}

export function initialFoodFill(state: GameState): void {
  state.food = [];
  // use initial radius for first fill even if already set
  const saved = state.arenaRadius;
  state.arenaRadius = Math.min(saved, ARENA_RADIUS_INITIAL);
  ensureFoodCount(state);
  state.arenaRadius = saved;
}
