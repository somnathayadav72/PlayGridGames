"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BASE_REGIONS,
  CENTER,
  COLOR_HEX,
  HOME_COLUMNS,
  SEAT_ENTRY,
  STAR_TRACK_INDICES,
  START_TRACK_INDICES,
  TRACK,
  type ColorId,
  type LegalMove,
  type LudoPlayer,
  type Token,
} from "@game-arena/ludo-shared";
import { pathStepToCell, tokenStaticCell, type RC } from "@/games/ludo/lib/pathCells";

const N = 15;
const CELL = 28;
const PAD = 12;
const SIZE = N * CELL + PAD * 2;

export type TokenAnim = {
  tokenId: string;
  seatIndex: number;
  tokenIndex: number;
  path: string[];
  color: string;
};

type Props = {
  players: LudoPlayer[];
  legalMoves?: LegalMove[];
  selectedTokenId?: string | null;
  onTokenClick?: (tokenId: string) => void;
  youId?: string | null;
  anim?: TokenAnim | null;
  onAnimEnd?: () => void;
};

function cellCenter(cell: RC | null | undefined, stackIndex = 0): { x: number; y: number } | null {
  if (!cell || !Number.isFinite(cell.r) || !Number.isFinite(cell.c)) return null;
  const ox = (stackIndex % 2) * 5 - 2;
  const oy = Math.floor(stackIndex / 2) * 5 - 2;
  return {
    x: PAD + cell.c * CELL + CELL / 2 + ox,
    y: PAD + cell.r * CELL + CELL / 2 + oy,
  };
}

/** Arrow on start squares — seat 0→right, 1→down, 2→left, 3→up */
function startArrowPoints(cx: number, cy: number, seat: number): string {
  const s = 6;
  if (seat === 0) {
    // →
    return `${cx - s},${cy - s * 0.7} ${cx + s},${cy} ${cx - s},${cy + s * 0.7}`;
  }
  if (seat === 1) {
    // ↓
    return `${cx - s * 0.7},${cy - s} ${cx + s * 0.7},${cy - s} ${cx},${cy + s}`;
  }
  if (seat === 2) {
    // ←
    return `${cx + s},${cy - s * 0.7} ${cx - s},${cy} ${cx + s},${cy + s * 0.7}`;
  }
  // ↑
  return `${cx - s * 0.7},${cy + s} ${cx + s * 0.7},${cy + s} ${cx},${cy - s}`;
}

function tokenCell(player: LudoPlayer, token: Token): RC | null {
  return tokenStaticCell(player, token.id);
}

export function LudoBoard({
  players,
  legalMoves = [],
  selectedTokenId,
  onTokenClick,
  youId,
  anim,
  onAnimEnd,
}: Props) {
  const legalTokenIds = useMemo(
    () => new Set(legalMoves.map((m) => m.tokenId)),
    [legalMoves],
  );

  const [animPos, setAnimPos] = useState<{ x: number; y: number } | null>(null);
  const animRef = useRef<number>(0);

  useEffect(() => {
    if (!anim || !anim.path?.length) {
      setAnimPos(null);
      return;
    }
    const cells: RC[] = [];
    for (const step of anim.path) {
      if (typeof step !== "string") continue;
      const c = pathStepToCell(step, anim.seatIndex, anim.tokenIndex);
      if (c) cells.push(c);
    }
    // Deduplicate consecutive identical cells (path noise)
    const unique: RC[] = [];
    for (const c of cells) {
      const prev = unique[unique.length - 1];
      if (!prev || prev.r !== c.r || prev.c !== c.c) unique.push(c);
    }

    if (unique.length < 2) {
      // Nothing to animate — still complete so game state advances
      setAnimPos(null);
      onAnimEnd?.();
      return;
    }

    // Place immediately on first cell so we never flash the final static token
    const startPt = cellCenter(unique[0]);
    if (startPt) setAnimPos(startPt);

    const stepMs = 140;
    const total = Math.max(1, (unique.length - 1) * stepMs);
    const t0 = performance.now();
    let cancelled = false;
    cancelAnimationFrame(animRef.current);

    const tick = (now: number) => {
      if (cancelled) return;
      const t = Math.min(1, (now - t0) / total);
      const maxI = unique.length - 2;
      const f = t * (unique.length - 1);
      const i = Math.max(0, Math.min(maxI, Math.floor(f)));
      const local = Math.min(1, Math.max(0, f - i));
      const a = cellCenter(unique[i]);
      const b = cellCenter(unique[i + 1] ?? unique[i]);
      if (!a || !b) {
        setAnimPos(null);
        onAnimEnd?.();
        return;
      }
      // easeOutCubic
      const e = 1 - Math.pow(1 - local, 3);
      setAnimPos({
        x: a.x + (b.x - a.x) * e,
        y: a.y + (b.y - a.y) * e,
      });
      if (t < 1) {
        animRef.current = requestAnimationFrame(tick);
      } else {
        setAnimPos(null);
        onAnimEnd?.();
      }
    };
    animRef.current = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(animRef.current);
    };
  }, [anim, onAnimEnd]);

  const seatColor = (seatIndex: number): string => {
    const p = players.find((x) => x.seatIndex === seatIndex);
    return p ? COLOR_HEX[p.colorId as ColorId] : "rgba(255,255,255,0.12)";
  };

  // Destination ghost for selected legal move
  const selectedMove = legalMoves.find((m) => m.tokenId === selectedTokenId);
  const destCell = useMemo(() => {
    if (!selectedMove) return null;
    const last = selectedMove.path[selectedMove.path.length - 1];
    if (!last) return null;
    const player = players.find((p) => p.tokens.some((t) => t.id === selectedMove.tokenId));
    if (!player) return null;
    const token = player.tokens.find((t) => t.id === selectedMove.tokenId);
    return pathStepToCell(last, player.seatIndex, token?.index ?? 0);
  }, [selectedMove, players]);

  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      className="h-auto w-full max-h-full max-w-full object-contain drop-shadow-[0_12px_40px_rgba(0,0,0,0.35)]"
      role="img"
      aria-label="Ludo board"
    >
      <defs>
        <filter id="pawnShadow" x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx="0" dy="2" stdDeviation="1.8" floodOpacity="0.4" />
        </filter>
        <filter id="glowGold" x="-80%" y="-80%" width="260%" height="260%">
          <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor="#FFE9A8" floodOpacity="0.9" />
        </filter>
      </defs>

      <rect
        x={0}
        y={0}
        width={SIZE}
        height={SIZE}
        rx={20}
        fill="rgba(255,255,255,0.06)"
        stroke="rgba(255,255,255,0.12)"
      />

      {BASE_REGIONS.map((reg, i) => {
        const x = PAD + reg.c0 * CELL;
        const y = PAD + reg.r0 * CELL;
        const w = (reg.c1 - reg.c0 + 1) * CELL;
        const h = (reg.r1 - reg.r0 + 1) * CELL;
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width={w}
            height={h}
            rx={10}
            fill={seatColor(i)}
            fillOpacity={0.35}
            stroke={seatColor(i)}
            strokeOpacity={0.5}
          />
        );
      })}

      {TRACK.map((cell, i) => {
        const x = PAD + cell.c * CELL;
        const y = PAD + cell.r * CELL;
        const isStart = START_TRACK_INDICES.has(i);
        const isStar = STAR_TRACK_INDICES.has(i);
        const startSeat = SEAT_ENTRY.indexOf(i as 0 | 13 | 26 | 39);
        const startTint =
          startSeat >= 0 ? seatColor(startSeat) : undefined;
        const cx = x + CELL / 2;
        const cy = y + CELL / 2;
        return (
          <g key={`t${i}`}>
            <rect
              x={x + 1}
              y={y + 1}
              width={CELL - 2}
              height={CELL - 2}
              rx={4}
              fill={isStart && startTint ? startTint : "#F4EDE4"}
              fillOpacity={isStart ? 0.55 : 0.92}
              stroke="rgba(0,0,0,0.08)"
            />
            {/* Classic ★ on mid-track safe cells (not the start arrows) */}
            {isStar && (
              <text
                x={cx}
                y={cy + 1}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={14}
                fill="#C9A227"
                stroke="#8a7010"
                strokeWidth={0.3}
              >
                ★
              </text>
            )}
            {/* Start cells: small arrow like classic boards */}
            {isStart && startSeat >= 0 && (
              <polygon
                points={startArrowPoints(cx, cy, startSeat)}
                fill="#fff8f0"
                stroke="rgba(0,0,0,0.2)"
                strokeWidth={0.6}
                opacity={0.95}
              />
            )}
          </g>
        );
      })}

      {HOME_COLUMNS.map((col, seat) =>
        col.map((cell, hi) => {
          const x = PAD + cell.c * CELL;
          const y = PAD + cell.r * CELL;
          return (
            <rect
              key={`h${seat}-${hi}`}
              x={x + 1}
              y={y + 1}
              width={CELL - 2}
              height={CELL - 2}
              rx={4}
              fill={seatColor(seat)}
              fillOpacity={0.55}
              stroke="rgba(255,255,255,0.2)"
            />
          );
        }),
      )}

      <rect
        x={PAD + CENTER.c * CELL + 1}
        y={PAD + CENTER.r * CELL + 1}
        width={CELL - 2}
        height={CELL - 2}
        rx={6}
        fill="#FFE9A8"
        fillOpacity={0.85}
      />

      {/* Destination marker when a piece is selected */}
      {destCell && (
        <rect
          x={PAD + destCell.c * CELL + 3}
          y={PAD + destCell.r * CELL + 3}
          width={CELL - 6}
          height={CELL - 6}
          rx={5}
          fill="none"
          stroke="#FFE9A8"
          strokeWidth={2.5}
          strokeDasharray="4 3"
          opacity={0.95}
        >
          <animate attributeName="opacity" values="0.5;1;0.5" dur="1s" repeatCount="indefinite" />
        </rect>
      )}

      {/* Path preview dots for selected move */}
      {selectedMove?.path.slice(1).map((step, i) => {
        const player = players.find((p) => p.tokens.some((t) => t.id === selectedMove.tokenId));
        if (!player) return null;
        const token = player.tokens.find((t) => t.id === selectedMove.tokenId);
        const cell = pathStepToCell(step, player.seatIndex, token?.index ?? 0);
        if (!cell) return null;
        const pt = cellCenter(cell);
        if (!pt) return null;
        return (
          <circle
            key={`path-${i}`}
            cx={pt.x}
            cy={pt.y}
            r={3}
            fill="#FFE9A8"
            opacity={0.35 + (i / selectedMove.path.length) * 0.5}
          />
        );
      })}

      {players.flatMap((p) =>
        p.tokens.map((t) => {
          // Hide static token for the whole animation (not only once animPos exists),
          // otherwise one frame flashes the final cell before the path tween starts.
          if (anim?.tokenId === t.id) return null;
          const cell = tokenCell(p, t);
          if (!cell) return null;
          const same = players
            .flatMap((op) =>
              op.tokens
                .filter((ot) => {
                  if (anim?.tokenId === ot.id) return false;
                  const c = tokenCell(op, ot);
                  return c && c.r === cell.r && c.c === cell.c;
                })
                .map((ot) => ot.id),
            )
            .indexOf(t.id);
          const pt = cellCenter(cell, Math.max(0, same));
          if (!pt) return null;
          const { x: cx, y: cy } = pt;
          const legal = legalTokenIds.has(t.id);
          const selected = selectedTokenId === t.id;
          const color = COLOR_HEX[p.colorId as ColorId];
          const mine = p.id === youId;
          const dimOthers = legalTokenIds.size > 0 && !legal;

          return (
            <g
              key={t.id}
              className={legal ? "cursor-pointer" : "cursor-default"}
              onClick={() => legal && onTokenClick?.(t.id)}
              opacity={t.state === "finished" ? 0.85 : dimOthers ? 0.38 : 1}
              style={{ transition: "opacity 200ms ease" }}
            >
              {legal && (
                <>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={selected ? 16 : 14}
                    fill="none"
                    stroke={selected ? "#fff" : "#FFE9A8"}
                    strokeWidth={selected ? 3 : 2.5}
                    filter="url(#glowGold)"
                  >
                    {!selected && (
                      <animate
                        attributeName="r"
                        values="12;15;12"
                        dur="1s"
                        repeatCount="indefinite"
                      />
                    )}
                  </circle>
                  {/* choice number badge */}
                  <circle
                    cx={cx + 10}
                    cy={cy - 10}
                    r={8}
                    fill="#FFE9A8"
                    stroke="#3B1F3D"
                    strokeWidth={1}
                  />
                  <text
                    x={cx + 10}
                    y={cy - 9}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize={9}
                    fontWeight={700}
                    fill="#3B1F3D"
                  >
                    {[...legalTokenIds].indexOf(t.id) + 1}
                  </text>
                </>
              )}
              <circle
                cx={cx}
                cy={cy}
                r={selected ? 11 : 9.5}
                fill={color}
                filter="url(#pawnShadow)"
                stroke={selected ? "#fff" : mine ? "rgba(255,255,255,0.85)" : "rgba(0,0,0,0.25)"}
                strokeWidth={selected ? 2.5 : mine ? 2 : 1}
              />
              <circle cx={cx - 2.5} cy={cy - 2.5} r={3} fill="rgba(255,255,255,0.5)" />
            </g>
          );
        }),
      )}

      {/* Moving token on top */}
      {anim && animPos && (
        <g>
          <circle
            cx={animPos.x}
            cy={animPos.y}
            r={12}
            fill="none"
            stroke="#FFE9A8"
            strokeWidth={2}
            opacity={0.7}
          />
          <circle
            cx={animPos.x}
            cy={animPos.y}
            r={10}
            fill={anim.color}
            filter="url(#pawnShadow)"
            stroke="#fff"
            strokeWidth={2}
          />
          <circle
            cx={animPos.x - 2.5}
            cy={animPos.y - 2.5}
            r={3}
            fill="rgba(255,255,255,0.5)"
          />
        </g>
      )}
    </svg>
  );
}

