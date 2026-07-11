import {
  BODY_HIT_RADIUS,
  FOOD_RADIUS,
  HEAD_RADIUS,
  SELF_IMMUNE_SEGMENTS,
} from "./constants";
import type { Food, Player, Vec2 } from "./types";

export function dist2(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function isOutsideArena(x: number, y: number, arenaRadius: number): boolean {
  return x * x + y * y > arenaRadius * arenaRadius;
}

/** Head vs food — returns food index or -1 */
export function findFoodHit(player: Player, food: Food[]): number {
  const r = HEAD_RADIUS + FOOD_RADIUS;
  const r2 = r * r;
  for (let i = 0; i < food.length; i++) {
    if (dist2(player.x, player.y, food[i].x, food[i].y) <= r2) return i;
  }
  return -1;
}

/** Head vs another snake's body segments */
export function hitsBody(
  hx: number,
  hy: number,
  segments: Vec2[],
  startIndex = 0,
  hitRadius = BODY_HIT_RADIUS,
): boolean {
  const r = HEAD_RADIUS + hitRadius;
  const r2 = r * r;
  for (let i = startIndex; i < segments.length; i++) {
    const s = segments[i];
    if (dist2(hx, hy, s.x, s.y) <= r2) return true;
  }
  return false;
}

export function hitsSelf(player: Player): boolean {
  return hitsBody(player.x, player.y, player.segments, SELF_IMMUNE_SEGMENTS);
}

export function headToHead(a: Player, b: Player): boolean {
  const r = HEAD_RADIUS * 2;
  return dist2(a.x, a.y, b.x, b.y) <= r * r;
}
