import {
  ARENA_H,
  ARENA_W,
  BULLET_LIFE,
  BULLET_R,
  BULLET_SPEED,
  COUNTDOWN_SEC,
  FIRE_COOLDOWN,
  RESPAWN_SEC,
  SCORE_TO_WIN,
  TANK_ACCEL,
  TANK_FRICTION,
  TANK_HP,
  TANK_KEY_TURN,
  TANK_R,
  TANK_SPEED,
  TANK_TURN,
  TICK_DT,
} from "./constants";
import { buildDefaultWalls, spawnPoints } from "./map";
import type {
  Bullet,
  TankBody,
  TankInput,
  TankSnapshot,
  TankState,
  Wall,
} from "./types";

let bulletSeq = 0;

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

/** Shortest signed angle from a → b in (-π, π]. */
export function angleDelta(from: number, to: number): number {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function circleRect(
  cx: number,
  cy: number,
  r: number,
  wx: number,
  wy: number,
  ww: number,
  wh: number,
): boolean {
  const nx = clamp(cx, wx, wx + ww);
  const ny = clamp(cy, wy, wy + wh);
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

function circles(ax: number, ay: number, ar: number, bx: number, by: number, br: number) {
  const dx = ax - bx;
  const dy = ay - by;
  const rr = ar + br;
  return dx * dx + dy * dy < rr * rr;
}

export function createLobbyState(): TankState {
  return {
    tick: 0,
    status: "lobby",
    countdown: 0,
    tanks: [],
    bullets: [],
    walls: [],
    winnerId: null,
    lastEvent: null,
  };
}

function makeTank(
  p: { id: string; name: string },
  i: number,
  spawn: { x: number; y: number },
): TankBody {
  const angle = i === 0 ? 0 : Math.PI;
  return {
    id: p.id,
    name: p.name.trim().slice(0, 16) || `Tank ${i + 1}`,
    x: spawn.x,
    y: spawn.y,
    angle,
    aimAngle: angle,
    speed: 0,
    hp: TANK_HP,
    maxHp: TANK_HP,
    score: 0,
    cooldown: 0,
    alive: true,
    respawnIn: 0,
    colorIndex: (i === 0 ? 0 : 1) as 0 | 1,
    connected: true,
  };
}

export function beginMatch(
  state: TankState,
  players: { id: string; name: string }[],
): void {
  const spawns = spawnPoints();
  state.tick = 0;
  state.status = "countdown";
  state.countdown = COUNTDOWN_SEC;
  state.walls = buildDefaultWalls();
  state.bullets = [];
  state.winnerId = null;
  state.lastEvent = "Get ready…";
  state.tanks = players.slice(0, 2).map((p, i) => makeTank(p, i, spawns[i as 0 | 1]!));
}

export function startPlaying(state: TankState): void {
  state.status = "playing";
  state.countdown = 0;
  state.lastEvent = "Fight!";
}

function tryMove(tank: TankBody, nx: number, ny: number, walls: Wall[]): void {
  const r = TANK_R;
  const x = clamp(nx, r + 4, ARENA_W - r - 4);
  const y = clamp(ny, r + 4, ARENA_H - r - 4);
  let fx = x;
  let fy = tank.y;
  for (const w of walls) {
    if (w.hp <= 0) continue;
    if (circleRect(fx, fy, r, w.x, w.y, w.w, w.h)) {
      fx = tank.x;
      // kill residual speed into wall a bit
      tank.speed *= 0.35;
    }
  }
  fy = y;
  for (const w of walls) {
    if (w.hp <= 0) continue;
    if (circleRect(fx, fy, r, w.x, w.y, w.w, w.h)) {
      fy = tank.y;
      tank.speed *= 0.35;
    }
  }
  tank.x = fx;
  tank.y = fy;
}

function fireBullet(state: TankState, tank: TankBody): void {
  if (tank.cooldown > 0 || !tank.alive) return;
  tank.cooldown = FIRE_COOLDOWN;
  const nose = TANK_R + 8;
  const id = `b${++bulletSeq}`;
  // Fire along turret aim (not body)
  const a = tank.aimAngle;
  state.bullets.push({
    id,
    x: tank.x + Math.cos(a) * nose,
    y: tank.y + Math.sin(a) * nose,
    vx: Math.cos(a) * BULLET_SPEED,
    vy: Math.sin(a) * BULLET_SPEED,
    ownerId: tank.id,
    life: BULLET_LIFE,
  });
}

function killTank(state: TankState, victim: TankBody, killerId: string | null): void {
  victim.alive = false;
  victim.respawnIn = RESPAWN_SEC;
  victim.hp = 0;
  victim.speed = 0;
  if (killerId && killerId !== victim.id) {
    const killer = state.tanks.find((t) => t.id === killerId);
    if (killer) {
      killer.score += 1;
      state.lastEvent = `${killer.name} destroyed ${victim.name}`;
      if (killer.score >= SCORE_TO_WIN) {
        state.status = "gameover";
        state.winnerId = killer.id;
        state.lastEvent = `${killer.name} wins!`;
      }
    }
  } else {
    state.lastEvent = `${victim.name} was wrecked`;
  }
}

function respawn(tank: TankBody, index: number): void {
  const spawns = spawnPoints();
  const s = spawns[index as 0 | 1] ?? spawns[0]!;
  tank.x = s.x;
  tank.y = s.y;
  tank.angle = index === 0 ? 0 : Math.PI;
  tank.aimAngle = tank.angle;
  tank.speed = 0;
  tank.hp = TANK_HP;
  tank.alive = true;
  tank.respawnIn = 0;
  tank.cooldown = 0.25;
}

function wrapAngle(a: number): number {
  let x = a;
  while (x > Math.PI) x -= Math.PI * 2;
  while (x < -Math.PI) x += Math.PI * 2;
  return x;
}

function smoothToward(current: number, target: number, maxStep: number): number {
  const err = angleDelta(current, target);
  if (Math.abs(err) <= maxStep) return wrapAngle(target);
  return wrapAngle(current + Math.sign(err) * maxStep);
}

/**
 * Tank controls (no cursor for players):
 * - turn: rotate body (arrows / stick X)
 * - throttle: drive along body (arrows / stick Y)
 * - turret follows body; optional aim only used by AI for leading shots
 * - fire: Space / mobile FIRE button
 */
export function applyInputs(state: TankState, inputs: TankInput[], dt: number): void {
  if (state.status !== "playing") return;
  const byId = new Map(inputs.map((i) => [i.playerId, i]));

  for (const tank of state.tanks) {
    if (!tank.alive) continue;
    const inp = byId.get(tank.id);
    const turn = clamp(inp?.turn ?? 0, -1, 1);
    const throttle = clamp(inp?.throttle ?? 0, -1, 1);

    // --- Body turn ---
    if (turn !== 0) {
      tank.angle = wrapAngle(tank.angle + turn * TANK_KEY_TURN * dt);
    }

    // --- Turret: AI may pass aim; otherwise lock to body ---
    if (inp?.aim != null && Number.isFinite(inp.aim)) {
      tank.aimAngle = smoothToward(tank.aimAngle, inp.aim, TANK_TURN * dt);
    } else {
      tank.aimAngle = smoothToward(tank.aimAngle, tank.angle, TANK_TURN * 1.4 * dt);
    }

    // --- Drive along body heading ---
    const targetSpeed = throttle * TANK_SPEED;
    if (Math.abs(throttle) > 0.05) {
      const rate = TANK_ACCEL * TANK_SPEED;
      if (tank.speed < targetSpeed) {
        tank.speed = Math.min(targetSpeed, tank.speed + rate * dt);
      } else if (tank.speed > targetSpeed) {
        tank.speed = Math.max(targetSpeed, tank.speed - rate * dt);
      }
    } else {
      const fr = TANK_FRICTION * TANK_SPEED * dt;
      if (Math.abs(tank.speed) <= fr) tank.speed = 0;
      else tank.speed -= Math.sign(tank.speed) * fr;
    }

    if (Math.abs(tank.speed) > 0.5) {
      const nx = tank.x + Math.cos(tank.angle) * tank.speed * dt;
      const ny = tank.y + Math.sin(tank.angle) * tank.speed * dt;
      tryMove(tank, nx, ny, state.walls);
    }

    if (inp?.fire) fireBullet(state, tank);
  }
}

export function step(state: TankState, inputs: TankInput[], dt: number = TICK_DT): void {
  if (state.status === "lobby" || state.status === "gameover") return;

  if (state.status === "countdown") {
    state.countdown -= dt;
    if (state.countdown <= 0) startPlaying(state);
    return;
  }

  // Cap dt for stability if someone passes a big frame
  const stepDt = Math.min(dt, 0.05);
  state.tick += 1;
  applyInputs(state, inputs, stepDt);

  for (const tank of state.tanks) {
    if (tank.cooldown > 0) tank.cooldown = Math.max(0, tank.cooldown - stepDt);
    if (!tank.alive) {
      tank.respawnIn -= stepDt;
      if (tank.respawnIn <= 0 && state.status === "playing") {
        const idx = state.tanks.indexOf(tank);
        respawn(tank, idx);
      }
    }
  }

  const nextBullets: Bullet[] = [];
  for (const b of state.bullets) {
    b.life -= stepDt;
    if (b.life <= 0) continue;
    b.x += b.vx * stepDt;
    b.y += b.vy * stepDt;
    if (b.x < -20 || b.x > ARENA_W + 20 || b.y < -20 || b.y > ARENA_H + 20) continue;

    let dead = false;
    for (const w of state.walls) {
      if (w.hp <= 0) continue;
      if (circleRect(b.x, b.y, BULLET_R, w.x, w.y, w.w, w.h)) {
        w.hp -= 1;
        dead = true;
        break;
      }
    }
    if (dead) continue;

    for (const t of state.tanks) {
      if (!t.alive || t.id === b.ownerId) continue;
      if (circles(b.x, b.y, BULLET_R, t.x, t.y, TANK_R)) {
        t.hp -= 1;
        dead = true;
        if (t.hp <= 0) killTank(state, t, b.ownerId);
        break;
      }
    }
    if (!dead) nextBullets.push(b);
  }
  state.bullets = nextBullets;
  state.walls = state.walls.filter((w) => w.hp > 0);
}

export function toSnapshot(state: TankState): TankSnapshot {
  return {
    tick: state.tick,
    status: state.status,
    countdown: state.countdown,
    tanks: state.tanks.map((t) => ({ ...t })),
    bullets: state.bullets.map((b) => ({ ...b })),
    walls: state.walls.map((w) => ({ ...w })),
    winnerId: state.winnerId,
    lastEvent: state.lastEvent,
    scoreToWin: SCORE_TO_WIN,
  };
}

export { TICK_DT, SCORE_TO_WIN, ARENA_W, ARENA_H, TANK_R };
