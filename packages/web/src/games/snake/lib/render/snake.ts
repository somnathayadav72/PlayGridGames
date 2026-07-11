import type { Vec2 } from "@snack/shared";
import { HEAD_RADIUS } from "@snack/shared";

/** Draw tapered glowing rope along body points */
export function drawSnake(
  ctx: CanvasRenderingContext2D,
  segments: Vec2[],
  color: string,
  worldToScreen: (x: number, y: number) => { x: number; y: number },
  scale: number,
  alive: boolean,
): void {
  if (segments.length < 2) return;

  const pts = segments.map((s) => worldToScreen(s.x, s.y));
  const alpha = alive ? 1 : 0.35;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Soft glow under body
  ctx.strokeStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 18 * scale;
  ctx.globalAlpha = alpha * 0.45;
  strokeTapered(ctx, pts, HEAD_RADIUS * 2.4 * scale, HEAD_RADIUS * 0.6 * scale);

  // Core body
  ctx.shadowBlur = 0;
  ctx.globalAlpha = alpha;
  strokeTapered(ctx, pts, HEAD_RADIUS * 2 * scale, HEAD_RADIUS * 0.45 * scale, color);

  // Bright core highlight
  ctx.globalAlpha = alpha * 0.55;
  ctx.strokeStyle = "#fff8e8";
  strokeTapered(ctx, pts, HEAD_RADIUS * 0.7 * scale, HEAD_RADIUS * 0.15 * scale);

  // Head orb
  const head = pts[0];
  ctx.globalAlpha = alpha;
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  const hg = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, HEAD_RADIUS * 1.4 * scale);
  hg.addColorStop(0, "#ffffff");
  hg.addColorStop(0.35, color);
  hg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(head.x, head.y, HEAD_RADIUS * 1.35 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function strokeTapered(
  ctx: CanvasRenderingContext2D,
  pts: { x: number; y: number }[],
  headWidth: number,
  tailWidth: number,
  color?: string,
): void {
  if (pts.length < 2) return;
  if (color) ctx.strokeStyle = color;

  // Draw as multiple short strokes with varying width for taper
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const t0 = i / n;
    const t1 = (i + 1) / n;
    const w0 = headWidth + (tailWidth - headWidth) * t0;
    const w1 = headWidth + (tailWidth - headWidth) * t1;
    ctx.lineWidth = (w0 + w1) / 2;

    const p0 = pts[i];
    const p1 = pts[i + 1];
    const mid = {
      x: (p0.x + p1.x) / 2,
      y: (p0.y + p1.y) / 2,
    };

    ctx.beginPath();
    if (i === 0) {
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(mid.x, mid.y);
    } else {
      const prev = pts[i - 1];
      const cpx = p0.x;
      const cpy = p0.y;
      const prevMid = {
        x: (prev.x + p0.x) / 2,
        y: (prev.y + p0.y) / 2,
      };
      ctx.moveTo(prevMid.x, prevMid.y);
      ctx.quadraticCurveTo(cpx, cpy, mid.x, mid.y);
    }
    ctx.stroke();
  }

  // final segment to tail
  const last = pts[pts.length - 1];
  const prev = pts[pts.length - 2];
  const prevMid = {
    x: (prev.x + last.x) / 2,
    y: (prev.y + last.y) / 2,
  };
  ctx.lineWidth = tailWidth;
  ctx.beginPath();
  ctx.moveTo(prevMid.x, prevMid.y);
  ctx.quadraticCurveTo(last.x, last.y, last.x, last.y);
  ctx.stroke();
}
