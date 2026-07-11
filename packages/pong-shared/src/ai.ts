import { COURT_H, COURT_W, PADDLE_H, PADDLE_MARGIN, PADDLE_W } from "./constants";
import { courtYTo01 } from "./sim";
import type { PongState, Side } from "./types";

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

function leftPaddleFaceX(): number {
  return PADDLE_MARGIN + PADDLE_W;
}

function rightPaddleFaceX(): number {
  return COURT_W - PADDLE_MARGIN - PADDLE_W;
}

/**
 * Reactive AI target Y (0–1) for a paddle side (offline practice).
 * @param skill 0–1 (higher = tighter tracking). Default ~0.72 is fair but beatable.
 */
export function aiTargetY01(state: PongState, side: Side, skill = 0.72): number {
  const s = clamp(skill, 0.25, 0.95);
  const ball = state.ball;
  const paddleY = side === "left" ? state.left.y : state.right.y;
  const faceX = side === "left" ? leftPaddleFaceX() : rightPaddleFaceX();
  // Ball coming toward this paddle?
  const approaching =
    side === "left" ? ball.vx < -40 : ball.vx > 40;
  const leaving = side === "left" ? ball.vx > 20 : ball.vx < -20;

  let aimY = COURT_H / 2;

  if (approaching) {
    const dx = faceX - ball.x;
    let t = dx / ball.vx;
    if (t < 0) t = 0;
    let y = ball.y;
    let vy = ball.vy;
    let time = t;
    const maxBounces = 8;
    for (let i = 0; i < maxBounces && time > 0; i++) {
      if (Math.abs(vy) < 1e-6) break;
      const toWall = vy > 0 ? (COURT_H - y) / vy : -y / vy;
      if (toWall > 0 && toWall < time) {
        y = vy > 0 ? COURT_H : 0;
        vy = -vy;
        time -= toWall;
      } else {
        y += vy * time;
        time = 0;
      }
    }
    aimY = y;
  } else if (leaving) {
    aimY = COURT_H / 2 * 0.35 + paddleY * 0.65;
  } else {
    aimY = ball.y * 0.4 + COURT_H / 2 * 0.6;
  }

  const distFactor = clamp(Math.abs(faceX - ball.x) / COURT_W, 0.15, 1);
  const noise = (1 - s) * PADDLE_H * 0.55 * distFactor;
  const wobble = Math.sin(state.tick * 0.17) * noise * 0.35;
  aimY += wobble + Math.sin(state.tick * 0.09 + 1.7) * noise * 0.25;

  if (approaching && s < 0.85) {
    aimY = aimY * (0.88 + s * 0.12) + paddleY * (0.12 - s * 0.08);
  }

  const half = PADDLE_H / 2;
  aimY = clamp(aimY, half, COURT_H - half);
  return courtYTo01(aimY);
}

/** @deprecated Use aiTargetY01(state, "right", skill) */
export function aiRightTargetY01(state: PongState, skill = 0.72): number {
  return aiTargetY01(state, "right", skill);
}
