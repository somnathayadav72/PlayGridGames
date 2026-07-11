import type { MemoryState } from "./types";

/** Bot memory: symbolId → card indices that have been seen face-up. */
export type BotMemory = Map<string, number[]>;

export function createBotMemory(): BotMemory {
  return new Map();
}

export function noteSeen(mem: BotMemory, index: number, symbolId: string): void {
  const list = mem.get(symbolId) ?? [];
  if (!list.includes(index)) list.push(index);
  mem.set(symbolId, list);
}

/** Learn from current board faces (matched or face-up). */
export function scanBoard(mem: BotMemory, state: MemoryState): void {
  state.cards.forEach((c, i) => {
    if (c.faceUp || c.matched) noteSeen(mem, i, c.symbolId);
  });
}

function unknownIndices(state: MemoryState): number[] {
  return state.cards
    .map((c, i) => (c.matched || c.faceUp ? -1 : i))
    .filter((i) => i >= 0);
}

function knownMatchPair(mem: BotMemory, state: MemoryState): [number, number] | null {
  for (const [sym, idxs] of mem) {
    const open = idxs.filter((i) => {
      const c = state.cards[i];
      return c && !c.matched;
    });
    // Need two distinct cards of this symbol still unmatched
    const unique = [...new Set(open)];
    if (unique.length >= 2) return [unique[0]!, unique[1]!];
    void sym;
  }
  return null;
}

/**
 * Pick one card index for the bot to flip.
 * Uses memory of seen cards; falls back to random unknown.
 */
export function pickBotFlip(state: MemoryState, mem: BotMemory, random = Math.random): number {
  scanBoard(mem, state);
  const faceUpIdx = state.cards.findIndex((c, i) => c.faceUp && !c.matched && !state.pendingDown.includes(i));
  // Actually flipped are faceUp - for first pick faceUp count among non-matched non-pending
  const currentlyUp = state.cards
    .map((c, i) => (c.faceUp && !c.matched ? i : -1))
    .filter((i) => i >= 0);

  if (currentlyUp.length === 0) {
    // First flip of turn: complete a known pair if possible
    const pair = knownMatchPair(mem, state);
    if (pair) return pair[0];
    const unk = unknownIndices(state);
    if (unk.length === 0) return 0;
    return unk[Math.floor(random() * unk.length)]!;
  }

  // Second flip: match the face-up card if we know its twin
  const up = currentlyUp[0]!;
  const upCard = state.cards[up]!;
  const known = mem.get(upCard.symbolId) ?? [];
  const twin = known.find((i) => i !== up && state.cards[i] && !state.cards[i]!.matched && !state.cards[i]!.faceUp);
  if (twin !== undefined) return twin;

  // Random unknown (not the one already up)
  const unk = unknownIndices(state).filter((i) => i !== up);
  if (unk.length === 0) {
    // Only leftovers
    const any = state.cards.map((c, i) => (!c.matched && !c.faceUp ? i : -1)).filter((i) => i >= 0);
    return any[0] ?? 0;
  }
  return unk[Math.floor(random() * unk.length)]!;
}
