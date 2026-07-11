import { ARENA_H, ARENA_W, BULLET_SPEED, TANK_R } from "./constants";
import type { TankBody, TankInput, TankState, Wall } from "./types";

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

function losBlocked(x0: number, y0: number, x1: number, y1: number, walls: Wall[]): boolean {
  const steps = 18;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    for (const w of walls) {
      if (w.hp <= 0) continue;
      if (x >= w.x && x <= w.x + w.w && y >= w.y && y <= w.y + w.h) return true;
    }
  }
  return false;
}

/** Simple duel AI for offline vs computer. */
export function pickTankAiInput(
  state: TankState,
  botId: string,
  humanId: string,
): TankInput {
  const bot = state.tanks.find((t) => t.id === botId);
  const human = state.tanks.find((t) => t.id === humanId);
  const empty: TankInput = {
    playerId: botId,
    throttle: 0,
    turn: 0,
    aim: null,
    fire: false,
  };
  if (!bot || !bot.alive) return empty;
  if (!human) return empty;

  // Aim at human (or lead slightly)
  let tx = human.x;
  let ty = human.y;
  if (human.alive) {
    // Mild lead
    const dist = Math.hypot(human.x - bot.x, human.y - bot.y);
    const lead = dist / BULLET_SPEED;
    tx = human.x + Math.cos(human.angle) * 40 * lead;
    ty = human.y + Math.sin(human.angle) * 40 * lead;
  } else {
    tx = ARENA_W / 2;
    ty = ARENA_H / 2;
  }

  const aim = Math.atan2(ty - bot.y, tx - bot.x);
  const clear = human.alive && !losBlocked(bot.x, bot.y, human.x, human.y, state.walls);
  const dist = Math.hypot(human.x - bot.x, human.y - bot.y);

  // Turn body toward target / movement
  const bodyErr = Math.atan2(Math.sin(aim - bot.angle), Math.cos(aim - bot.angle));
  let turn = 0;
  if (Math.abs(bodyErr) > 0.12) {
    turn = clamp(bodyErr * 1.8, -1, 1);
  }

  let throttle = 0;
  if (!human.alive) {
    throttle = 0.35;
  } else if (dist > 220) {
    throttle = 0.95;
  } else if (dist < 90) {
    throttle = -0.55;
  } else {
    throttle = 0.4 + Math.sin(state.tick * 0.08) * 0.35;
  }

  // Nudge off walls / corners
  if (bot.x < 60) throttle = Math.abs(throttle);
  if (bot.x > ARENA_W - 60) throttle = -Math.abs(throttle) * 0.5;

  // Dodge nearby enemy bullets
  for (const b of state.bullets) {
    if (b.ownerId === bot.id) continue;
    const dx = bot.x - b.x;
    const dy = bot.y - b.y;
    if (dx * dx + dy * dy < (TANK_R * 6) ** 2) {
      throttle = -0.85;
      turn = bodyErr > 0 ? 1 : -1;
      break;
    }
  }

  // Fire when turret is roughly on target
  const aimErr = Math.abs(
    Math.atan2(Math.sin(aim - (bot.aimAngle ?? bot.angle)), Math.cos(aim - (bot.aimAngle ?? bot.angle))),
  );
  const fire = human.alive && clear && dist < 400 && aimErr < 0.32;

  return {
    playerId: botId,
    throttle: clamp(throttle, -1, 1),
    turn,
    aim,
    fire,
  };
}
