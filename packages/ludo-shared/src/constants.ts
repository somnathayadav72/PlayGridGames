/** Ludo Arena constants */

export const MAX_PLAYERS = 4;
export const MIN_PLAYERS = 2;
export const TOKENS_PER_PLAYER = 4;
export const TRACK_LENGTH = 52;

/**
 * Progress on main track after leaving base: 0 = start square, 50 = last square
 * before home column. Next step (progress 51+) enters home — never loops the track.
 */
export const TRACK_PROGRESS_MAX = 50; // inclusive last track cell (51 cells: 0..50)
export const HOME_COLUMN_LENGTH = 6; // home cells 0..5; then exact roll to finish

export const BOARD_SIZE = 15;
export const TURN_TIMEOUT_MS = 20_000;
export const ROOM_CODE_LENGTH = 5;
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** 6 selectable cosmetic colors — players pick unique ones */
export const COLOR_OPTIONS = [
  { id: "coral", hex: "#E85D75", label: "Coral" },
  { id: "teal", hex: "#5FD9C6", label: "Teal" },
  { id: "amber", hex: "#F2A65A", label: "Amber" },
  { id: "violet", hex: "#8E7DE3", label: "Violet" },
  { id: "sky", hex: "#6EB5FF", label: "Sky" },
  { id: "lime", hex: "#A8E06C", label: "Lime" },
] as const;

export type ColorId = (typeof COLOR_OPTIONS)[number]["id"];

export const COLOR_HEX: Record<ColorId, string> = Object.fromEntries(
  COLOR_OPTIONS.map((c) => [c.id, c.hex]),
) as Record<ColorId, string>;

/** Board seat corners — geometry only (not cosmetic color) */
export const SEAT_LABELS = ["Red corner", "Green corner", "Yellow corner", "Blue corner"] as const;

export const DEFAULT_HOUSE_RULES = {
  enterOnOneOrSix: false,
  quickMode: false,
} as const;

export const CELL_FILL = "#F4EDE4";
export const STAR_GOLD = "#FFE9A8";
