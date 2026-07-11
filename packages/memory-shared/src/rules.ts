import {
  CARD_COUNT,
  GRID_COLS,
  MISMATCH_MS,
  PAIR_COUNT,
  SYMBOLS,
  type SymbolId,
} from "./constants";
import type { MemoryCard, MemoryPlayer, MemorySnapshot, MemoryState } from "./types";

export function createLobbyState(): MemoryState {
  return {
    status: "lobby",
    cards: [],
    players: [],
    currentPlayerId: null,
    flipped: [],
    pendingDown: [],
    winnerId: null,
    draw: false,
    lastEvent: null,
    moveCount: 0,
  };
}

function shuffle<T>(arr: T[], random: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export function buildDeck(random: () => number = Math.random): MemoryCard[] {
  const picks = SYMBOLS.slice(0, PAIR_COUNT);
  const raw: { symbolId: SymbolId }[] = [];
  for (const s of picks) {
    raw.push({ symbolId: s.id }, { symbolId: s.id });
  }
  const shuffled = shuffle(raw, random);
  return shuffled.map((c, i) => ({
    id: `c${i}`,
    symbolId: c.symbolId,
    faceUp: false,
    matched: false,
  }));
}

export function beginMatch(state: MemoryState, players: MemoryPlayer[], random?: () => number): void {
  state.status = "playing";
  state.cards = buildDeck(random);
  state.players = players.map((p) => ({ ...p, score: 0 }));
  state.currentPlayerId = players[0]?.id ?? null;
  state.flipped = [];
  state.pendingDown = [];
  state.winnerId = null;
  state.draw = false;
  state.moveCount = 0;
  const first = players[0]?.name ?? "Player";
  state.lastEvent = `${first} goes first — flip two cards`;
}

function matchedPairCount(state: MemoryState): number {
  return state.cards.filter((c) => c.matched).length / 2;
}

function finishIfDone(state: MemoryState): void {
  if (matchedPairCount(state) < PAIR_COUNT) return;
  state.status = "finished";
  state.flipped = [];
  state.pendingDown = [];
  const sorted = [...state.players].sort((a, b) => b.score - a.score);
  const top = sorted[0];
  const second = sorted[1];
  if (!top) {
    state.draw = true;
    state.lastEvent = "Game over";
    return;
  }
  if (second && top.score === second.score) {
    state.draw = true;
    state.winnerId = null;
    state.lastEvent = `Draw — ${top.score} pairs each`;
  } else {
    state.draw = false;
    state.winnerId = top.id;
    state.lastEvent = `${top.name} wins with ${top.score} pairs!`;
  }
}

function nextPlayerId(state: MemoryState): string | null {
  if (state.players.length === 0) return null;
  const idx = state.players.findIndex((p) => p.id === state.currentPlayerId);
  const next = state.players[(idx + 1) % state.players.length];
  return next?.id ?? state.players[0]!.id;
}

/**
 * Flip a card. On second flip of a mismatch, status becomes "resolving"
 * — caller must wait MISMATCH_MS then call resolveMismatch().
 */
export function flipCard(
  state: MemoryState,
  playerId: string,
  index: number,
): { ok: boolean; error?: string; needsResolve?: boolean } {
  if (state.status === "resolving") {
    return { ok: false, error: "Wait for cards to flip back" };
  }
  if (state.status !== "playing") return { ok: false, error: "Not playing" };
  if (state.currentPlayerId !== playerId) return { ok: false, error: "Not your turn" };
  if (!Number.isInteger(index) || index < 0 || index >= state.cards.length) {
    return { ok: false, error: "Invalid card" };
  }
  const card = state.cards[index]!;
  if (card.matched) return { ok: false, error: "Already matched" };
  if (card.faceUp) return { ok: false, error: "Already face up" };
  if (state.flipped.length >= 2) return { ok: false, error: "Wait" };

  card.faceUp = true;
  state.flipped.push(index);
  state.moveCount += 1;

  const player = state.players.find((p) => p.id === playerId);
  const pname = player?.name ?? "Player";

  if (state.flipped.length === 1) {
    state.lastEvent = `${pname} flipped a card`;
    return { ok: true };
  }

  // Second card
  const [i0, i1] = state.flipped;
  const a = state.cards[i0!]!;
  const b = state.cards[i1!]!;

  if (a.symbolId === b.symbolId) {
    a.matched = true;
    b.matched = true;
    a.faceUp = true;
    b.faceUp = true;
    if (player) player.score += 1;
    state.flipped = [];
    state.lastEvent = `${pname} matched a pair! (+1)`;
    finishIfDone(state);
    // Same player goes again if not finished
    return { ok: true };
  }

  // Mismatch — resolve after delay
  state.status = "resolving";
  state.pendingDown = [i0!, i1!];
  state.flipped = [];
  state.lastEvent = `${pname} — no match`;
  return { ok: true, needsResolve: true };
}

/** Flip mismatched cards face-down and pass the turn. */
export function resolveMismatch(state: MemoryState): void {
  if (state.status !== "resolving") return;
  for (const i of state.pendingDown) {
    const c = state.cards[i];
    if (c && !c.matched) c.faceUp = false;
  }
  state.pendingDown = [];
  state.currentPlayerId = nextPlayerId(state);
  state.status = "playing";
  const next = state.players.find((p) => p.id === state.currentPlayerId);
  state.lastEvent = `${next?.name ?? "Next"}'s turn`;
}

export function toSnapshot(state: MemoryState): MemorySnapshot {
  return {
    status: state.status,
    cards: state.cards.map((c) => ({ ...c })),
    players: state.players.map((p) => ({ ...p })),
    currentPlayerId: state.currentPlayerId,
    flipped: [...state.flipped],
    pendingDown: [...state.pendingDown],
    winnerId: state.winnerId,
    draw: state.draw,
    lastEvent: state.lastEvent,
    moveCount: state.moveCount,
    pairCount: matchedPairCount(state),
    totalPairs: PAIR_COUNT,
  };
}

export { GRID_COLS, MISMATCH_MS, PAIR_COUNT, CARD_COUNT };
