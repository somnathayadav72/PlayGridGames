import type { LegalMove, LudoGameState, LudoPlayer } from "./types";

/**
 * Score a legal move for a simple Ludo bot (higher = better).
 * Prefers captures, finishing, entering home, leaving base, then progress.
 */
export function scoreLudoMove(
  state: LudoGameState,
  player: LudoPlayer,
  move: LegalMove,
): number {
  let score = 0;
  const token = player.tokens.find((t) => t.id === move.tokenId);
  const last = move.path[move.path.length - 1] ?? "";

  if (move.capturePlayerId) score += 120;
  if (last === "finish") score += 100;
  if (last.startsWith("home:")) score += 55;
  if (move.path[0]?.startsWith("base:")) score += 40;

  if (token?.state === "track") {
    score += token.pos * 1.5;
  }
  if (token?.state === "home") {
    score += 20 + token.pos * 8;
  }

  // Slight preference for finishing more tokens when close to win
  score += player.finishedCount * 5;

  // Tiny deterministic jitter so bots don't always pick the same token
  score += (token?.index ?? 0) * 0.1;

  void state;
  return score;
}

/** Pick the best legal move for the current bot player. */
export function pickLudoBotMove(state: LudoGameState, playerId: string): LegalMove | null {
  const player = state.players.find((p) => p.id === playerId);
  if (!player || state.legalMoves.length === 0) return null;

  let best = state.legalMoves[0]!;
  let bestScore = -Infinity;
  for (const m of state.legalMoves) {
    const s = scoreLudoMove(state, player, m);
    if (s > bestScore) {
      bestScore = s;
      best = m;
    }
  }
  return best;
}
