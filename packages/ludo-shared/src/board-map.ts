/**
 * Classic 15×15 Ludo layout (matches standard board geometry).
 * Track cells {r,c}, clockwise, index 0 = seat 0 entry.
 * Seats: 0 TL, 1 TR, 2 BR, 3 BL (cosmetic colors chosen in lobby).
 *
 * Safe squares (classic):
 * - 4 starting squares (arrows)
 * - 4 star squares, each 8 steps after a start on the shared track
 *   → track indices {0,8,13,21,26,34,39,47}
 */

export type Cell = { r: number; c: number };

/** 52 main-track cells, clockwise from seat-0 entry */
export const TRACK: Cell[] = [
  // seat 0 entry (TL base bottom → right)
  { r: 6, c: 1 },
  { r: 6, c: 2 },
  { r: 6, c: 3 },
  { r: 6, c: 4 },
  { r: 6, c: 5 },
  // up outer left of TR home column (col 6)
  { r: 5, c: 6 },
  { r: 4, c: 6 },
  { r: 3, c: 6 },
  { r: 2, c: 6 }, // ★ star (start0 + 8)
  { r: 1, c: 6 },
  { r: 0, c: 6 },
  // top edge
  { r: 0, c: 7 },
  { r: 0, c: 8 },
  // seat 1 entry (TR base left → down)
  { r: 1, c: 8 },
  { r: 2, c: 8 },
  { r: 3, c: 8 },
  { r: 4, c: 8 },
  { r: 5, c: 8 },
  // right outer bottom of TR base
  { r: 6, c: 9 },
  { r: 6, c: 10 },
  { r: 6, c: 11 },
  { r: 6, c: 12 }, // ★ star (start1 + 8)
  { r: 6, c: 13 },
  { r: 6, c: 14 },
  // right edge
  { r: 7, c: 14 },
  { r: 8, c: 14 },
  // seat 2 entry (BR base top → left)
  { r: 8, c: 13 },
  { r: 8, c: 12 },
  { r: 8, c: 11 },
  { r: 8, c: 10 },
  { r: 8, c: 9 },
  // down outer right of BL path (col 8)
  { r: 9, c: 8 },
  { r: 10, c: 8 },
  { r: 11, c: 8 },
  { r: 12, c: 8 }, // ★ star (start2 + 8)
  { r: 13, c: 8 },
  { r: 14, c: 8 },
  // bottom edge
  { r: 14, c: 7 },
  { r: 14, c: 6 },
  // seat 3 entry (BL base right → up)
  { r: 13, c: 6 },
  { r: 12, c: 6 },
  { r: 11, c: 6 },
  { r: 10, c: 6 },
  { r: 9, c: 6 },
  // left outer top of BL base
  { r: 8, c: 5 },
  { r: 8, c: 4 },
  { r: 8, c: 3 },
  { r: 8, c: 2 }, // ★ star (start3 + 8)
  { r: 8, c: 1 },
  { r: 8, c: 0 },
  // left edge
  { r: 7, c: 0 },
  { r: 6, c: 0 },
];

if (TRACK.length !== 52) {
  throw new Error(`TRACK must be 52 cells, got ${TRACK.length}`);
}

/** Entry track index for each seat (start square when leaving base) */
export const SEAT_ENTRY: readonly number[] = [0, 13, 26, 39];

/**
 * Classic safe cells: each start + star 8 steps after each start.
 * Visual map matches standard Ludo (arrows + ★ on each arm).
 */
export const SAFE_TRACK_INDICES: ReadonlySet<number> = new Set([
  // starts
  0, 13, 26, 39,
  // stars (entry + 8)
  8, 21, 34, 47,
]);

/** Start squares only (colored arrow cells) */
export const START_TRACK_INDICES: ReadonlySet<number> = new Set(SEAT_ENTRY);

/** Mid-track star squares only (not starts) */
export const STAR_TRACK_INDICES: ReadonlySet<number> = new Set([8, 21, 34, 47]);

/** Home column cells seat → 6 cells toward center (index 0 = first home step) */
export const HOME_COLUMNS: Cell[][] = [
  // seat 0: right along row 7 toward center
  [
    { r: 7, c: 1 },
    { r: 7, c: 2 },
    { r: 7, c: 3 },
    { r: 7, c: 4 },
    { r: 7, c: 5 },
    { r: 7, c: 6 },
  ],
  // seat 1: down along col 7
  [
    { r: 1, c: 7 },
    { r: 2, c: 7 },
    { r: 3, c: 7 },
    { r: 4, c: 7 },
    { r: 5, c: 7 },
    { r: 6, c: 7 },
  ],
  // seat 2: left along row 7
  [
    { r: 7, c: 13 },
    { r: 7, c: 12 },
    { r: 7, c: 11 },
    { r: 7, c: 10 },
    { r: 7, c: 9 },
    { r: 7, c: 8 },
  ],
  // seat 3: up along col 7
  [
    { r: 13, c: 7 },
    { r: 12, c: 7 },
    { r: 11, c: 7 },
    { r: 10, c: 7 },
    { r: 9, c: 7 },
    { r: 8, c: 7 },
  ],
];

export const CENTER: Cell = { r: 7, c: 7 };

/** Base yard 2×2 token slots inside each corner (visual) */
export const BASE_SLOTS: Cell[][] = [
  // seat 0 top-left
  [
    { r: 2, c: 2 },
    { r: 2, c: 3 },
    { r: 3, c: 2 },
    { r: 3, c: 3 },
  ],
  // seat 1 top-right
  [
    { r: 2, c: 11 },
    { r: 2, c: 12 },
    { r: 3, c: 11 },
    { r: 3, c: 12 },
  ],
  // seat 2 bottom-right
  [
    { r: 11, c: 11 },
    { r: 11, c: 12 },
    { r: 12, c: 11 },
    { r: 12, c: 12 },
  ],
  // seat 3 bottom-left
  [
    { r: 11, c: 2 },
    { r: 11, c: 3 },
    { r: 12, c: 2 },
    { r: 12, c: 3 },
  ],
];

/** Base region rectangles for painting [r0,c0,r1,c1] inclusive */
export const BASE_REGIONS = [
  { r0: 0, c0: 0, r1: 5, c1: 5 },
  { r0: 0, c0: 9, r1: 5, c1: 14 },
  { r0: 9, c0: 9, r1: 14, c1: 14 },
  { r0: 9, c0: 0, r1: 14, c1: 5 },
] as const;

export function isSafeTrack(trackIndex: number): boolean {
  return SAFE_TRACK_INDICES.has(trackIndex);
}

export function isStartTrack(trackIndex: number): boolean {
  return START_TRACK_INDICES.has(trackIndex);
}

export function isStarTrack(trackIndex: number): boolean {
  return STAR_TRACK_INDICES.has(trackIndex);
}

/** Which seat owns this start index (0–3), or -1 */
export function seatForStartIndex(trackIndex: number): number {
  return SEAT_ENTRY.indexOf(trackIndex as 0 | 13 | 26 | 39);
}

/**
 * Absolute board track cell for a seat given progress from entry (0..50).
 * Progress does not wrap past home — callers must enter home instead.
 */
export function trackIndexForSeat(seatIndex: number, stepsFromEntry: number): number {
  const entry = SEAT_ENTRY[seatIndex] ?? 0;
  const p = Math.max(0, Math.min(50, Math.floor(stepsFromEntry)));
  return (entry + p) % 52;
}

export function cellKey(r: number, c: number): string {
  return `${r},${c}`;
}
