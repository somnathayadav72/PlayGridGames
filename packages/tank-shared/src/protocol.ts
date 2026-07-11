import type { RoomPublicState, TankSnapshot } from "./types";

export type ClientToServer = {
  "room:create": (
    payload: { name: string },
    cb?: (res: { ok: boolean; code?: string; playerId?: string; error?: string }) => void,
  ) => void;
  "room:join": (
    payload: { code: string; name: string },
    cb?: (res: { ok: boolean; code?: string; playerId?: string; error?: string }) => void,
  ) => void;
  "room:start": (cb?: (res: { ok: boolean; error?: string }) => void) => void;
  "room:playAgain": (cb?: (res: { ok: boolean; error?: string }) => void) => void;
  "room:leave": () => void;
  input: (payload: {
    throttle: number;
    turn: number;
    aim: number | null;
    fire: boolean;
  }) => void;
};

export type ServerToClient = {
  "room:state": (state: RoomPublicState) => void;
  "game:snapshot": (snap: TankSnapshot) => void;
  "room:error": (payload: { error: string }) => void;
};
