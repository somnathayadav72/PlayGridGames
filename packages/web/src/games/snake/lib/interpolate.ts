import type { GameSnapshot, Vec2 } from "@snack/shared";

export type SnapshotBuf = {
  from: GameSnapshot | null;
  to: GameSnapshot | null;
  fromAt: number;
  toAt: number;
};

export function pushSnapshot(buf: SnapshotBuf, snap: GameSnapshot, now = performance.now()): void {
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

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpSegs(a: Vec2[], b: Vec2[], t: number): Vec2[] {
  const n = Math.max(a.length, b.length);
  const out: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const pa = a[Math.min(i, a.length - 1)] ?? { x: 0, y: 0 };
    const pb = b[Math.min(i, b.length - 1)] ?? pa;
    out.push({ x: lerp(pa.x, pb.x, t), y: lerp(pa.y, pb.y, t) });
  }
  return out;
}

/** Renderable interpolated view of latest snapshots */
export function sampleSnapshot(buf: SnapshotBuf, now = performance.now()): GameSnapshot | null {
  if (!buf.to) return null;
  if (!buf.from) return buf.to;

  const span = Math.max(1, buf.toAt - buf.fromAt);
  // render slightly behind latest packet for smoothness
  const renderDelay = 50;
  const target = now - renderDelay;
  let t = (target - buf.fromAt) / span;
  t = Math.max(0, Math.min(1.25, t)); // slight extrapolate

  const from = buf.from;
  const to = buf.to;
  const alpha = Math.min(1, t);

  return {
    tick: to.tick,
    serverTime: to.serverTime,
    status: to.status,
    arenaRadius: lerp(from.arenaRadius, to.arenaRadius, alpha),
    timeToShrink: lerp(from.timeToShrink, to.timeToShrink, alpha),
    food: to.food,
    events: [],
    players: to.players.map((tp) => {
      const fp = from.players.find((p) => p.id === tp.id) ?? tp;
      return {
        ...tp,
        x: lerp(fp.x, tp.x, alpha),
        y: lerp(fp.y, tp.y, alpha),
        angle: lerpAngle(fp.angle, tp.angle, alpha),
        segments: lerpSegs(fp.segments, tp.segments, alpha),
      };
    }),
  };
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}
