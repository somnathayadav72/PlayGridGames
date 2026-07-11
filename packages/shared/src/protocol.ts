import type { GameSnapshot, RoomStatus } from "./types";

export type LobbyPlayer = {
  id: string;
  name: string;
  colorIndex: number;
  connected: boolean;
  score: number;
  alive: boolean;
};

export type RoomPublicState = {
  code: string;
  status: RoomStatus;
  hostId: string;
  youId: string;
  players: LobbyPlayer[];
  countdown: number | null;
  minPlayersToStart: number;
  maxPlayers: number;
};

/** Client → Server */
export type ClientToServerEvents = {
  "room:create": (payload: { name: string }, cb?: (res: RoomAck) => void) => void;
  "room:join": (payload: { code: string; name: string }, cb?: (res: RoomAck) => void) => void;
  "room:start": (cb?: (res: { ok: boolean; error?: string }) => void) => void;
  "room:playAgain": (cb?: (res: { ok: boolean; error?: string }) => void) => void;
  "room:leave": () => void;
  /** aim = world heading radians (screen cardinal), null = release / coast */
  input: (payload: { aim: number | null; gain?: number; seq?: number }) => void;
};

/** Server → Client */
export type ServerToClientEvents = {
  "room:state": (state: RoomPublicState) => void;
  /** Full state + this tick's events (client dedupes by tick) */
  "game:snapshot": (snapshot: GameSnapshot) => void;
  "room:error": (payload: { message: string }) => void;
};

export type RoomAck =
  | { ok: true; code: string; playerId: string }
  | { ok: false; error: string };
