import {
  ARENA_RADIUS_INITIAL,
  ARENA_RADIUS_MIN,
  DEATH_PELLET_EVERY_N,
  DEATH_PELLET_VALUE,
  GROW_SEGMENTS_PER_FOOD,
  INITIAL_LENGTH,
  SEGMENT_SPACING,
  SHRINK_FACTOR,
  SHRINK_INTERVAL_SEC,
  SNAKE_SPEED,
  TURN_INPUT_MAX,
  TURN_RATE,
  TURN_SMOOTHING,
} from "./constants";
import { headToHead, hitsBody, hitsSelf, isOutsideArena, findFoodHit } from "./collision";
import { cullFoodOutside, ensureFoodCount, initialFoodFill, revalueFood } from "./food";
import type { GameEvent, GameState, Player, PlayerInput, ScreenDir, Vec2 } from "./types";

function buildInitialSegments(x: number, y: number, angle: number, length: number): Vec2[] {
  const segs: Vec2[] = [];
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  for (let i = 0; i < length; i++) {
    segs.push({
      x: x - dx * SEGMENT_SPACING * i,
      y: y - dy * SEGMENT_SPACING * i,
    });
  }
  return segs;
}

export function createPlayer(
  id: string,
  name: string,
  colorIndex: number,
  spawnAngle: number,
  arenaRadius: number,
): Player {
  const dist = arenaRadius * 0.35;
  const x = Math.cos(spawnAngle) * dist;
  const y = Math.sin(spawnAngle) * dist;
  // face toward center-ish tangentially for interesting start
  const angle = spawnAngle + Math.PI / 2;
  return {
    id,
    name,
    colorIndex,
    x,
    y,
    angle,
    turnVelocity: 0,
    aimAngle: null,
    steerGain: 1,
    segments: buildInitialSegments(x, y, angle, INITIAL_LENGTH),
    pendingGrow: 0,
    alive: true,
    score: 0,
    connected: true,
  };
}

export function createGameState(seed = 1, status: GameState["status"] = "playing"): GameState {
  const state: GameState = {
    tick: 0,
    status,
    arenaRadius: ARENA_RADIUS_INITIAL,
    timeToShrink: SHRINK_INTERVAL_SEC,
    food: [],
    players: [],
    nextFoodId: 1,
    events: [],
    rngState: seed >>> 0 || 1,
  };
  if (status === "playing" || status === "countdown") {
    initialFoodFill(state);
  }
  return state;
}

/** Single-player local bootstrap */
export function createLocalGame(playerName = "You", seed = Date.now()): GameState {
  const state = createGameState(seed);
  state.players.push(createPlayer("local", playerName, 0, -Math.PI / 2, state.arenaRadius));
  return state;
}

function clampGain(g: number): number {
  if (!Number.isFinite(g)) return 1;
  return Math.max(0.5, Math.min(TURN_INPUT_MAX, g));
}

/** Shortest signed angle from `from` to `to` in (-π, π]. */
function angleDelta(from: number, to: number): number {
  let d = to - from;
  d = ((d + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  return d;
}

/**
 * Screen cardinal → world heading.
 * World/canvas: +x right, +y down.
 */
export function screenDirToAngle(dir: ScreenDir): number {
  switch (dir) {
    case "right":
      return 0;
    case "down":
      return Math.PI / 2;
    case "left":
      return Math.PI;
    case "up":
      return -Math.PI / 2;
  }
}

export function applyInputs(state: GameState, inputs: PlayerInput[]): void {
  const byId = new Map(inputs.map((i) => [i.playerId, i]));
  for (const p of state.players) {
    if (!p.alive) continue;
    const inp = byId.get(p.id);
    if (!inp) continue;
    if (inp.aim === null) {
      p.aimAngle = null;
    } else if (typeof inp.aim === "number" && Number.isFinite(inp.aim)) {
      p.aimAngle = inp.aim;
    }
    if (inp.gain !== undefined) p.steerGain = clampGain(inp.gain);
  }
}

function movePlayer(p: Player, dt: number): void {
  // Turn toward aim heading (free angle from client), or decay turn when released
  let target = 0;
  if (p.aimAngle != null && Number.isFinite(p.aimAngle)) {
    const err = angleDelta(p.angle, p.aimAngle);
    const gain = clampGain(p.steerGain);
    const abs = Math.abs(err);
    if (abs > 0.04) {
      // Full aggressiveness until close, then ease in
      const mag = abs < 0.35 ? Math.min(gain, abs * 3.2) : gain;
      target = Math.sign(err) * Math.min(TURN_INPUT_MAX, mag);
    } else {
      // Snap onto aim when nearly aligned
      p.angle = p.aimAngle;
      target = 0;
      p.turnVelocity *= 0.5;
    }
  }

  p.turnVelocity += (target - p.turnVelocity) * Math.min(1, TURN_SMOOTHING * dt);
  p.angle += p.turnVelocity * TURN_RATE * dt;

  p.x += Math.cos(p.angle) * SNAKE_SPEED * dt;
  p.y += Math.sin(p.angle) * SNAKE_SPEED * dt;

  // segments[0] is the live head; trail samples start at segments[1].
  // Measure distance against the neck (not the live head) so body advances
  // even when per-tick movement is < SEGMENT_SPACING.
  if (p.segments.length === 0) {
    p.segments = [{ x: p.x, y: p.y }];
    return;
  }
  p.segments[0] = { x: p.x, y: p.y };

  if (p.segments.length === 1) {
    p.segments.push({ x: p.x, y: p.y });
    return;
  }

  // Insert trail samples while head has pulled far enough from the neck
  let safety = 0;
  while (safety++ < 32) {
    const neck = p.segments[1];
    const dx = p.x - neck.x;
    const dy = p.y - neck.y;
    const dist = Math.hypot(dx, dy);
    if (dist < SEGMENT_SPACING) break;

    const inv = SEGMENT_SPACING / dist;
    p.segments.splice(1, 0, {
      x: neck.x + dx * inv,
      y: neck.y + dy * inv,
    });

    if (p.pendingGrow > 0) {
      p.pendingGrow--;
    } else if (p.segments.length > 2) {
      p.segments.pop();
    }
  }

  p.segments[0] = { x: p.x, y: p.y };
}

export function forceKill(state: GameState, playerId: string): GameEvent[] {
  const player = state.players.find((p) => p.id === playerId);
  if (!player || !player.alive) return [];
  // Append only — do not wipe events (callers may batch multiple kills)
  const from = state.events.length;
  killPlayer(state, player);
  checkWin(state);
  return state.events.slice(from);
}

function killPlayer(state: GameState, player: Player): void {
  if (!player.alive) return;
  player.alive = false;
  const segs = player.segments.map((s) => ({ ...s }));
  state.events.push({
    type: "death",
    playerId: player.id,
    x: player.x,
    y: player.y,
    segments: segs,
  });

  // Shockwave: convert body samples into food pellets
  for (let i = 0; i < segs.length; i += DEATH_PELLET_EVERY_N) {
    const s = segs[i];
    if (isOutsideArena(s.x, s.y, state.arenaRadius)) continue;
    state.food.push({
      id: state.nextFoodId++,
      x: s.x,
      y: s.y,
      value: DEATH_PELLET_VALUE,
    });
  }
}

function checkWin(state: GameState): void {
  if (state.status === "gameover") return;

  const alive = state.players.filter((p) => p.alive);
  const rankings = () =>
    state.players
      .map((p) => ({ id: p.id, name: p.name, score: p.score }))
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));

  if (state.players.length === 1) {
    // solo: end when the only snake dies
    if (alive.length === 0) {
      state.status = "gameover";
      state.events.push({ type: "gameover", winnerId: null, rankings: rankings() });
    }
    return;
  }

  if (alive.length <= 1) {
    state.status = "gameover";
    const winner = alive[0] ?? null;
    // if all died same tick, highest score wins
    const winnerId = winner?.id ?? rankings()[0]?.id ?? null;
    state.events.push({ type: "gameover", winnerId, rankings: rankings() });
  }
}

function maybeShrink(state: GameState, dt: number): void {
  if (state.status !== "playing") return;
  state.timeToShrink -= dt;
  if (state.timeToShrink > 0) return;
  state.timeToShrink += SHRINK_INTERVAL_SEC;
  const next = Math.max(ARENA_RADIUS_MIN, state.arenaRadius * SHRINK_FACTOR);
  if (next < state.arenaRadius) {
    state.arenaRadius = next;
    state.events.push({ type: "shrink", arenaRadius: state.arenaRadius });
    cullFoodOutside(state);
  }
}

/**
 * Advance simulation by dt seconds.
 * Clears state.events at start and fills with events this step.
 */
export function step(state: GameState, inputs: PlayerInput[], dt: number): GameEvent[] {
  state.events = [];
  if (state.status !== "playing") return state.events;

  applyInputs(state, inputs);

  // 1. Move
  for (const p of state.players) {
    if (p.alive) movePlayer(p, dt);
  }

  // 2. Void
  for (const p of state.players) {
    if (p.alive && isOutsideArena(p.x, p.y, state.arenaRadius)) {
      killPlayer(state, p);
    }
  }

  // 3–4. Body + head-to-head (collect deaths then apply)
  const toKill = new Set<string>();
  const alive = state.players.filter((p) => p.alive);

  for (const p of alive) {
    if (hitsSelf(p)) toKill.add(p.id);
  }

  for (let i = 0; i < alive.length; i++) {
    for (let j = i + 1; j < alive.length; j++) {
      const a = alive[i];
      const b = alive[j];
      if (headToHead(a, b)) {
        toKill.add(a.id);
        toKill.add(b.id);
        continue;
      }
      if (hitsBody(a.x, a.y, b.segments, 0)) toKill.add(a.id);
      if (hitsBody(b.x, b.y, a.segments, 0)) toKill.add(b.id);
    }
  }

  for (const p of state.players) {
    if (toKill.has(p.id) && p.alive) killPlayer(state, p);
  }

  // 5. Food
  for (const p of state.players) {
    if (!p.alive) continue;
    let idx = findFoodHit(p, state.food);
    // allow multi-eat rare cases
    while (idx >= 0) {
      const f = state.food[idx];
      state.food.splice(idx, 1);
      p.score += f.value;
      p.pendingGrow += GROW_SEGMENTS_PER_FOOD + Math.floor(f.value);
      state.events.push({
        type: "eat",
        playerId: p.id,
        foodId: f.id,
        x: f.x,
        y: f.y,
        value: f.value,
      });
      idx = findFoodHit(p, state.food);
    }
  }

  ensureFoodCount(state);
  // Edge risk values track the live arena radius
  revalueFood(state);

  maybeShrink(state, dt);
  checkWin(state);

  state.tick += 1;
  return state.events;
}

export function toSnapshot(state: GameState, serverTime = Date.now()): import("./types").GameSnapshot {
  return {
    tick: state.tick,
    serverTime,
    status: state.status,
    arenaRadius: state.arenaRadius,
    timeToShrink: state.timeToShrink,
    food: state.food.map((f) => ({ ...f })),
    players: state.players.map((p) => ({
      id: p.id,
      name: p.name,
      colorIndex: p.colorIndex,
      alive: p.alive,
      score: p.score,
      x: p.x,
      y: p.y,
      angle: p.angle,
      segments: p.segments.map((s) => ({ ...s })),
    })),
    events: [...state.events],
  };
}

/** Prepare match from lobby roster → countdown/playing */
export function beginMatchFromLobby(
  state: GameState,
  roster: { id: string; name: string; colorIndex: number }[],
  seed = Date.now(),
): void {
  state.rngState = seed >>> 0 || 1;
  state.tick = 0;
  state.status = "countdown";
  state.arenaRadius = ARENA_RADIUS_INITIAL;
  state.timeToShrink = SHRINK_INTERVAL_SEC;
  state.food = [];
  state.nextFoodId = 1;
  state.events = [];
  state.players = roster.map((p, i) => {
    const angle = (i / Math.max(roster.length, 1)) * Math.PI * 2;
    const np = createPlayer(p.id, p.name, p.colorIndex, angle, ARENA_RADIUS_INITIAL);
    np.connected = true;
    return np;
  });
  initialFoodFill(state);
}

