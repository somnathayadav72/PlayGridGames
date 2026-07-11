import { randomUUID } from "node:crypto";
import type { Namespace, Socket } from "socket.io";
import type { PongSnapshot } from "@game-arena/pong-shared";
import {
  createPongRoom,
  getPongRoom,
  joinPongRoom,
  leavePongRoom,
  playAgainPong,
  publicPongState,
  setPaddleY,
  startPongMatch,
  type PongRoom,
} from "./rooms";

type SockData = {
  playerId: string;
  roomCode: string | null;
};

export function registerPongNamespace(nsp: Namespace): void {
  function broadcastRoomState(room: PongRoom): void {
    for (const seat of room.seats.values()) {
      if (!seat.connected) continue;
      nsp.to(seat.socketId).emit("room:state", publicPongState(room, seat.id));
    }
  }

  function hooks() {
    return {
      onBroadcast: (_room: PongRoom, snap: PongSnapshot) => {
        nsp.to(_room.code).emit("game:snapshot", snap);
      },
      onRoomState: (room: PongRoom) => broadcastRoomState(room),
    };
  }

  nsp.on("connection", (socket: Socket) => {
    const data: SockData = { playerId: randomUUID(), roomCode: null };
    (socket.data as SockData) = data;

    socket.on("room:create", (payload: { name?: string }, cb) => {
      try {
        if (data.roomCode) {
          const prev = getPongRoom(data.roomCode);
          if (prev) {
            void socket.leave(prev.code);
            leavePongRoom(prev, data.playerId);
          }
          data.roomCode = null;
        }
        const room = createPongRoom(
          data.playerId,
          payload?.name ?? "Player",
          socket.id,
          hooks(),
        );
        data.roomCode = room.code;
        void socket.join(room.code);
        cb?.({ ok: true, code: room.code, playerId: data.playerId });
        socket.emit("room:state", publicPongState(room, data.playerId));
      } catch (e) {
        cb?.({ ok: false, error: e instanceof Error ? e.message : "Create failed" });
      }
    });

    socket.on(
      "room:join",
      (payload: { code?: string; name?: string }, cb) => {
        try {
          if (data.roomCode) {
            const prev = getPongRoom(data.roomCode);
            if (prev) {
              void socket.leave(prev.code);
              leavePongRoom(prev, data.playerId);
            }
            data.roomCode = null;
          }
          const result = joinPongRoom(
            payload?.code ?? "",
            data.playerId,
            payload?.name ?? "Player",
            socket.id,
          );
          if (result.error || !result.room) {
            cb?.({ ok: false, error: result.error ?? "Join failed" });
            return;
          }
          data.playerId = result.playerId!;
          data.roomCode = result.room.code;
          void socket.join(result.room.code);
          cb?.({ ok: true, code: result.room.code, playerId: data.playerId });
          broadcastRoomState(result.room);
          if (
            result.room.game.status === "playing" ||
            result.room.game.status === "gameover" ||
            result.room.game.status === "countdown"
          ) {
            socket.emit("game:snapshot", {
              ...result.room.game,
              left: { y: result.room.game.left.y },
              right: { y: result.room.game.right.y },
              ball: { ...result.room.game.ball },
              serverTime: Date.now(),
              events: [],
            });
          }
        } catch (e) {
          cb?.({ ok: false, error: e instanceof Error ? e.message : "Join failed" });
        }
      },
    );

    socket.on("room:start", (cb) => {
      const room = data.roomCode ? getPongRoom(data.roomCode) : undefined;
      if (!room) {
        cb?.({ ok: false, error: "Not in a room" });
        return;
      }
      const res = startPongMatch(room, data.playerId);
      cb?.(res);
      if (res.ok) broadcastRoomState(room);
    });

    socket.on("room:playAgain", (cb) => {
      const room = data.roomCode ? getPongRoom(data.roomCode) : undefined;
      if (!room) {
        cb?.({ ok: false, error: "Not in a room" });
        return;
      }
      const res = playAgainPong(room, data.playerId);
      cb?.(res);
      if (res.ok) broadcastRoomState(room);
    });

    socket.on("room:leave", () => {
      if (!data.roomCode) return;
      const room = getPongRoom(data.roomCode);
      void socket.leave(data.roomCode);
      if (room) leavePongRoom(room, data.playerId);
      data.roomCode = null;
    });

    socket.on("input", (payload: { y?: number }) => {
      if (!data.roomCode) return;
      const room = getPongRoom(data.roomCode);
      if (!room) return;
      const y = payload?.y;
      if (typeof y === "number" && Number.isFinite(y)) {
        setPaddleY(room, data.playerId, y);
      }
    });

    socket.on("disconnect", () => {
      if (!data.roomCode) return;
      const room = getPongRoom(data.roomCode);
      if (room) leavePongRoom(room, data.playerId);
      data.roomCode = null;
    });
  });
}
