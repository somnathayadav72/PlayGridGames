import type { Mark, RoomStatus, TttSnapshot } from "./types";

export type LobbyPlayerPublic = {
  id: string;
  name: string;
  mark: Mark | null;
  connected: boolean;
};

export type TttRoomPublic = {
  code: string;
  status: RoomStatus;
  hostId: string;
  youId: string;
  players: LobbyPlayerPublic[];
  minPlayers: number;
  maxPlayers: number;
};

export type RoomAck =
  | { ok: true; code: string; playerId: string }
  | { ok: false; error: string };

export type TttClientToServer = {
  "room:create": (payload: { name: string }, cb?: (res: RoomAck) => void) => void;
  "room:join": (
    payload: { code: string; name: string },
    cb?: (res: RoomAck) => void,
  ) => void;
  "room:leave": () => void;
  "room:start": (cb?: (res: { ok: boolean; error?: string }) => void) => void;
  "room:playAgain": (cb?: (res: { ok: boolean; error?: string }) => void) => void;
  "cell:play": (
    payload: { cell: number },
    cb?: (res: { ok: boolean; error?: string }) => void,
  ) => void;
};

export type TttServerToClient = {
  "room:state": (state: TttRoomPublic) => void;
  "game:snapshot": (snap: TttSnapshot) => void;
  "room:error": (payload: { message: string }) => void;
};
