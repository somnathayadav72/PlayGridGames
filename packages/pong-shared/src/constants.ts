/** Arena Pong — gameplay + design tokens */

export const COLORS = {
  bg: "#1A0F1F",
  courtLine: "rgba(242, 166, 90, 0.35)",
  ball: "#FFE9A8",
  leftPaddle: "#F2A65A",
  rightPaddle: "#5FD9C6",
  text: "#FFF8F0",
} as const;

/** Court (world units) — 16:9 */
export const COURT_W = 800;
export const COURT_H = 450;

export const PADDLE_W = 14;
export const PADDLE_H = 88;
export const PADDLE_MARGIN = 36;
/** World units / sec toward target */
export const PADDLE_SPEED = 520;

export const BALL_R = 9;
export const BALL_SPEED_INIT = 340;
export const BALL_SPEED_MAX = 560;
export const BALL_SPEED_HIT_BOOST = 1.045;
/** Max |vy/vx| influence from paddle edge hit */
export const BALL_SPIN = 1.15;

export const SCORE_TO_WIN = 7;
export const SERVE_DELAY_SEC = 1.05;
export const COUNTDOWN_SEC = 3;

export const TICK_RATE = 40;
export const TICK_DT = 1 / TICK_RATE;

export const MAX_PLAYERS = 2;
export const MIN_PLAYERS_TO_START = 2;

export const ROOM_CODE_LENGTH = 5;
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const SERVER_PORT_DEFAULT = 3001;
