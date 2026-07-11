import type { SymbolId } from "./constants";

export type MemoryStatus = "lobby" | "playing" | "resolving" | "finished";

export type MemoryCard = {
  /** Unique card instance id */
  id: string;
  symbolId: SymbolId;
  faceUp: boolean;
  matched: boolean;
};

export type MemoryPlayer = {
  id: string;
  name: string;
  score: number;
  connected: boolean;
};

export type MemoryState = {
  status: MemoryStatus;
  cards: MemoryCard[];
  players: MemoryPlayer[];
  /** Whose turn (player id) */
  currentPlayerId: string | null;
  /** Indices currently face-up and not yet resolved (0–2) */
  flipped: number[];
  /** After mismatch, indices waiting to flip down */
  pendingDown: number[];
  winnerId: string | null;
  draw: boolean;
  lastEvent: string | null;
  /** Moves this game (for UI) */
  moveCount: number;
};

export type MemorySnapshot = {
  status: MemoryStatus;
  cards: MemoryCard[];
  players: MemoryPlayer[];
  currentPlayerId: string | null;
  flipped: number[];
  pendingDown: number[];
  winnerId: string | null;
  draw: boolean;
  lastEvent: string | null;
  moveCount: number;
  pairCount: number;
  totalPairs: number;
};

export type RoomPublicState = {
  code: string;
  hostId: string;
  youId: string;
  status: MemoryStatus;
  players: { id: string; name: string; score: number; connected: boolean; you: boolean }[];
  minPlayersToStart: number;
  canStart: boolean;
};
