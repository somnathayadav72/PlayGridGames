import {
  BALL_R,
  COLORS,
  COURT_H,
  COURT_W,
  PADDLE_H,
  PADDLE_MARGIN,
  PADDLE_W,
  type Ball,
} from "@game-arena/pong-shared";

export type DrawState = {
  leftY: number;
  rightY: number;
  ball: Ball;
  localSide?: "left" | "right";
  /** Optional predicted local paddle Y */
  localY?: number;
};

export function drawPong(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: DrawState,
): void {
  const scale = Math.min(w / COURT_W, h / COURT_H);
  const ox = (w - COURT_W * scale) / 2;
  const oy = (h - COURT_H * scale) / 2;

  ctx.save();
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, w, h);

  // Outer glow frame
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);

  // Court fill
  const grd = ctx.createLinearGradient(0, 0, 0, COURT_H);
  grd.addColorStop(0, "#241128");
  grd.addColorStop(1, "#1A0F1F");
  ctx.fillStyle = grd;
  roundRect(ctx, 0, 0, COURT_W, COURT_H, 18);
  ctx.fill();

  // Border
  ctx.strokeStyle = "rgba(255,233,168,0.18)";
  ctx.lineWidth = 3;
  roundRect(ctx, 1.5, 1.5, COURT_W - 3, COURT_H - 3, 16);
  ctx.stroke();

  // Center dashed line
  ctx.strokeStyle = COLORS.courtLine;
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 14]);
  ctx.beginPath();
  ctx.moveTo(COURT_W / 2, 16);
  ctx.lineTo(COURT_W / 2, COURT_H - 16);
  ctx.stroke();
  ctx.setLineDash([]);

  // Center circle
  ctx.beginPath();
  ctx.arc(COURT_W / 2, COURT_H / 2, 42, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(242,166,90,0.2)";
  ctx.lineWidth = 2;
  ctx.stroke();

  const leftY =
    state.localSide === "left" && state.localY !== undefined ? state.localY : state.leftY;
  const rightY =
    state.localSide === "right" && state.localY !== undefined ? state.localY : state.rightY;

  drawPaddle(ctx, PADDLE_MARGIN, leftY, COLORS.leftPaddle);
  drawPaddle(ctx, COURT_W - PADDLE_MARGIN - PADDLE_W, rightY, COLORS.rightPaddle);
  drawBall(ctx, state.ball);

  ctx.restore();
}

function drawPaddle(ctx: CanvasRenderingContext2D, x: number, cy: number, color: string): void {
  const y = cy - PADDLE_H / 2;
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  ctx.fillStyle = color;
  roundRect(ctx, x, y, PADDLE_W, PADDLE_H, 6);
  ctx.fill();
  ctx.restore();
}

function drawBall(ctx: CanvasRenderingContext2D, ball: Ball): void {
  ctx.save();
  ctx.shadowColor = COLORS.ball;
  ctx.shadowBlur = 18;
  ctx.fillStyle = COLORS.ball;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
