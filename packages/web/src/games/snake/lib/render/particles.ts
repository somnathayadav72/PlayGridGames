export type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  kind: "burst" | "shock";
};

export function spawnEatBurst(x: number, y: number, color: string, count = 12): Particle[] {
  const out: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const sp = 40 + Math.random() * 80;
    out.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.15 + Math.random() * 0.12,
      maxLife: 0.27,
      color,
      size: 2 + Math.random() * 3,
      kind: "burst",
    });
  }
  return out;
}

export function spawnDeathShock(x: number, y: number, color: string): Particle[] {
  const out: Particle[] = [];
  // ring markers as expanding particles
  for (let i = 0; i < 24; i++) {
    const a = (Math.PI * 2 * i) / 24;
    out.push({
      x,
      y,
      vx: Math.cos(a) * 120,
      vy: Math.sin(a) * 120,
      life: 0.4,
      maxLife: 0.4,
      color,
      size: 3,
      kind: "shock",
    });
  }
  for (let i = 0; i < 18; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 30 + Math.random() * 90;
    out.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.35 + Math.random() * 0.15,
      maxLife: 0.5,
      color,
      size: 2 + Math.random() * 4,
      kind: "burst",
    });
  }
  return out;
}

export function updateParticles(particles: Particle[], dt: number): Particle[] {
  const next: Particle[] = [];
  for (const p of particles) {
    p.life -= dt;
    if (p.life <= 0) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.92;
    p.vy *= 0.92;
    next.push(p);
  }
  return next;
}

export function drawParticles(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
  worldToScreen: (x: number, y: number) => { x: number; y: number },
  scale: number,
): void {
  for (const p of particles) {
    const s = worldToScreen(p.x, p.y);
    const t = p.life / p.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, t);
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 8;
    const size = p.size * scale * (p.kind === "shock" ? 1 + (1 - t) * 2 : 1);
    ctx.beginPath();
    ctx.arc(s.x, s.y, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
