import type { ColorId } from "./constants";
import type { HouseRules, LudoSnapshot, RoomStatus } from "./types";

export type LobbyPlayerPublic = {
  id: string;
  name: string;
  seatIndex: number;
  colorId: ColorId;
  connected: boolean;
  finishedCount: number;
};

export type LudoRoomPublic = {
  code: string;
  status: RoomStatus;
  hostId: string;
  youId: string;
  players: LobbyPlayerPublic[];
  houseRules: HouseRules;
  minPlayers: number;
  maxPlayers: number;
};

export type RoomAck =
  | { ok: true; code: string; playerId: string }
  | { ok: false; error: string };

export type LudoClientToServer = {
  "room:create": (payload: { name: string; playerId?: string }, cb?: (res: RoomAck) => void) => void;
  "room:join": (
    payload: { code: string; name: string; playerId?: string },
    cb?: (res: RoomAck) => void,
  ) => void;
  "room:leave": () => void;
  "room:start": (cb?: (res: { ok: boolean; error?: string }) => void) => void;
  "room:playAgain": (cb?: (res: { ok: boolean; error?: string }) => void) => void;
  "lobby:setColor": (payload: { colorId: ColorId }, cb?: (res: { ok: boolean; error?: string }) => void) => void;
  "lobby:setHouseRules": (
    payload: Partial<HouseRules>,
    cb?: (res: { ok: boolean; error?: string }) => void,
  ) => void;
  "dice:roll": (cb?: (res: { ok: boolean; error?: string; face?: number }) => void) => void;
  "token:move": (
    payload: { tokenId: string },
    cb?: (res: { ok: boolean; error?: string }) => void,
  ) => void;
};

export type LudoServerToClient = {
  "room:state": (state: LudoRoomPublic) => void;
  "game:snapshot": (snap: LudoSnapshot) => void;
  "room:error": (payload: { message: string }) => void;
};
