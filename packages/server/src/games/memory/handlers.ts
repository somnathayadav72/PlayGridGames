import { randomUUID } from "node:crypto";
import type { Namespace, Socket } from "socket.io";
import { toSnapshot, type MemorySnapshot } from "@game-arena/memory-shared";
import {
  createMemoryRoom,
  flipMemoryCard,
  getMemoryRoom,
  joinMemoryRoom,
  leaveMemoryRoom,
  playAgainMemory,
  publicMemoryState,
  startMemoryMatch,
  type MemoryRoom,
} from "./rooms";

type SockData = {
  playerId: string;
  roomCode: string | null;
};

export function registerMemoryNamespace(nsp: Namespace): void {
  function broadcastRoomState(room: MemoryRoom): void {
    for (const seat of room.seats.values()) {
      if (!seat.connected) continue;
      nsp.to(seat.socketId).emit("room:state", publicMemoryState(room, seat.id));
    }
  }

  function hooks() {
    return {
      onBroadcast: (room: MemoryRoom, snap: MemorySnapshot) => {
        nsp.to(room.code).emit("game:snapshot", snap);
      },
      onRoomState: (room: MemoryRoom) => broadcastRoomState(room),
    };
  }

  nsp.on("connection", (socket: Socket) => {
    const data: SockData = { playerId: randomUUID(), roomCode: null };
    (socket.data as SockData) = data;

    socket.on("room:create", (payload: { name?: string }, cb) => {
      try {
        if (data.roomCode) {
          const prev = getMemoryRoom(data.roomCode);
          if (prev) {
            void socket.leave(prev.code);
            leaveMemoryRoom(prev, data.playerId);
          }
          data.roomCode = null;
        }
        const room = createMemoryRoom(
          data.playerId,
          payload?.name ?? "Player",
          socket.id,
          hooks(),
        );
        data.roomCode = room.code;
        void socket.join(room.code);
        cb?.({ ok: true, code: room.code, playerId: data.playerId });
        socket.emit("room:state", publicMemoryState(room, data.playerId));
      } catch (e) {
        cb?.({
          ok: false,
          error: e instanceof Error ? e.message : "Couldn’t create the room. Try again.",
        });
      }
    });

    socket.on("room:join", (payload: { code?: string; name?: string }, cb) => {
      try {
        if (data.roomCode) {
          const prev = getMemoryRoom(data.roomCode);
          if (prev) {
            void socket.leave(prev.code);
            leaveMemoryRoom(prev, data.playerId);
          }
          data.roomCode = null;
        }
        const result = joinMemoryRoom(
          payload?.code ?? "",
          data.playerId,
          payload?.name ?? "Player",
          socket.id,
        );
        if (result.error || !result.room) {
          cb?.({
            ok: false,
            error: result.error ?? "Couldn’t join. Check the code and try again.",
          });
          return;
        }
        data.playerId = result.playerId!;
        data.roomCode = result.room.code;
        void socket.join(result.room.code);
        cb?.({ ok: true, code: result.room.code, playerId: data.playerId });
        broadcastRoomState(result.room);
        if (result.room.game.status !== "lobby") {
          socket.emit("game:snapshot", toSnapshot(result.room.game));
        }
      } catch (e) {
        cb?.({
          ok: false,
          error: e instanceof Error ? e.message : "Couldn’t join. Check the code and try again.",
        });
      }
    });

    socket.on("room:start", (cb) => {
      const room = data.roomCode ? getMemoryRoom(data.roomCode) : undefined;
      if (!room) {
        cb?.({ ok: false, error: "Not in a room" });
        return;
      }
      cb?.(startMemoryMatch(room, data.playerId));
    });

    socket.on("room:playAgain", (cb) => {
      const room = data.roomCode ? getMemoryRoom(data.roomCode) : undefined;
      if (!room) {
        cb?.({ ok: false, error: "Not in a room" });
        return;
      }
      cb?.(playAgainMemory(room, data.playerId));
    });

    socket.on("game:flip", (payload: { index?: number }, cb) => {
      const room = data.roomCode ? getMemoryRoom(data.roomCode) : undefined;
      if (!room) {
        cb?.({ ok: false, error: "Not in a room" });
        return;
      }
      const res = flipMemoryCard(room, data.playerId, payload?.index ?? -1);
      cb?.(res);
    });

    socket.on("room:leave", () => {
      if (!data.roomCode) return;
      const code = data.roomCode;
      const room = getMemoryRoom(code);
      if (room) {
        void socket.leave(room.code);
        leaveMemoryRoom(room, data.playerId);
        const still = getMemoryRoom(code);
        if (still) broadcastRoomState(still);
      }
      data.roomCode = null;
    });

    socket.on("disconnect", () => {
      if (!data.roomCode) return;
      const code = data.roomCode;
      const room = getMemoryRoom(code);
      if (room) {
        leaveMemoryRoom(room, data.playerId);
        const still = getMemoryRoom(code);
        if (still) broadcastRoomState(still);
      }
      data.roomCode = null;
    });
  });
}
