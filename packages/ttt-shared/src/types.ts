export type RoomStatus = "lobby" | "playing" | "finished";

/** Cell: empty | X (host) | O (guest) */
export type Cell = null | "X" | "O";

export type Mark = "X" | "O";

export type TttPlayer = {
  id: string;
  name: string;
  mark: Mark;
  connected: boolean;
};

export type TttState = {
  status: RoomStatus;
  board: Cell[];
  /** Whose turn */
  currentMark: Mark;
  players: TttPlayer[];
  /** Winning line indices, if any */
  winLine: number[] | null;
  winnerId: string | null;
  /** true if board full and no winner */
  draw: boolean;
  lastMove: number | null;
  lastEvent: string | null;
};

export type TttSnapshot = TttState & {
  serverTime: number;
};
