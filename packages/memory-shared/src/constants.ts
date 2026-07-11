export const ROOM_CODE_LENGTH = 5;
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const MAX_PLAYERS = 2;
export const MIN_PLAYERS_TO_START = 2;

/** 4×4 board — 8 pairs */
export const GRID_COLS = 4;
export const GRID_ROWS = 4;
export const PAIR_COUNT = 8;
export const CARD_COUNT = PAIR_COUNT * 2;

/** How long mismatched cards stay face-up (ms, client/server timer). */
export const MISMATCH_MS = 850;
/** Bot thinking delay range (ms). */
export const BOT_DELAY_MS = 520;

/** Face symbols — dusk palette accents */
export const SYMBOLS = [
  { id: "star", emoji: "★", color: "#FFE9A8", label: "Star" },
  { id: "moon", emoji: "☾", color: "#8E7DE3", label: "Moon" },
  { id: "gem", emoji: "◆", color: "#5FD9C6", label: "Gem" },
  { id: "flame", emoji: "▲", color: "#F2A65A", label: "Flame" },
  { id: "heart", emoji: "♥", color: "#E85D75", label: "Heart" },
  { id: "bolt", emoji: "⚡", color: "#4EC6F0", label: "Bolt" },
  { id: "leaf", emoji: "✿", color: "#7CB342", label: "Bloom" },
  { id: "crown", emoji: "♛", color: "#F2A65A", label: "Crown" },
] as const;

export type SymbolId = (typeof SYMBOLS)[number]["id"];

export function symbolMeta(id: string) {
  return SYMBOLS.find((s) => s.id === id) ?? SYMBOLS[0]!;
}
