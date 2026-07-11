export type TankStatus = "lobby" | "countdown" | "playing" | "gameover";

export type TankInput = {
  playerId: string;
  /** -1..1 forward (1 = forward along aim) */
  throttle: number;
  /** -1..1 strafe-ish turn rate if no aim; unused when aim set */
  turn: number;
  /** World aim heading radians, or null to keep current */
  aim: number | null;
  fire: boolean;
};

export type TankBody = {
  id: string;
  name: string;
  x: number;
  y: number;
  angle: number;
  /** Desired aim (smoothed toward this) */
  aimAngle: number;
  /** Current forward speed (signed, world units / s) */
  speed: number;
  hp: number;
  maxHp: number;
  score: number;
  cooldown: number;
  alive: boolean;
  respawnIn: number;
  colorIndex: 0 | 1;
  connected: boolean;
};

export type Bullet = {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ownerId: string;
  life: number;
};

export type Wall = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
};

export type TankState = {
  tick: number;
  status: TankStatus;
  countdown: number;
  tanks: TankBody[];
  bullets: Bullet[];
  walls: Wall[];
  winnerId: string | null;
  lastEvent: string | null;
};

export type TankSnapshot = {
  tick: number;
  status: TankStatus;
  countdown: number;
  tanks: TankBody[];
  bullets: Bullet[];
  walls: Wall[];
  winnerId: string | null;
  lastEvent: string | null;
  scoreToWin: number;
};

export type RoomPublicState = {
  code: string;
  hostId: string;
  youId: string;
  status: TankStatus;
  players: {
    id: string;
    name: string;
    score: number;
    colorIndex: 0 | 1;
    connected: boolean;
    you: boolean;
  }[];
  minPlayersToStart: number;
  canStart: boolean;
};
