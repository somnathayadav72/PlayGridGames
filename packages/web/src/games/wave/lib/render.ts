import {
  PLAYER_SIZE,
  WORLD_H,
  type Spike,
  type WaveSnapshot,
} from "@game-arena/wave-shared";

const VOID = "#1A0F1F";
const FLOOR_TOP = "#3B1F3D";
const BLOCK = "#2a1830";
const BLOCK_EDGE = "rgba(255, 233, 168, 0.22)";
const SPIKE = "#E85D75";
const SPIKE_EDGE = "rgba(255, 120, 140, 0.55)";
const PLAYER = "#5FD9C6";
const FINISH = "#FFE9A8";
const GRID = "rgba(255, 248, 240, 0.04)";

/** Camera: player sits ~28% from left; full world height framed. */
export function cameraFor(snap: WaveSnapshot, viewW: number, viewH: number) {
  const scale = viewH / WORLD_H;
  const worldViewW = viewW / scale;
  let camX = snap.x - worldViewW * 0.28;
  if (camX < 0) camX = 0;
  const maxCam = Math.max(0, snap.length + 4 - worldViewW);
  if (camX > maxCam) camX = maxCam;
  return { camX, camY: 0, scale };
}

function worldToScreen(
  wx: number,
  wy: number,
  camX: number,
  camY: number,
  scale: number,
  viewH: number,
) {
  const sx = (wx - camX) * scale;
  const sy = viewH - (wy - camY) * scale;
  return { sx, sy };
}

function drawGrid(
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  scale: number,
  viewW: number,
  viewH: number,
) {
  ctx.strokeStyle = GRID;
  ctx.lineWidth = 1;
  const step = 1;
  const x0 = Math.floor(camX);
  const x1 = camX + viewW / scale + 1;
  for (let x = x0; x < x1; x += step) {
    const { sx } = worldToScreen(x, 0, camX, camY, scale, viewH);
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, viewH);
    ctx.stroke();
  }
  for (let y = 0; y <= WORLD_H; y += step) {
    const { sy } = worldToScreen(0, y, camX, camY, scale, viewH);
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(viewW, sy);
    ctx.stroke();
  }
}

function drawZones(
  ctx: CanvasRenderingContext2D,
  snap: WaveSnapshot,
  camX: number,
  camY: number,
  scale: number,
  viewH: number,
) {
  for (const z of snap.zones) {
    const a = worldToScreen(z.x, 0, camX, camY, scale, viewH);
    const b = worldToScreen(z.x + z.w, WORLD_H, camX, camY, scale, viewH);
    const x = a.sx;
    const w = b.sx - a.sx;
    const y = b.sy;
    const h = a.sy - b.sy;
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, `${z.tint}00`);
    g.addColorStop(0.15, `${z.tint}18`);
    g.addColorStop(0.85, `${z.tint}14`);
    g.addColorStop(1, `${z.tint}00`);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  }
}

function drawSolid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  camX: number,
  camY: number,
  scale: number,
  viewH: number,
) {
  const a = worldToScreen(x, y, camX, camY, scale, viewH);
  const b = worldToScreen(x + w, y + h, camX, camY, scale, viewH);
  const sx = a.sx;
  const sy = b.sy;
  const sw = b.sx - a.sx;
  const sh = a.sy - b.sy;
  if (sx + sw < -20 || sx > 5000) return;

  const g = ctx.createLinearGradient(sx, sy, sx, sy + sh);
  g.addColorStop(0, "#3d2448");
  g.addColorStop(1, BLOCK);
  ctx.fillStyle = g;
  ctx.fillRect(sx, sy, sw, sh);
  ctx.strokeStyle = BLOCK_EDGE;
  ctx.lineWidth = Math.max(1, scale * 0.04);
  ctx.strokeRect(sx + 0.5, sy + 0.5, sw - 1, sh - 1);

  ctx.fillStyle = "rgba(255, 233, 168, 0.08)";
  ctx.fillRect(sx, sy, sw, Math.min(4, sh * 0.12));
}

function drawSpike(
  ctx: CanvasRenderingContext2D,
  s: Spike,
  camX: number,
  camY: number,
  scale: number,
  viewH: number,
) {
  let x1: number, y1: number, x2: number, y2: number, x3: number, y3: number;
  if (s.dir === "up") {
    x1 = s.x - s.halfW;
    y1 = s.y;
    x2 = s.x + s.halfW;
    y2 = s.y;
    x3 = s.x;
    y3 = s.y + s.h;
  } else {
    x1 = s.x - s.halfW;
    y1 = s.y;
    x2 = s.x + s.halfW;
    y2 = s.y;
    x3 = s.x;
    y3 = s.y - s.h;
  }
  const p1 = worldToScreen(x1, y1, camX, camY, scale, viewH);
  const p2 = worldToScreen(x2, y2, camX, camY, scale, viewH);
  const p3 = worldToScreen(x3, y3, camX, camY, scale, viewH);

  ctx.beginPath();
  ctx.moveTo(p1.sx, p1.sy);
  ctx.lineTo(p2.sx, p2.sy);
  ctx.lineTo(p3.sx, p3.sy);
  ctx.closePath();
  ctx.fillStyle = SPIKE;
  ctx.fill();
  ctx.strokeStyle = SPIKE_EDGE;
  ctx.lineWidth = Math.max(1, scale * 0.03);
  ctx.stroke();
}

function drawFinish(
  ctx: CanvasRenderingContext2D,
  length: number,
  camX: number,
  camY: number,
  scale: number,
  viewH: number,
) {
  const a = worldToScreen(length, 0, camX, camY, scale, viewH);
  const b = worldToScreen(length + 0.35, WORLD_H, camX, camY, scale, viewH);
  const g = ctx.createLinearGradient(a.sx, 0, b.sx, 0);
  g.addColorStop(0, "rgba(255, 233, 168, 0.05)");
  g.addColorStop(0.5, "rgba(255, 233, 168, 0.55)");
  g.addColorStop(1, "rgba(255, 233, 168, 0.05)");
  ctx.fillStyle = g;
  ctx.fillRect(a.sx - 2, b.sy, b.sx - a.sx + 8, a.sy - b.sy);

  const cell = scale * 0.45;
  for (let i = 0; i < 24; i++) {
    const y = b.sy + i * cell;
    if (y > a.sy) break;
    ctx.fillStyle = i % 2 === 0 ? FINISH : "rgba(26, 15, 31, 0.85)";
    ctx.fillRect(a.sx, y, Math.max(6, scale * 0.35), cell);
  }
}

/** Snake-style tapered glowing rope (no circle blobs). */
function strokeTapered(
  ctx: CanvasRenderingContext2D,
  pts: { x: number; y: number }[],
  headWidth: number,
  tailWidth: number,
) {
  if (pts.length < 2) return;
  const n = pts.length - 1;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let i = 0; i < n; i++) {
    const t0 = i / n;
    const t1 = (i + 1) / n;
    const w0 = headWidth + (tailWidth - headWidth) * t0;
    const w1 = headWidth + (tailWidth - headWidth) * t1;
    ctx.lineWidth = (w0 + w1) / 2;
    const p0 = pts[i]!;
    const p1 = pts[i + 1]!;
    const mid = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 };
    ctx.beginPath();
    if (i === 0) {
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(mid.x, mid.y);
    } else {
      const prev = pts[i - 1]!;
      const prevMid = { x: (prev.x + p0.x) / 2, y: (prev.y + p0.y) / 2 };
      ctx.moveTo(prevMid.x, prevMid.y);
      ctx.quadraticCurveTo(p0.x, p0.y, mid.x, mid.y);
    }
    ctx.stroke();
  }
  const last = pts[pts.length - 1]!;
  const prev = pts[pts.length - 2]!;
  const prevMid = { x: (prev.x + last.x) / 2, y: (prev.y + last.y) / 2 };
  ctx.lineWidth = tailWidth;
  ctx.beginPath();
  ctx.moveTo(prevMid.x, prevMid.y);
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  snap: WaveSnapshot,
  camX: number,
  camY: number,
  scale: number,
  viewH: number,
  trail: { x: number; y: number }[],
) {
  // trail is oldest → newest. Walk back from head; stop at any gap (crash/restart).
  const maxSeg2 = 2.2 * 2.2;
  const contiguous: { x: number; y: number }[] = [];
  let refX = snap.x;
  let refY = snap.y;
  for (let i = trail.length - 1; i >= 0; i--) {
    const t = trail[i]!;
    const dx = t.x - refX;
    const dy = t.y - refY;
    if (dx * dx + dy * dy > maxSeg2) break;
    contiguous.push(t);
    refX = t.x;
    refY = t.y;
  }

  // Head first, then older trail (tapered rope like Snake Arena)
  const ordered = [{ x: snap.x, y: snap.y }, ...contiguous];
  const pts = ordered.map((t) => {
    const p = worldToScreen(t.x, t.y, camX, camY, scale, viewH);
    return { x: p.sx, y: p.sy };
  });

  // No rope on death or empty trail (fresh spawn)
  const drawRope = pts.length >= 2 && snap.status === "playing";

  const alive = snap.status !== "dead";
  const alpha = alive ? 1 : 0.4;
  const headW = PLAYER_SIZE * 1.15 * scale;
  const tailW = PLAYER_SIZE * 0.2 * scale;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (drawRope) {
    // Soft glow under body (snake style)
    ctx.strokeStyle = PLAYER;
    ctx.shadowColor = PLAYER;
    ctx.shadowBlur = 16 * Math.min(scale, 2.2);
    ctx.globalAlpha = alpha * 0.4;
    strokeTapered(ctx, pts, headW * 1.15, tailW * 1.1);

    // Core body
    ctx.shadowBlur = 0;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = PLAYER;
    strokeTapered(ctx, pts, headW, tailW);

    // Bright core highlight
    ctx.globalAlpha = alpha * 0.55;
    ctx.strokeStyle = "#fff8e8";
    strokeTapered(ctx, pts, headW * 0.38, tailW * 0.35);
  }

  // Arrow / diamond head — no radial circle blob
  const p = worldToScreen(snap.x, snap.y, camX, camY, scale, viewH);
  const half = (PLAYER_SIZE * 0.55) * scale;
  // Canvas y is down; holding flies up-right → rotate for nose direction
  const angle = snap.holding ? -Math.PI / 4 : Math.PI / 4;

  ctx.globalAlpha = alpha;
  ctx.shadowColor = PLAYER;
  ctx.shadowBlur = 12;
  ctx.translate(p.sx, p.sy);
  ctx.rotate(angle);

  // Chevrons / arrow body (sharp, not a ball)
  ctx.beginPath();
  ctx.moveTo(half * 1.15, 0);
  ctx.lineTo(-half * 0.35, half * 0.72);
  ctx.lineTo(-half * 0.05, 0);
  ctx.lineTo(-half * 0.35, -half * 0.72);
  ctx.closePath();
  ctx.fillStyle = PLAYER;
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 248, 240, 0.65)";
  ctx.lineWidth = 1.25;
  ctx.shadowBlur = 0;
  ctx.stroke();

  // Gold tip edge
  ctx.beginPath();
  ctx.moveTo(half * 1.15, 0);
  ctx.lineTo(half * 0.15, half * 0.28);
  ctx.lineTo(half * 0.15, -half * 0.28);
  ctx.closePath();
  ctx.fillStyle = "#FFE9A8";
  ctx.fill();

  ctx.restore();

  // Death pulse ring (only on crash — intentional, not always-on circle)
  if (snap.status === "dead") {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = "#E85D75";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, half * 2.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawWave(
  ctx: CanvasRenderingContext2D,
  snap: WaveSnapshot,
  viewW: number,
  viewH: number,
  trail: { x: number; y: number }[],
) {
  const bg = ctx.createLinearGradient(0, 0, 0, viewH);
  bg.addColorStop(0, FLOOR_TOP);
  bg.addColorStop(0.55, "#241128");
  bg.addColorStop(1, VOID);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, viewW, viewH);

  const { camX, camY, scale } = cameraFor(snap, viewW, viewH);

  drawZones(ctx, snap, camX, camY, scale, viewH);
  drawGrid(ctx, camX, camY, scale, viewW, viewH);

  const minX = camX - 2;
  const maxX = camX + viewW / scale + 2;
  for (const s of snap.solids) {
    if (s.x + s.w < minX || s.x > maxX) continue;
    drawSolid(ctx, s.x, s.y, s.w, s.h, camX, camY, scale, viewH);
  }

  for (const sp of snap.spikes) {
    if (sp.x + sp.halfW < minX || sp.x - sp.halfW > maxX) continue;
    drawSpike(ctx, sp, camX, camY, scale, viewH);
  }

  drawFinish(ctx, snap.length, camX, camY, scale, viewH);
  drawPlayer(ctx, snap, camX, camY, scale, viewH, trail);

  const vig = ctx.createRadialGradient(
    viewW * 0.5,
    viewH * 0.5,
    viewH * 0.25,
    viewW * 0.5,
    viewH * 0.5,
    viewH * 0.85,
  );
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(26, 15, 31, 0.55)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, viewW, viewH);
}
