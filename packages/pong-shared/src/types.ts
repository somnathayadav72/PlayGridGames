export type RoomStatus = "lobby" | "countdown" | "playing" | "gameover";

export type Side = "left" | "right";

export type Paddle = {
  /** Center Y in court units */
  y: number;
  /** Target center Y (from client 0–1 mapped) */
  targetY: number;
};

export type Ball = {
  x: number;
  y: number;
  vx: number;
  vy: number;
};

export type PongPlayer = {
  id: string;
  name: string;
  side: Side;
  connected: boolean;
};

export type GameEvent =
  | { type: "score"; side: Side; left: number; right: number }
  | { type: "serve"; toward: Side }
  | {
      type: "gameover";
      winnerId: string | null;
      winnerSide: Side | null;
      left: number;
      right: number;
    };

export type PongState = {
  tick: number;
  status: RoomStatus;
  left: Paddle;
  right: Paddle;
  ball: Ball;
  scoreLeft: number;
  scoreRight: number;
  /** Seconds remaining before ball moves (serve freeze) */
  serveTimer: number;
  /** Which side receives the next serve (ball flies toward this side's opponent = from this side) */
  serveToward: Side;
  players: PongPlayer[];
  events: GameEvent[];
  winnerId: string | null;
};

export type PlayerInput = {
  playerId: string;
  /** Normalized paddle Y: 0 = top, 1 = bottom */
  y: number;
};

export type PongSnapshot = {
  tick: number;
  serverTime: number;
  status: RoomStatus;
  left: { y: number };
  right: { y: number };
  ball: Ball;
  scoreLeft: number;
  scoreRight: number;
  serveTimer: number;
  players: Array<{ id: string; name: string; side: Side; connected: boolean }>;
  events: GameEvent[];
  winnerId: string | null;
};
