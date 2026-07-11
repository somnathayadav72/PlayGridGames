import { COLORS } from "@snack/shared";

export function drawArena(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  arenaRadius: number,
  worldToScreen: (x: number, y: number) => { x: number; y: number },
  scale: number,
  vignettePulse = 0,
): void {
  // Full-canvas dusk gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, COLORS.bgTop);
  grad.addColorStop(1, COLORS.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const center = worldToScreen(0, 0);
  const r = arenaRadius * scale;

  // Soft safe-zone glow
  const glow = ctx.createRadialGradient(center.x, center.y, r * 0.2, center.x, center.y, r);
  glow.addColorStop(0, "rgba(255,233,168,0.06)");
  glow.addColorStop(0.7, "rgba(255,233,168,0.02)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(center.x, center.y, r, 0, Math.PI * 2);
  ctx.fill();

  // Void outside arena (clipped ring outward)
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, height);
  ctx.arc(center.x, center.y, r, 0, Math.PI * 2, true);
  ctx.clip("evenodd");
  ctx.fillStyle = COLORS.void;
  ctx.globalAlpha = 0.72;
  ctx.fillRect(0, 0, width, height);
  ctx.globalAlpha = 1;
  ctx.restore();

  // Arena edge ring
  ctx.beginPath();
  ctx.arc(center.x, center.y, r, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(255,233,168,${0.35 + vignettePulse * 0.45})`;
  ctx.lineWidth = 2 + vignettePulse * 4;
  ctx.stroke();

  // Soft vignette on shrink pulse
  if (vignettePulse > 0) {
    const v = ctx.createRadialGradient(
      center.x,
      center.y,
      r * 0.5,
      center.x,
      center.y,
      Math.max(width, height),
    );
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, `rgba(26,15,31,${0.35 * vignettePulse})`);
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, width, height);
  }
}
