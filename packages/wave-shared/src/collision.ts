import { HIT_INSET, PLAYER_SIZE } from "./constants";
import type { Rect, Spike } from "./types";

/** Player is a diamond AABB for solid collision (slightly inset). */
export function playerAabb(x: number, y: number): Rect {
  const half = PLAYER_SIZE * 0.5 - HIT_INSET;
  return {
    x: x - half,
    y: y - half,
    w: half * 2,
    h: half * 2,
  };
}

function aabbOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Point in triangle (barycentric). */
function pointInTri(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
): boolean {
  const d = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3);
  if (Math.abs(d) < 1e-9) return false;
  const a = ((y2 - y3) * (px - x3) + (x3 - x2) * (py - y3)) / d;
  const b = ((y3 - y1) * (px - x3) + (x1 - x3) * (py - y3)) / d;
  const c = 1 - a - b;
  return a >= 0 && b >= 0 && c >= 0;
}

function spikeVerts(s: Spike): [number, number, number, number, number, number] {
  if (s.dir === "up") {
    return [s.x - s.halfW, s.y, s.x + s.halfW, s.y, s.x, s.y + s.h];
  }
  return [s.x - s.halfW, s.y, s.x + s.halfW, s.y, s.x, s.y - s.h];
}

/** Sample diamond corners + center against spike triangles. */
export function hitsSpike(x: number, y: number, spikes: Spike[]): boolean {
  const r = PLAYER_SIZE * 0.42;
  const samples: [number, number][] = [
    [x, y],
    [x, y + r],
    [x, y - r],
    [x + r, y],
    [x - r, y],
    [x + r * 0.65, y + r * 0.65],
    [x + r * 0.65, y - r * 0.65],
    [x - r * 0.65, y + r * 0.65],
    [x - r * 0.65, y - r * 0.65],
  ];

  for (const s of spikes) {
    // Broad phase
    const minX = s.x - s.halfW - r;
    const maxX = s.x + s.halfW + r;
    if (x < minX || x > maxX) continue;
    const [x1, y1, x2, y2, x3, y3] = spikeVerts(s);
    for (const [px, py] of samples) {
      if (pointInTri(px, py, x1, y1, x2, y2, x3, y3)) return true;
    }
  }
  return false;
}

export function hitsSolid(x: number, y: number, solids: Rect[]): boolean {
  const box = playerAabb(x, y);
  for (const s of solids) {
    if (aabbOverlap(box, s)) return true;
  }
  return false;
}

export function collides(
  x: number,
  y: number,
  solids: Rect[],
  spikes: Spike[],
): boolean {
  return hitsSolid(x, y, solids) || hitsSpike(x, y, spikes);
}
