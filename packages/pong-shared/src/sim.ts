import {
  BALL_R,
  BALL_SPEED_HIT_BOOST,
  BALL_SPEED_INIT,
  BALL_SPEED_MAX,
  BALL_SPIN,
  COURT_H,
  COURT_W,
  PADDLE_H,
  PADDLE_MARGIN,
  PADDLE_SPEED,
  PADDLE_W,
  SCORE_TO_WIN,
  SERVE_DELAY_SEC,
} from "./constants";
import type { Ball, GameEvent, PlayerInput, PongSnapshot, PongState, Side } from "./types";

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

function paddleHalf(): number {
  return PADDLE_H / 2;
}

function centerY(): number {
  return COURT_H / 2;
}

function leftPaddleX(): number {
  return PADDLE_MARGIN;
}

function rightPaddleX(): number {
  return COURT_W - PADDLE_MARGIN - PADDLE_W;
}

export function y01ToCourt(y01: number): number {
  const t = clamp(y01, 0, 1);
  const half = paddleHalf();
  return half + t * (COURT_H - PADDLE_H);
}

export function courtYTo01(y: number): number {
  const half = paddleHalf();
  const span = COURT_H - PADDLE_H;
  if (span <= 0) return 0.5;
  return clamp((y - half) / span, 0, 1);
}

function clampPaddleY(y: number): number {
  const half = paddleHalf();
  return clamp(y, half, COURT_H - half);
}

function makeBall(toward: Side, speed = BALL_SPEED_INIT): Ball {
  const dir = toward === "right" ? 1 : -1;
  // Slight random vertical so serves aren't flat
  const angle = (Math.random() * 0.5 - 0.25) * Math.PI * 0.45;
  return {
    x: COURT_W / 2,
    y: COURT_H / 2,
    vx: Math.cos(angle) * speed * dir,
    vy: Math.sin(angle) * speed,
  };
}

export function createLobbyState(): PongState {
  const cy = centerY();
  return {
    tick: 0,
    status: "lobby",
    left: { y: cy, targetY: cy },
    right: { y: cy, targetY: cy },
    ball: makeBall("right"),
    scoreLeft: 0,
    scoreRight: 0,
    serveTimer: 0,
    serveToward: "right",
    players: [],
    events: [],
    winnerId: null,
  };
}

export function beginMatch(state: PongState): void {
  state.status = "countdown";
  state.scoreLeft = 0;
  state.scoreRight = 0;
  state.winnerId = null;
  state.events = [];
  const cy = centerY();
  state.left.y = cy;
  state.left.targetY = cy;
  state.right.y = cy;
  state.right.targetY = cy;
  state.serveToward = Math.random() < 0.5 ? "left" : "right";
  state.ball = makeBall(state.serveToward);
  state.serveTimer = 0;
  state.tick = 0;
}

export function startPlaying(state: PongState): void {
  state.status = "playing";
  state.serveTimer = SERVE_DELAY_SEC * 0.35;
  state.ball = makeBall(state.serveToward);
  state.events.push({ type: "serve", toward: state.serveToward });
}

export function applyInputs(state: PongState, inputs: PlayerInput[]): void {
  const byId = new Map(inputs.map((i) => [i.playerId, i.y]));
  for (const p of state.players) {
    if (!p.connected) continue;
    const y01 = byId.get(p.id);
    if (typeof y01 !== "number" || !Number.isFinite(y01)) continue;
    const target = y01ToCourt(y01);
    if (p.side === "left") state.left.targetY = target;
    else state.right.targetY = target;
  }
}

function movePaddle(paddle: { y: number; targetY: number }, dt: number): void {
  const dy = paddle.targetY - paddle.y;
  const maxStep = PADDLE_SPEED * dt;
  if (Math.abs(dy) <= maxStep) {
    paddle.y = clampPaddleY(paddle.targetY);
  } else {
    paddle.y = clampPaddleY(paddle.y + Math.sign(dy) * maxStep);
  }
}

function bouncePaddle(
  ball: Ball,
  paddleY: number,
  paddleX: number,
  fromLeft: boolean,
): boolean {
  const half = paddleHalf();
  const top = paddleY - half;
  const bot = paddleY + half;
  const left = paddleX;
  const right = paddleX + PADDLE_W;

  // Ball as circle vs paddle rect
  const nearestX = clamp(ball.x, left, right);
  const nearestY = clamp(ball.y, top, bot);
  const dx = ball.x - nearestX;
  const dy = ball.y - nearestY;
  if (dx * dx + dy * dy > BALL_R * BALL_R) return false;

  // Only accept if moving toward paddle face
  if (fromLeft && ball.vx >= 0) return false;
  if (!fromLeft && ball.vx <= 0) return false;

  const offset = clamp((ball.y - paddleY) / half, -1, 1);
  const speed = Math.min(
    BALL_SPEED_MAX,
    Math.hypot(ball.vx, ball.vy) * BALL_SPEED_HIT_BOOST,
  );
  const dir = fromLeft ? 1 : -1;
  // Angle from hit position
  const maxAngle = (Math.PI / 3) * BALL_SPIN;
  const angle = offset * maxAngle;
  ball.vx = Math.cos(angle) * speed * dir;
  ball.vy = Math.sin(angle) * speed;
  // Nudge out of paddle to avoid sticky collisions
  ball.x = fromLeft ? right + BALL_R + 0.5 : left - BALL_R - 0.5;
  return true;
}

function scorePoint(state: PongState, scoredBy: Side): void {
  if (scoredBy === "left") state.scoreLeft += 1;
  else state.scoreRight += 1;

  state.events.push({
    type: "score",
    side: scoredBy,
    left: state.scoreLeft,
    right: state.scoreRight,
  });

  if (state.scoreLeft >= SCORE_TO_WIN || state.scoreRight >= SCORE_TO_WIN) {
    state.status = "gameover";
    const winnerSide: Side =
      state.scoreLeft >= SCORE_TO_WIN ? "left" : "right";
    const winner = state.players.find((p) => p.side === winnerSide);
    state.winnerId = winner?.id ?? null;
    state.events.push({
      type: "gameover",
      winnerId: state.winnerId,
      winnerSide,
      left: state.scoreLeft,
      right: state.scoreRight,
    });
    return;
  }

  // Serve toward the player who was scored on
  state.serveToward = scoredBy === "left" ? "right" : "left";
  state.serveTimer = SERVE_DELAY_SEC;
  state.ball = makeBall(state.serveToward);
  state.events.push({ type: "serve", toward: state.serveToward });
}

/** Force win for remaining side (opponent disconnect). */
export function forfeitWin(state: PongState, winnerSide: Side): void {
  if (state.status === "gameover") return;
  state.status = "gameover";
  if (winnerSide === "left") {
    state.scoreLeft = Math.max(state.scoreLeft, SCORE_TO_WIN);
  } else {
    state.scoreRight = Math.max(state.scoreRight, SCORE_TO_WIN);
  }
  const winner = state.players.find((p) => p.side === winnerSide);
  state.winnerId = winner?.id ?? null;
  state.events.push({
    type: "gameover",
    winnerId: state.winnerId,
    winnerSide,
    left: state.scoreLeft,
    right: state.scoreRight,
  });
}

export function step(state: PongState, inputs: PlayerInput[], dt: number): GameEvent[] {
  state.events = [];
  if (state.status !== "playing") return state.events;

  applyInputs(state, inputs);
  movePaddle(state.left, dt);
  movePaddle(state.right, dt);

  if (state.serveTimer > 0) {
    state.serveTimer = Math.max(0, state.serveTimer - dt);
    // Hold ball at center during serve freeze
    state.ball.x = COURT_W / 2;
    state.ball.y = COURT_H / 2;
    state.tick += 1;
    return state.events;
  }

  const ball = state.ball;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  // Top / bottom walls
  if (ball.y - BALL_R <= 0) {
    ball.y = BALL_R;
    ball.vy = Math.abs(ball.vy);
  } else if (ball.y + BALL_R >= COURT_H) {
    ball.y = COURT_H - BALL_R;
    ball.vy = -Math.abs(ball.vy);
  }

  bouncePaddle(ball, state.left.y, leftPaddleX(), true);
  bouncePaddle(ball, state.right.y, rightPaddleX(), false);

  // Goals
  if (ball.x + BALL_R < 0) {
    scorePoint(state, "right");
  } else if (ball.x - BALL_R > COURT_W) {
    scorePoint(state, "left");
  }

  state.tick += 1;
  return state.events;
}

export function toSnapshot(state: PongState): PongSnapshot {
  return {
    tick: state.tick,
    serverTime: Date.now(),
    status: state.status,
    left: { y: state.left.y },
    right: { y: state.right.y },
    ball: { ...state.ball },
    scoreLeft: state.scoreLeft,
    scoreRight: state.scoreRight,
    serveTimer: state.serveTimer,
    players: state.players.map((p) => ({
      id: p.id,
      name: p.name,
      side: p.side,
      connected: p.connected,
    })),
    events: [...state.events],
    winnerId: state.winnerId,
  };
}
