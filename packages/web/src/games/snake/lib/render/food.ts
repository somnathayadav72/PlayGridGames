import type { Food } from "@snack/shared";
import { COLORS, FOOD_MAX_VALUE, FOOD_RADIUS } from "@snack/shared";

export function drawFood(
  ctx: CanvasRenderingContext2D,
  items: Food[],
  worldToScreen: (x: number, y: number) => { x: number; y: number },
  scale: number,
  time: number,
): void {
  for (const f of items) {
    const p = worldToScreen(f.x, f.y);
    const risk = Math.min(1, (f.value - 1) / (FOOD_MAX_VALUE - 1 || 1));
    const pulse = 1 + Math.sin(time * 3 + f.id) * 0.08;
    const r = (FOOD_RADIUS + risk * 3) * scale * pulse;

    ctx.save();
    ctx.shadowColor = COLORS.food;
    ctx.shadowBlur = 12 + risk * 16;

    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 1.8);
    g.addColorStop(0, "#fffdf5");
    g.addColorStop(0.4, COLORS.food);
    g.addColorStop(1, "rgba(255,233,168,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.food;
    ctx.globalAlpha = 0.95;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
