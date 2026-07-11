import { randomUUID } from "node:crypto";
import type { Namespace, Socket } from "socket.io";
import {
  createRoom,
  getRoom,
  joinRoom,
  leaveRoom,
  playAgain,
  publicRoomState,
  setAim,
  startMatch,
  type Room,
} from "./rooms";

type SockData = {
  playerId: string;
  roomCode: string | null;
};

/**
 * Attach Snake multiplayer handlers on the /snake namespace.
 * Future games get their own io.of("/…") + handlers module.
 */
export function registerSnakeNamespace(nsp: Namespace): void {
  function broadcastRoomState(room: Room): void {
    for (const seat of room.seats.values()) {
      if (!seat.connected) continue;
      nsp.to(seat.socketId).emit("room:state", publicRoomState(room, seat.id));
    }
  }

  function hooks() {
    return {
      onBroadcast: (room: Room, snapshot: ReturnType<typeof import("@snack/shared").toSnapshot>) => {
        nsp.to(room.code).emit("game:snapshot", snapshot);
      },
      onRoomState: (room: Room) => broadcastRoomState(room),
    };
  }

  nsp.on("connection", (socket: Socket) => {
    const data: SockData = {
      playerId: randomUUID(),
      roomCode: null,
    };
    (socket.data as SockData) = data;

    socket.on("room:create", (payload, cb) => {
      try {
        if (data.roomCode) {
          const prev = getRoom(data.roomCode);
          if (prev) {
            socket.leave(prev.code);
            leaveRoom(prev, data.playerId);
          }
          data.roomCode = null;
        }

        const room = createRoom(data.playerId, payload?.name ?? "Player", socket.id, hooks());
        data.roomCode = room.code;
        void socket.join(room.code);
        const ack = { ok: true as const, code: room.code, playerId: data.playerId };
        cb?.(ack);
        socket.emit("room:state", publicRoomState(room, data.playerId));
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Create failed";
        cb?.({ ok: false, error: msg });
      }
    });

    socket.on("room:join", (payload, cb) => {
      try {
        if (data.roomCode) {
          const prev = getRoom(data.roomCode);
          if (prev) {
            socket.leave(prev.code);
            leaveRoom(prev, data.playerId);
          }
          data.roomCode = null;
        }

        const result = joinRoom(payload.code, data.playerId, payload?.name ?? "Player", socket.id);
        if (result.error || !result.room) {
          cb?.({ ok: false, error: result.error ?? "Join failed" });
          return;
        }
        const room = result.room;
        data.roomCode = room.code;
        void socket.join(room.code);
        cb?.({ ok: true, code: room.code, playerId: data.playerId });
        broadcastRoomState(room);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Join failed";
        cb?.({ ok: false, error: msg });
      }
    });

    socket.on("room:start", (cb) => {
      const room = data.roomCode ? getRoom(data.roomCode) : undefined;
      if (!room) {
        cb?.({ ok: false, error: "Not in a room" });
        return;
      }
      const res = startMatch(room, data.playerId);
      cb?.(res);
      if (res.ok) broadcastRoomState(room);
    });

    socket.on("room:playAgain", (cb) => {
      const room = data.roomCode ? getRoom(data.roomCode) : undefined;
      if (!room) {
        cb?.({ ok: false, error: "Not in a room" });
        return;
      }
      const res = playAgain(room, data.playerId);
      cb?.(res);
      if (res.ok) broadcastRoomState(room);
    });

    socket.on("room:leave", () => {
      if (!data.roomCode) return;
      const room = getRoom(data.roomCode);
      void socket.leave(data.roomCode);
      if (room) leaveRoom(room, data.playerId);
      data.roomCode = null;
    });

    socket.on("input", (payload) => {
      if (!data.roomCode) return;
      const room = getRoom(data.roomCode);
      if (!room) return;
      const aim = payload?.aim;
      if (aim === null) {
        setAim(room, data.playerId, null, payload?.gain);
        return;
      }
      if (typeof aim === "number" && Number.isFinite(aim)) {
        setAim(room, data.playerId, aim, payload?.gain);
      }
    });

    socket.on("disconnect", () => {
      if (!data.roomCode) return;
      const room = getRoom(data.roomCode);
      if (room) leaveRoom(room, data.playerId);
      data.roomCode = null;
    });
  });
}
