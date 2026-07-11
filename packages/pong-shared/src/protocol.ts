import type { PongSnapshot, RoomStatus, Side } from "./types";

export type LobbyPlayerPublic = {
  id: string;
  name: string;
  side: Side;
  connected: boolean;
};

export type PongRoomPublic = {
  code: string;
  status: RoomStatus;
  hostId: string;
  youId: string;
  players: LobbyPlayerPublic[];
  countdown: number | null;
  minPlayers: number;
  maxPlayers: number;
  scoreLeft: number;
  scoreRight: number;
};

export type RoomAck =
  | { ok: true; code: string; playerId: string }
  | { ok: false; error: string };

export type PongClientToServer = {
  "room:create": (payload: { name: string }, cb?: (res: RoomAck) => void) => void;
  "room:join": (
    payload: { code: string; name: string },
    cb?: (res: RoomAck) => void,
  ) => void;
  "room:leave": () => void;
  "room:start": (cb?: (res: { ok: boolean; error?: string }) => void) => void;
  "room:playAgain": (cb?: (res: { ok: boolean; error?: string }) => void) => void;
  /** Normalized paddle Y: 0 top → 1 bottom */
  input: (payload: { y: number }) => void;
};

export type PongServerToClient = {
  "room:state": (state: PongRoomPublic) => void;
  "game:snapshot": (snap: PongSnapshot) => void;
  "room:error": (payload: { message: string }) => void;
};
