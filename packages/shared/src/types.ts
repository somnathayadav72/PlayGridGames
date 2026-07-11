export type RoomStatus = "lobby" | "countdown" | "playing" | "gameover";

export type Vec2 = { x: number; y: number };

export type Food = {
  id: number;
  x: number;
  y: number;
  value: number;
};

export type Player = {
  id: string;
  name: string;
  colorIndex: number;
  /** Head position */
  x: number;
  y: number;
  angle: number;
  /** Smoothed turn intent (blended toward turnInput) */
  turnVelocity: number;
  /** Desired turn from input — typically in [-sensitivity, +sensitivity] */
  turnInput: number;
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
  /** Steer amount: negative = left, positive = right (scaled by client sensitivity) */
  turn: number;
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
