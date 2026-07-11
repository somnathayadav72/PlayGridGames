import { randomUUID } from "node:crypto";
import type { Namespace, Socket } from "socket.io";
import { toSnapshot, type TttSnapshot } from "@game-arena/ttt-shared";
import {
  createTttRoom,
  getTttRoom,
  joinTttRoom,
  leaveTttRoom,
  playAgainTtt,
  playCell,
  publicTttState,
  startTttMatch,
  type TttRoom,
} from "./rooms";

type SockData = {
  playerId: string;
  roomCode: string | null;
};

export function registerTttNamespace(nsp: Namespace): void {
  function broadcastRoomState(room: TttRoom): void {
    for (const seat of room.seats.values()) {
      if (!seat.connected) continue;
      nsp.to(seat.socketId).emit("room:state", publicTttState(room, seat.id));
    }
  }

  function hooks() {
    return {
      onBroadcast: (room: TttRoom, snap: TttSnapshot) => {
        nsp.to(room.code).emit("game:snapshot", snap);
      },
      onRoomState: (room: TttRoom) => broadcastRoomState(room),
    };
  }

  nsp.on("connection", (socket: Socket) => {
    const data: SockData = { playerId: randomUUID(), roomCode: null };
    (socket.data as SockData) = data;

    socket.on("room:create", (payload: { name?: string }, cb) => {
      try {
        if (data.roomCode) {
          const prev = getTttRoom(data.roomCode);
          if (prev) {
            void socket.leave(prev.code);
            leaveTttRoom(prev, data.playerId);
          }
          data.roomCode = null;
        }
        const room = createTttRoom(
          data.playerId,
          payload?.name ?? "Player",
          socket.id,
          hooks(),
        );
        data.roomCode = room.code;
        void socket.join(room.code);
        cb?.({ ok: true, code: room.code, playerId: data.playerId });
        socket.emit("room:state", publicTttState(room, data.playerId));
      } catch (e) {
        cb?.({ ok: false, error: e instanceof Error ? e.message : "Couldn’t create the room. Try again." });
      }
    });

    socket.on("room:join", (payload: { code?: string; name?: string }, cb) => {
      try {
        if (data.roomCode) {
          const prev = getTttRoom(data.roomCode);
          if (prev) {
            void socket.leave(prev.code);
            leaveTttRoom(prev, data.playerId);
          }
          data.roomCode = null;
        }
        const result = joinTttRoom(
          payload?.code ?? "",
          data.playerId,
          payload?.name ?? "Player",
          socket.id,
        );
        if (result.error || !result.room) {
          cb?.({ ok: false, error: result.error ?? "Couldn’t join. Check the code and try again." });
          return;
        }
        data.playerId = result.playerId!;
        data.roomCode = result.room.code;
        void socket.join(result.room.code);
        cb?.({ ok: true, code: result.room.code, playerId: data.playerId });
        broadcastRoomState(result.room);
        if (result.room.game.status === "playing" || result.room.game.status === "finished") {
          socket.emit("game:snapshot", toSnapshot(result.room.game));
        }
      } catch (e) {
        cb?.({ ok: false, error: e instanceof Error ? e.message : "Couldn’t join. Check the code and try again." });
      }
    });

    socket.on("room:start", (cb) => {
      const room = data.roomCode ? getTttRoom(data.roomCode) : undefined;
      if (!room) {
        cb?.({ ok: false, error: "Not in a room" });
        return;
      }
      const res = startTttMatch(room, data.playerId);
      cb?.(res);
    });

    socket.on("room:playAgain", (cb) => {
      const room = data.roomCode ? getTttRoom(data.roomCode) : undefined;
      if (!room) {
        cb?.({ ok: false, error: "Not in a room" });
        return;
      }
      const res = playAgainTtt(room, data.playerId);
      cb?.(res);
    });

    socket.on("room:leave", () => {
      if (!data.roomCode) return;
      const room = getTttRoom(data.roomCode);
      void socket.leave(data.roomCode);
      if (room) leaveTttRoom(room, data.playerId);
      data.roomCode = null;
    });

    socket.on("cell:play", (payload: { cell?: number }, cb) => {
      const room = data.roomCode ? getTttRoom(data.roomCode) : undefined;
      if (!room) {
        cb?.({ ok: false, error: "Not in a room" });
        return;
      }
      const res = playCell(room, data.playerId, payload?.cell ?? -1);
      cb?.(res);
    });

    socket.on("disconnect", () => {
      if (!data.roomCode) return;
      const room = getTttRoom(data.roomCode);
      if (room) leaveTttRoom(room, data.playerId);
      data.roomCode = null;
    });
  });
}
