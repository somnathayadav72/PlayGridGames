import { BOARD_SIZE, WIN_LINES } from "./constants";
import type { Cell, Mark, TttPlayer, TttState } from "./types";

export function emptyBoard(): Cell[] {
  return Array.from({ length: BOARD_SIZE }, () => null);
}

export function createLobbyState(): TttState {
  return {
    status: "lobby",
    board: emptyBoard(),
    currentMark: "X",
    players: [],
    winLine: null,
    winnerId: null,
    draw: false,
    lastMove: null,
    lastEvent: null,
  };
}

export function findWinLine(board: Cell[]): number[] | null {
  for (const [a, b, c] of WIN_LINES) {
    const v = board[a];
    if (v && v === board[b] && v === board[c]) return [a, b, c];
  }
  return null;
}

export function isBoardFull(board: Cell[]): boolean {
  return board.every((c) => c !== null);
}

export function beginMatch(state: TttState, players: TttPlayer[]): void {
  state.status = "playing";
  state.board = emptyBoard();
  state.currentMark = "X";
  state.players = players;
  state.winLine = null;
  state.winnerId = null;
  state.draw = false;
  state.lastMove = null;
  state.lastEvent = "Match started — X goes first";
}

export function applyMove(
  state: TttState,
  playerId: string,
  cell: number,
): { ok: boolean; error?: string } {
  if (state.status !== "playing") return { ok: false, error: "Not playing" };
  if (!Number.isInteger(cell) || cell < 0 || cell >= BOARD_SIZE) {
    return { ok: false, error: "Invalid cell" };
  }
  if (state.board[cell] !== null) return { ok: false, error: "Cell taken" };

  const player = state.players.find((p) => p.id === playerId);
  if (!player) return { ok: false, error: "Not in game" };
  if (player.mark !== state.currentMark) return { ok: false, error: "Not your turn" };

  state.board[cell] = player.mark;
  state.lastMove = cell;
  state.lastEvent = `${player.name} placed ${player.mark}`;

  const line = findWinLine(state.board);
  if (line) {
    state.winLine = line;
    state.winnerId = playerId;
    state.status = "finished";
    state.lastEvent = `${player.name} wins!`;
    return { ok: true };
  }

  if (isBoardFull(state.board)) {
    state.draw = true;
    state.status = "finished";
    state.lastEvent = "Draw — board full";
    return { ok: true };
  }

  state.currentMark = state.currentMark === "X" ? "O" : "X";
  return { ok: true };
}

export function emptyCells(board: Cell[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < board.length; i++) {
    if (board[i] === null) out.push(i);
  }
  return out;
}

/** Minimax AI for mark `aiMark`. Returns best cell index. */
export function pickAiMove(board: Cell[], aiMark: Mark): number {
  const human: Mark = aiMark === "X" ? "O" : "X";
  const cells = emptyCells(board);
  if (cells.length === 0) return 0;
  if (cells.length === 9) return 4; // center first

  let bestScore = -Infinity;
  let bestCell = cells[0]!;

  for (const cell of cells) {
    const next = board.slice();
    next[cell] = aiMark;
    const score = minimax(next, false, aiMark, human, 0);
    if (score > bestScore) {
      bestScore = score;
      bestCell = cell;
    }
  }
  return bestCell;
}

function minimax(
  board: Cell[],
  maximizing: boolean,
  ai: Mark,
  human: Mark,
  depth: number,
): number {
  const line = findWinLine(board);
  if (line) {
    const w = board[line[0]!];
    if (w === ai) return 10 - depth;
    if (w === human) return depth - 10;
  }
  if (isBoardFull(board)) return 0;

  const mark = maximizing ? ai : human;
  const cells = emptyCells(board);

  if (maximizing) {
    let best = -Infinity;
    for (const c of cells) {
      const next = board.slice();
      next[c] = mark;
      best = Math.max(best, minimax(next, false, ai, human, depth + 1));
    }
    return best;
  }

  let best = Infinity;
  for (const c of cells) {
    const next = board.slice();
    next[c] = mark;
    best = Math.min(best, minimax(next, true, ai, human, depth + 1));
  }
  return best;
}

export function toSnapshot(state: TttState) {
  return {
    ...state,
    board: [...state.board],
    winLine: state.winLine ? [...state.winLine] : null,
    players: state.players.map((p) => ({ ...p })),
    serverTime: Date.now(),
  };
}
