export const ARENA_W = 900;
export const ARENA_H = 520;

export const TANK_R = 18;
/** Max forward/back speed (world units / s) */
export const TANK_SPEED = 195;
/** How fast throttle builds toward target (1/s-ish) */
export const TANK_ACCEL = 9.5;
/** How fast speed bleeds when no throttle */
export const TANK_FRICTION = 7.5;
/** Max turret/body turn rate toward aim (rad / s) */
export const TANK_TURN = 7.5;
/** Keyboard-only turn when no pointer aim (rad / s) */
export const TANK_KEY_TURN = 3.6;

export const TANK_HP = 3;
export const FIRE_COOLDOWN = 0.38;
export const BULLET_SPEED = 460;
export const BULLET_R = 5;
export const BULLET_LIFE = 2.4;
export const WALL_HP = 2;

export const SCORE_TO_WIN = 3;
export const RESPAWN_SEC = 1.6;
export const COUNTDOWN_SEC = 3;
/** Sim + network tick */
export const TICK_HZ = 60;
export const TICK_DT = 1 / TICK_HZ;

export const ROOM_CODE_LENGTH = 5;
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const MAX_PLAYERS = 2;

export const COLORS = {
  bg: "#1A0F1F",
  ground: "#1c2418",
  wall: "#5D4E37",
  wallEdge: "rgba(255, 233, 168, 0.25)",
  tankA: "#F2A65A",
  tankB: "#7CB342",
  bullet: "#FFE9A8",
  grid: "rgba(124, 179, 66, 0.1)",
} as const;
