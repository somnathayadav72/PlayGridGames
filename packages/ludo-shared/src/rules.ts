import {
  HOME_COLUMN_LENGTH,
  TOKENS_PER_PLAYER,
  TRACK_PROGRESS_MAX,
  TRACK_LENGTH,
  type ColorId,
} from "./constants";
import { isSafeTrack, trackIndexForSeat } from "./board-map";
import type { HouseRules, LegalMove, LudoGameState, LudoPlayer, Token } from "./types";

export function createTokens(playerId: string): Token[] {
  return Array.from({ length: TOKENS_PER_PLAYER }, (_, index) => ({
    id: `${playerId}-${index}`,
    index,
    state: "base" as const,
    pos: 0,
  }));
}

export function createPlayer(
  id: string,
  name: string,
  seatIndex: number,
  colorId: ColorId,
): LudoPlayer {
  return {
    id,
    name,
    seatIndex,
    colorId,
    tokens: createTokens(id),
    connected: true,
    finishedCount: 0,
  };
}

export function tokensNeededToWin(rules: HouseRules): number {
  return rules.quickMode ? 2 : TOKENS_PER_PLAYER;
}

function canExitBase(dice: number, rules: HouseRules): boolean {
  return dice === 6 || (rules.enterOnOneOrSix && dice === 1);
}

type Occ = Map<string, { playerId: string; token: Token }[]>;

function occupancy(state: LudoGameState): Occ {
  const map: Occ = new Map();
  for (const p of state.players) {
    for (const t of p.tokens) {
      if (t.state === "track") {
        const abs = trackIndexForSeat(p.seatIndex, t.pos);
        const k = `t:${abs}`;
        const arr = map.get(k) ?? [];
        arr.push({ playerId: p.id, token: t });
        map.set(k, arr);
      }
    }
  }
  return map;
}

function hasOpponentBlock(occ: Occ, trackIndex: number, moverId: string): boolean {
  const stack = occ.get(`t:${trackIndex}`) ?? [];
  const counts = new Map<string, number>();
  for (const s of stack) {
    if (s.playerId === moverId) continue;
    counts.set(s.playerId, (counts.get(s.playerId) ?? 0) + 1);
  }
  for (const n of counts.values()) {
    if (n >= 2) return true;
  }
  return false;
}

function singleOpponentOn(
  occ: Occ,
  trackIndex: number,
  moverId: string,
): { playerId: string; tokenId: string } | null {
  const stack = (occ.get(`t:${trackIndex}`) ?? []).filter((s) => s.playerId !== moverId);
  if (stack.length !== 1) return null;
  const pid = stack[0]!.playerId;
  const all = (occ.get(`t:${trackIndex}`) ?? []).filter((s) => s.playerId === pid);
  if (all.length >= 2) return null;
  return { playerId: pid, tokenId: stack[0]!.token.id };
}

function canLandOnTrack(
  occ: Occ,
  trackIndex: number,
  moverId: string,
): { ok: boolean; capture?: { playerId: string; tokenId: string } } {
  if (hasOpponentBlock(occ, trackIndex, moverId)) return { ok: false };
  const cap = singleOpponentOn(occ, trackIndex, moverId);
  if (cap) {
    if (isSafeTrack(trackIndex)) return { ok: true };
    return { ok: true, capture: cap };
  }
  return { ok: true };
}

function canPassTrack(occ: Occ, trackIndex: number, moverId: string): boolean {
  return !hasOpponentBlock(occ, trackIndex, moverId);
}

/**
 * Legal moves. Track `token.pos` = progress from seat entry (0..50).
 * Never wraps past the start — excess steps go straight into the home column.
 */
export function getLegalMoves(state: LudoGameState, playerId: string, dice: number): LegalMove[] {
  const player = state.players.find((p) => p.id === playerId);
  if (!player || dice < 1 || dice > 6) return [];
  const occ = occupancy(state);
  const moves: LegalMove[] = [];
  const seat = player.seatIndex;

  for (const token of player.tokens) {
    if (token.state === "finished") continue;

    if (token.state === "base") {
      if (!canExitBase(dice, state.houseRules)) continue;
      const entryAbs = trackIndexForSeat(seat, 0);
      const land = canLandOnTrack(occ, entryAbs, player.id);
      if (!land.ok) continue;
      moves.push({
        tokenId: token.id,
        // progress meta so applyMove can set pos=0 without ambiguity
        path: [`base:${token.index}`, `track:${entryAbs}`],
        capturePlayerId: land.capture?.playerId,
        captureTokenId: land.capture?.tokenId,
        grantsExtraTurn: dice === 6 || !!land.capture,
      });
      continue;
    }

    if (token.state === "track") {
      const p = Math.max(0, Math.min(TRACK_PROGRESS_MAX, token.pos));
      const end = p + dice;

      // Entirely on outer track
      if (end <= TRACK_PROGRESS_MAX) {
        const path: string[] = [`track:${trackIndexForSeat(seat, p)}`];
        let ok = true;
        let capture: { playerId: string; tokenId: string } | undefined;

        for (let s = 1; s <= dice; s++) {
          const abs = trackIndexForSeat(seat, p + s);
          if (s < dice) {
            if (!canPassTrack(occ, abs, player.id)) {
              ok = false;
              break;
            }
            path.push(`track:${abs}`);
          } else {
            const land = canLandOnTrack(occ, abs, player.id);
            if (!land.ok) {
              ok = false;
              break;
            }
            path.push(`track:${abs}`);
            capture = land.capture;
          }
        }
        if (!ok) continue;
        moves.push({
          tokenId: token.id,
          path,
          capturePlayerId: capture?.playerId,
          captureTokenId: capture?.tokenId,
          grantsExtraTurn: dice === 6 || !!capture,
        });
        continue;
      }

      // Cross into home column (straight — never continue around the board)
      const trackSteps = TRACK_PROGRESS_MAX - p; // steps to last outer cell
      const homeSteps = dice - trackSteps; // ≥ 1
      if (homeSteps < 1 || homeSteps > HOME_COLUMN_LENGTH) continue;

      const path: string[] = [`track:${trackIndexForSeat(seat, p)}`];
      let ok = true;

      for (let s = 1; s <= trackSteps; s++) {
        const abs = trackIndexForSeat(seat, p + s);
        if (hasOpponentBlock(occ, abs, player.id)) {
          ok = false;
          break;
        }
        path.push(`track:${abs}`);
      }
      if (!ok) continue;

      for (let h = 0; h < homeSteps; h++) {
        path.push(`home:${h}`);
      }

      moves.push({
        tokenId: token.id,
        path,
        grantsExtraTurn: dice === 6,
      });
      continue;
    }

    if (token.state === "home") {
      const needToFinish = HOME_COLUMN_LENGTH - token.pos;
      if (dice > needToFinish) continue;

      const path: string[] = [`home:${token.pos}`];
      for (let s = 1; s <= dice; s++) {
        const np = token.pos + s;
        if (np >= HOME_COLUMN_LENGTH) path.push("finish");
        else path.push(`home:${np}`);
      }
      moves.push({
        tokenId: token.id,
        path,
        grantsExtraTurn: dice === 6,
      });
    }
  }

  return moves;
}

export function applyMove(state: LudoGameState, playerId: string, move: LegalMove): void {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return;
  const token = player.tokens.find((t) => t.id === move.tokenId);
  if (!token) return;

  if (move.capturePlayerId && move.captureTokenId) {
    const victim = state.players.find((p) => p.id === move.capturePlayerId);
    const vt = victim?.tokens.find((t) => t.id === move.captureTokenId);
    if (vt) {
      vt.state = "base";
      vt.pos = 0;
    }
  }

  const last = move.path[move.path.length - 1]!;

  if (last === "finish") {
    token.state = "finished";
    token.pos = 0;
  } else if (last.startsWith("home:")) {
    token.state = "home";
    token.pos = Number(last.slice(5));
  } else if (last.startsWith("base:")) {
    token.state = "base";
    token.pos = 0;
  } else if (last.startsWith("track:")) {
    token.state = "track";
    // Progress from path: count track steps from known start
    if (move.path[0]?.startsWith("base:")) {
      token.pos = 0; // just exited onto start
    } else {
      // How many track steps advanced?
      const trackSteps = move.path.filter((s) => s.startsWith("track:")).length - 1;
      const prev = token.pos;
      token.pos = Math.min(TRACK_PROGRESS_MAX, prev + Math.max(0, trackSteps));
    }
  }

  player.finishedCount = player.tokens.filter((t) => t.state === "finished").length;

  const need = tokensNeededToWin(state.houseRules);
  if (player.finishedCount >= need && !state.winners.includes(player.id)) {
    state.winners.push(player.id);
  }

  const unfinished = state.players.filter((p) => !state.winners.includes(p.id));
  if (state.winners.length > 0 && unfinished.length <= 1) {
    for (const p of unfinished) {
      if (!state.winners.includes(p.id)) state.winners.push(p.id);
    }
    state.status = "finished";
  }
}

// silence unused if any
void TRACK_LENGTH;
