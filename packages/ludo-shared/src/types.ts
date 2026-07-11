import type { ColorId } from "./constants";

export type RoomStatus = "lobby" | "playing" | "finished";

export type TokenState = "base" | "track" | "home" | "finished";

export type TurnPhase = "roll" | "select" | "between";

export type HouseRules = {
  enterOnOneOrSix: boolean;
  /** Win with 2 finished tokens instead of 4 */
  quickMode: boolean;
};

export type Token = {
  id: string; // `${playerId}-${index}`
  index: number; // 0..3
  state: TokenState;
  /**
   * track: steps from seat entry 0..50 (NOT raw absolute track index — avoids wrap-around bugs)
   * home: 0..5 along private column
   * base/finished: 0
   */
  pos: number;
};

export type LudoPlayer = {
  id: string;
  name: string;
  /** Board path corner 0..3 */
  seatIndex: number;
  colorId: ColorId;
  tokens: Token[];
  connected: boolean;
  finishedCount: number;
};

export type LegalMove = {
  tokenId: string;
  /** Path of board cells for animation: "base:i" | "track:n" | "home:n" | "finish" */
  path: string[];
  capturePlayerId?: string;
  captureTokenId?: string;
  grantsExtraTurn: boolean;
};

/** Last applied move — clients use this path for animation (authoritative) */
export type LastMove = {
  playerId: string;
  tokenId: string;
  path: string[];
};

export type LudoGameState = {
  status: RoomStatus;
  houseRules: HouseRules;
  players: LudoPlayer[];
  /** Seat index of current turn */
  currentSeat: number;
  phase: TurnPhase;
  diceValue: number | null;
  consecutiveSixes: number;
  /** Legal moves after a roll (for current player) */
  legalMoves: LegalMove[];
  /** Finish order of player ids */
  winners: string[];
  turnDeadline: number | null; // epoch ms
  lastEvent: string | null;
  /** Set after each successful move; cleared on next roll */
  lastMove: LastMove | null;
};

export type LudoSnapshot = LudoGameState & {
  serverTime: number;
};
