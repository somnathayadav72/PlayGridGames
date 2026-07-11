import type { TrailStyle } from "@snack/shared";

export type TrailParticle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  style: TrailStyle;
};

export function spawnTrail(
  x: number,
  y: number,
  angle: number,
  color: string,
  style: TrailStyle,
): TrailParticle | null {
  // throttle via caller
  const side = (Math.random() - 0.5) * 10;
  const back = angle + Math.PI;
  const ox = Math.cos(back) * 6 + Math.cos(angle + Math.PI / 2) * side;
  const oy = Math.sin(back) * 6 + Math.sin(angle + Math.PI / 2) * side;

  let vx = 0;
  let vy = 0;
  let size = 2;
  let life = 0.35;

  switch (style) {
    case "sparkle":
      vx = (Math.random() - 0.5) * 20;
      vy = (Math.random() - 0.5) * 20 - 10;
      size = 1.5 + Math.random() * 2;
      life = 0.25 + Math.random() * 0.2;
      break;
    case "ember":
      vx = (Math.random() - 0.5) * 15;
      vy = -20 - Math.random() * 25;
      size = 2 + Math.random() * 2.5;
      life = 0.4 + Math.random() * 0.25;
      break;
    case "bubble":
      vx = (Math.random() - 0.5) * 12;
      vy = -15 - Math.random() * 20;
      size = 2 + Math.random() * 3;
      life = 0.45 + Math.random() * 0.2;
      break;
    case "leaf":
      vx = Math.cos(angle + Math.PI) * 10 + (Math.random() - 0.5) * 25;
      vy = Math.sin(angle + Math.PI) * 10 + (Math.random() - 0.5) * 15;
      size = 2 + Math.random() * 2;
      life = 0.5 + Math.random() * 0.2;
      break;
  }

  return {
    x: x + ox * 0.3,
    y: y + oy * 0.3,
    vx,
    vy,
    life,
    maxLife: life,
    color,
    size,
    style,
  };
}

export function updateTrails(particles: TrailParticle[], dt: number): TrailParticle[] {
  const next: TrailParticle[] = [];
  for (const p of particles) {
    p.life -= dt;
    if (p.life <= 0) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.style === "ember") p.vy -= 10 * dt;
    if (p.style === "bubble") p.vy -= 8 * dt;
    next.push(p);
  }
  return next;
}

export function drawTrails(
  ctx: CanvasRenderingContext2D,
  particles: TrailParticle[],
  worldToScreen: (x: number, y: number) => { x: number; y: number },
  scale: number,
): void {
  for (const p of particles) {
    const s = worldToScreen(p.x, p.y);
    const t = p.life / p.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, t * 0.85);
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = p.style === "sparkle" ? 10 : 6;

    if (p.style === "bubble") {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(s.x, s.y, p.size * scale * (0.8 + (1 - t) * 0.4), 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.style === "leaf") {
      ctx.translate(s.x, s.y);
      ctx.rotate(t * 3);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * scale, p.size * 0.5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(s.x, s.y, p.size * scale * t, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
