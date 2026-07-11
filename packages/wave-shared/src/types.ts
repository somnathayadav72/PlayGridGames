export type WaveStatus = "ready" | "playing" | "dead" | "won";

/** Axis-aligned solid block in world units. */
export type Rect = {
  x: number;
  y: number;
  w: number;
  h: number;
};

/** Triangle spike; base sits on a surface. tip points into the play space. */
export type Spike = {
  /** Base center x */
  x: number;
  /** Base y (bottom of spike if pointing up, top if pointing down) */
  y: number;
  /** Half-width of base */
  halfW: number;
  /** Height of spike */
  h: number;
  /** "up" = tip above base; "down" = tip below base */
  dir: "up" | "down";
};

export type LevelDef = {
  id: string;
  name: string;
  /** Total length of the course (finish line x). */
  length: number;
  /** Floor / ceiling / platforms */
  solids: Rect[];
  spikes: Spike[];
  /** Optional decorative portals / color zones (render only). */
  zones?: { x: number; w: number; tint: string }[];
};

export type WaveState = {
  status: WaveStatus;
  levelIndex: number;
  /** Player center */
  x: number;
  y: number;
  /** true = flying up */
  holding: boolean;
  /** 0..1 progress along level */
  progress: number;
  attempts: number;
  deaths: number;
  /** Elapsed play time this attempt (seconds) */
  time: number;
  /** Grace / death timers */
  graceLeft: number;
  deathTimer: number;
  /** Best progress this session for current level (0..1) */
  bestProgress: number;
  /** Cumulative levels cleared this session */
  levelsCleared: number;
};

export type WaveSnapshot = {
  status: WaveStatus;
  levelIndex: number;
  levelName: string;
  levelCount: number;
  x: number;
  y: number;
  holding: boolean;
  progress: number;
  /** Current forward speed (world units / s) for HUD / feel. */
  speed: number;
  attempts: number;
  deaths: number;
  time: number;
  bestProgress: number;
  levelsCleared: number;
  length: number;
  solids: Rect[];
  spikes: Spike[];
  zones: { x: number; w: number; tint: string }[];
};
