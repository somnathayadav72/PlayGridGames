/** Grid Tac Toe */

export const COLORS = {
  bg: "#1A0F1F",
  grid: "rgba(255, 233, 168, 0.28)",
  x: "#5FD9C6",
  o: "#E85D75",
  winLine: "#FFE9A8",
  cell: "rgba(255,255,255,0.06)",
  cellHover: "rgba(255,233,168,0.12)",
  text: "#FFF8F0",
} as const;

export const BOARD_SIZE = 9;
export const MAX_PLAYERS = 2;
export const MIN_PLAYERS = 2;

export const ROOM_CODE_LENGTH = 5;
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Winning index triples */
export const WIN_LINES: readonly [number, number, number][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
] as const;
