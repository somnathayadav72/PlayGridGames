export type RoomStatus = "lobby" | "countdown" | "playing" | "gameover";

export type Vec2 = { x: number; y: number };

export type Food = {
  id: number;
  x: number;
  y: number;
  value: number;
};

/** Screen-space cardinal directions (world: +x right, +y down). */
export type ScreenDir = "up" | "down" | "left" | "right";

export type Player = {
  id: string;
  name: string;
  colorIndex: number;
  /** Head position */
  x: number;
  y: number;
  angle: number;
  /** Smoothed turn rate toward aim */
  turnVelocity: number;
  /**
   * Desired world heading (radians), or null when not steering.
   * World/canvas: 0 = right, π/2 = down, π = left, -π/2 = up.
   */
  aimAngle: number | null;
  /** How hard to turn toward aim (client sensitivity, ~0.5–2) */
  steerGain: number;
  segments: Vec2[];
  pendingGrow: number;
  alive: boolean;
  score: number;
  connected: boolean;
};

export type GameEvent =
  | { type: "eat"; playerId: string; foodId: number; x: number; y: number; value: number }
  | { type: "death"; playerId: string; x: number; y: number; segments: Vec2[] }
  | { type: "shrink"; arenaRadius: number }
  | { type: "gameover"; winnerId: string | null; rankings: { id: string; name: string; score: number }[] };

export type GameState = {
  tick: number;
  status: RoomStatus;
  arenaRadius: number;
  timeToShrink: number; // seconds until next shrink
  food: Food[];
  players: Player[];
  nextFoodId: number;
  events: GameEvent[];
  /** seed-ish counter for deterministic-ish spawns */
  rngState: number;
};

export type PlayerInput = {
  playerId: string;
  /** Desired world heading (radians), or null to coast straight */
  aim: number | null;
  /** Turn aggression / sensitivity (optional, default 1) */
  gain?: number;
};

export type GameSnapshot = {
  tick: number;
  serverTime: number;
  status: RoomStatus;
  arenaRadius: number;
  timeToShrink: number;
  food: Food[];
  players: Array<{
    id: string;
    name: string;
    colorIndex: number;
    alive: boolean;
    score: number;
    x: number;
    y: number;
    angle: number;
    segments: Vec2[];
  }>;
  events: GameEvent[];
};
