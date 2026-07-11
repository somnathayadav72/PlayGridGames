import { ARENA_H, ARENA_W, WALL_HP } from "./constants";
import type { Wall } from "./types";

/** Destructible cover layout for Tank Duel. */
export function buildDefaultWalls(): Wall[] {
  const hp = WALL_HP;
  const blocks: Omit<Wall, "id" | "maxHp">[] = [
    // Center cross
    { x: ARENA_W / 2 - 18, y: ARENA_H / 2 - 70, w: 36, h: 140, hp },
    { x: ARENA_W / 2 - 70, y: ARENA_H / 2 - 18, w: 140, h: 36, hp },
    // Side bunkers
    { x: 220, y: 120, w: 50, h: 50, hp },
    { x: 220, y: ARENA_H - 170, w: 50, h: 50, hp },
    { x: ARENA_W - 270, y: 120, w: 50, h: 50, hp },
    { x: ARENA_W - 270, y: ARENA_H - 170, w: 50, h: 50, hp },
    // Mid pillars
    { x: 380, y: 90, w: 40, h: 40, hp },
    { x: ARENA_W - 420, y: ARENA_H - 130, w: 40, h: 40, hp },
    { x: 150, y: ARENA_H / 2 - 25, w: 45, h: 50, hp },
    { x: ARENA_W - 195, y: ARENA_H / 2 - 25, w: 45, h: 50, hp },
    // Corner chips
    { x: 90, y: 80, w: 36, h: 36, hp },
    { x: ARENA_W - 126, y: 80, w: 36, h: 36, hp },
    { x: 90, y: ARENA_H - 116, w: 36, h: 36, hp },
    { x: ARENA_W - 126, y: ARENA_H - 116, w: 36, h: 36, hp },
  ];

  return blocks.map((b, i) => ({
    ...b,
    id: `w${i}`,
    maxHp: WALL_HP,
  }));
}

export function spawnPoints(): [{ x: number; y: number }, { x: number; y: number }] {
  return [
    { x: 100, y: ARENA_H / 2 },
    { x: ARENA_W - 100, y: ARENA_H / 2 },
  ];
}
