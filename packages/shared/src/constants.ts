/** Design tokens + gameplay constants — single source of truth */

export const COLORS = {
  bgTop: "#3B1F3D",
  bgBottom: "#B5502E",
  players: ["#5FD9C6", "#F2A65A", "#8E7DE3", "#E85D75"] as const,
  food: "#FFE9A8",
  void: "#1A0F1F",
  hudGlass: "rgba(255,255,255,0.08)",
} as const;

export const PLAYER_TRAILS = ["sparkle", "ember", "bubble", "leaf"] as const;
export type TrailStyle = (typeof PLAYER_TRAILS)[number];

/** Simulation */
export const TICK_RATE = 20; // server Hz
export const TICK_DT = 1 / TICK_RATE;
export const MAX_PLAYERS = 4;

/** World (circular arena) */
export const ARENA_RADIUS_INITIAL = 480;
export const ARENA_RADIUS_MIN = 160;
export const SHRINK_INTERVAL_SEC = 20;
export const SHRINK_FACTOR = 0.85; // multiply radius each shrink

/** Movement — continuous free-roam */
export const SNAKE_SPEED = 140; // world units / sec
export const TURN_RATE = 4.2; // rad / sec at full turn (snappier left/right)
export const TURN_SMOOTHING = 18; // higher = snappier inertia blend
export const SEGMENT_SPACING = 8;
export const INITIAL_LENGTH = 18; // number of body points
export const GROW_SEGMENTS_PER_FOOD = 2;
export const HEAD_RADIUS = 7;
export const BODY_HIT_RADIUS = 5;
export const SELF_IMMUNE_SEGMENTS = 12; // skip near-head for self-collision

/** Food */
export const FOOD_TARGET_COUNT = 16;
export const FOOD_BASE_VALUE = 1;
export const FOOD_EDGE_BONUS = 4;
export const FOOD_EDGE_POWER = 2.2;
export const FOOD_RADIUS = 6;
export const FOOD_MAX_VALUE = 6;

/** Death → pellets */
export const DEATH_PELLET_EVERY_N = 3; // take every Nth segment as food
export const DEATH_PELLET_VALUE = 1;

/** Room codes */
export const ROOM_CODE_LENGTH = 5;
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

/** Client turn sensitivity multiplies held left/right (1 = default TURN_RATE) */
export const TURN_SENSITIVITY_MIN = 0.5;
export const TURN_SENSITIVITY_MAX = 2;
export const TURN_SENSITIVITY_DEFAULT = 1;
/** Max |turn| accepted by sim/server (guards bad clients) */
export const TURN_INPUT_MAX = 2;

/** Match flow */
export const COUNTDOWN_SEC = 3;
export const MIN_PLAYERS_TO_START = 1; // 1 allowed for solo server test; UI nudges 2+
export const SERVER_PORT_DEFAULT = 3001;
