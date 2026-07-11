import type { Bullet, TankBody, TankSnapshot, Wall } from "@game-arena/tank-shared";
import { angleDelta } from "@game-arena/tank-shared";

export type TankSnapBuf = {
  from: TankSnapshot | null;
  to: TankSnapshot | null;
  fromAt: number;
  toAt: number;
};

export function pushTankSnap(buf: TankSnapBuf, snap: TankSnapshot, now = performance.now()) {
  if (!buf.to) {
    buf.from = snap;
    buf.to = snap;
    buf.fromAt = now;
    buf.toAt = now;
    return;
  }
  buf.from = buf.to;
  buf.fromAt = buf.toAt;
  buf.to = snap;
  buf.toAt = now;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function lerpAngle(a: number, b: number, t: number) {
  return a + angleDelta(a, b) * t;
}

function findTank(list: TankBody[], id: string) {
  return list.find((t) => t.id === id);
}

function findBullet(list: Bullet[], id: string) {
  return list.find((b) => b.id === id);
}

function findWall(list: Wall[], id: string) {
  return list.find((w) => w.id === id);
}

/**
 * Interpolate between the last two server snapshots for silky motion.
 * Renders slightly behind the latest packet to absorb jitter.
 */
export function sampleTankSnap(buf: TankSnapBuf, now = performance.now()): TankSnapshot | null {
  if (!buf.to) return null;
  if (!buf.from || buf.from === buf.to) return buf.to;

  const span = Math.max(8, buf.toAt - buf.fromAt);
  const renderDelay = 45;
  const target = now - renderDelay;
  let t = (target - buf.fromAt) / span;
  t = Math.max(0, Math.min(1.15, t));
  const alpha = Math.min(1, t);

  const from = buf.from;
  const to = buf.to;

  const tanks: TankBody[] = to.tanks.map((tb) => {
    const fa = findTank(from.tanks, tb.id) ?? tb;
    // Don't interpolate across death/respawn teleports
    const dist = Math.hypot(tb.x - fa.x, tb.y - fa.y);
    if (dist > 80 || fa.alive !== tb.alive) return { ...tb };
    return {
      ...tb,
      x: lerp(fa.x, tb.x, alpha),
      y: lerp(fa.y, tb.y, alpha),
      angle: lerpAngle(fa.angle, tb.angle, alpha),
      aimAngle: lerpAngle(fa.aimAngle ?? fa.angle, tb.aimAngle ?? tb.angle, alpha),
      speed: lerp(fa.speed ?? 0, tb.speed ?? 0, alpha),
    };
  });

  const bullets: Bullet[] = to.bullets.map((b) => {
    const fb = findBullet(from.bullets, b.id);
    if (!fb) return { ...b };
    return {
      ...b,
      x: lerp(fb.x, b.x, alpha),
      y: lerp(fb.y, b.y, alpha),
    };
  });

  const walls: Wall[] = to.walls.map((w) => {
    const fw = findWall(from.walls, w.id) ?? w;
    return { ...w, hp: lerp(fw.hp, w.hp, alpha) };
  });

  return {
    ...to,
    tanks,
    bullets,
    walls,
    countdown: lerp(from.countdown, to.countdown, alpha),
  };
}
