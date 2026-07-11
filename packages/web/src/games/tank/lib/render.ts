import {
  ARENA_H,
  ARENA_W,
  BULLET_R,
  COLORS,
  TANK_R,
  type TankSnapshot,
} from "@game-arena/tank-shared";

export function drawTankArena(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  snap: TankSnapshot,
) {
  const scale = Math.min(viewW / ARENA_W, viewH / ARENA_H);
  const ox = (viewW - ARENA_W * scale) / 2;
  const oy = (viewH - ARENA_H * scale) / 2;

  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);

  // Ground
  const g = ctx.createLinearGradient(0, 0, 0, ARENA_H);
  g.addColorStop(0, "#24301c");
  g.addColorStop(1, COLORS.ground);
  ctx.fillStyle = g;
  roundRect(ctx, 0, 0, ARENA_W, ARENA_H, 16);
  ctx.fill();

  // Grid
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  for (let x = 40; x < ARENA_W; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 8);
    ctx.lineTo(x, ARENA_H - 8);
    ctx.stroke();
  }
  for (let y = 40; y < ARENA_H; y += 40) {
    ctx.beginPath();
    ctx.moveTo(8, y);
    ctx.lineTo(ARENA_W - 8, y);
    ctx.stroke();
  }

  // Border
  ctx.strokeStyle = "rgba(124, 179, 66, 0.35)";
  ctx.lineWidth = 3;
  roundRect(ctx, 1.5, 1.5, ARENA_W - 3, ARENA_H - 3, 14);
  ctx.stroke();

  // Walls
  for (const w of snap.walls) {
    const dmg = w.hp / w.maxHp;
    ctx.fillStyle = dmg > 0.5 ? COLORS.wall : "#4a3a28";
    ctx.strokeStyle = COLORS.wallEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, w.x, w.y, w.w, w.h, 4);
    ctx.fill();
    ctx.stroke();
    if (dmg < 1) {
      ctx.fillStyle = `rgba(232, 93, 117, ${0.25 * (1 - dmg)})`;
      roundRect(ctx, w.x, w.y, w.w, w.h, 4);
      ctx.fill();
    }
  }

  // Bullets
  for (const b of snap.bullets) {
    ctx.save();
    ctx.shadowColor = COLORS.bullet;
    ctx.shadowBlur = 10;
    ctx.fillStyle = COLORS.bullet;
    ctx.beginPath();
    ctx.arc(b.x, b.y, BULLET_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Tanks — hull faces drive direction; turret faces aim
  for (const t of snap.tanks) {
    const color = t.colorIndex === 0 ? COLORS.tankA : COLORS.tankB;
    const aim = t.aimAngle ?? t.angle;
    if (!t.alive) {
      ctx.globalAlpha = 0.35;
      drawTankBody(ctx, t.x, t.y, t.angle, aim, color, true);
      ctx.globalAlpha = 1;
      continue;
    }
    drawTankBody(ctx, t.x, t.y, t.angle, aim, color, false);
    // HP pips
    const pipW = 8;
    const gap = 3;
    const total = t.maxHp * pipW + (t.maxHp - 1) * gap;
    let px = t.x - total / 2;
    const py = t.y - TANK_R - 12;
    for (let i = 0; i < t.maxHp; i++) {
      ctx.fillStyle = i < t.hp ? color : "rgba(255,255,255,0.12)";
      roundRect(ctx, px, py, pipW, 4, 1);
      ctx.fill();
      px += pipW + gap;
    }
  }

  ctx.restore();
}

function drawTankBody(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bodyAngle: number,
  aimAngle: number,
  color: string,
  wreck: boolean,
) {
  ctx.save();
  ctx.translate(x, y);

  // Hull + tracks (body)
  ctx.save();
  ctx.rotate(bodyAngle);
  ctx.shadowColor = color;
  ctx.shadowBlur = wreck ? 0 : 12;

  ctx.fillStyle = "rgba(26, 15, 31, 0.85)";
  roundRect(ctx, -TANK_R - 2, -TANK_R + 2, TANK_R * 2 + 4, 8, 2);
  ctx.fill();
  roundRect(ctx, -TANK_R - 2, TANK_R - 10, TANK_R * 2 + 4, 8, 2);
  ctx.fill();

  ctx.fillStyle = color;
  roundRect(ctx, -TANK_R + 2, -TANK_R + 6, TANK_R * 2 - 4, TANK_R * 2 - 12, 6);
  ctx.fill();
  ctx.restore();

  // Turret + barrel (aim)
  ctx.save();
  ctx.rotate(aimAngle);
  ctx.shadowColor = color;
  ctx.shadowBlur = wreck ? 0 : 10;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, TANK_R * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFE9A8";
  roundRect(ctx, 4, -3, TANK_R + 10, 6, 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
