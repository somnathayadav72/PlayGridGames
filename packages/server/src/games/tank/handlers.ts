import { randomUUID } from "node:crypto";
import type { Namespace, Socket } from "socket.io";
import { toSnapshot, type TankSnapshot } from "@game-arena/tank-shared";
import {
  createTankRoom,
  getTankRoom,
  joinTankRoom,
  leaveTankRoom,
  playAgainTank,
  publicTankState,
  setTankInput,
  startTankMatch,
  type TankRoom,
} from "./rooms";

type SockData = { playerId: string; roomCode: string | null };

export function registerTankNamespace(nsp: Namespace): void {
  function broadcastRoomState(room: TankRoom): void {
    for (const seat of room.seats.values()) {
      if (!seat.connected) continue;
      nsp.to(seat.socketId).emit("room:state", publicTankState(room, seat.id));
    }
  }

  function hooks() {
    return {
      onBroadcast: (room: TankRoom, snap: TankSnapshot) => {
        nsp.to(room.code).emit("game:snapshot", snap);
      },
      onRoomState: (room: TankRoom) => broadcastRoomState(room),
    };
  }

  nsp.on("connection", (socket: Socket) => {
    const data: SockData = { playerId: randomUUID(), roomCode: null };
    (socket.data as SockData) = data;

    socket.on("room:create", (payload: { name?: string }, cb) => {
      try {
        if (data.roomCode) {
          const prev = getTankRoom(data.roomCode);
          if (prev) {
            void socket.leave(prev.code);
            leaveTankRoom(prev, data.playerId);
          }
          data.roomCode = null;
        }
        const room = createTankRoom(
          data.playerId,
          payload?.name ?? "Player",
          socket.id,
          hooks(),
        );
        data.roomCode = room.code;
        void socket.join(room.code);
        cb?.({ ok: true, code: room.code, playerId: data.playerId });
        socket.emit("room:state", publicTankState(room, data.playerId));
      } catch (e) {
        cb?.({
          ok: false,
          error: e instanceof Error ? e.message : "Couldn’t create the room.",
        });
      }
    });

    socket.on("room:join", (payload: { code?: string; name?: string }, cb) => {
      try {
        if (data.roomCode) {
          const prev = getTankRoom(data.roomCode);
          if (prev) {
            void socket.leave(prev.code);
            leaveTankRoom(prev, data.playerId);
          }
          data.roomCode = null;
        }
        const result = joinTankRoom(
          payload?.code ?? "",
          data.playerId,
          payload?.name ?? "Player",
          socket.id,
        );
        if (result.error || !result.room) {
          cb?.({ ok: false, error: result.error ?? "Couldn’t join." });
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
          error: e instanceof Error ? e.message : "Couldn’t join.",
        });
      }
    });

    socket.on("room:start", (cb) => {
      const room = data.roomCode ? getTankRoom(data.roomCode) : undefined;
      if (!room) {
        cb?.({ ok: false, error: "Not in a room" });
        return;
      }
      cb?.(startTankMatch(room, data.playerId));
    });

    socket.on("room:playAgain", (cb) => {
      const room = data.roomCode ? getTankRoom(data.roomCode) : undefined;
      if (!room) {
        cb?.({ ok: false, error: "Not in a room" });
        return;
      }
      cb?.(playAgainTank(room, data.playerId));
    });

    socket.on(
      "input",
      (payload: { throttle?: number; turn?: number; aim?: number | null; fire?: boolean }) => {
        const room = data.roomCode ? getTankRoom(data.roomCode) : undefined;
        if (!room) return;
        setTankInput(room, data.playerId, {
          throttle: payload?.throttle ?? 0,
          turn: payload?.turn ?? 0,
          aim: payload?.aim ?? null,
          fire: !!payload?.fire,
        });
      },
    );

    socket.on("room:leave", () => {
      if (!data.roomCode) return;
      const code = data.roomCode;
      const room = getTankRoom(code);
      if (room) {
        void socket.leave(room.code);
        leaveTankRoom(room, data.playerId);
        const still = getTankRoom(code);
        if (still) broadcastRoomState(still);
      }
      data.roomCode = null;
    });

    socket.on("disconnect", () => {
      if (!data.roomCode) return;
      const code = data.roomCode;
      const room = getTankRoom(code);
      if (room) {
        leaveTankRoom(room, data.playerId);
        const still = getTankRoom(code);
        if (still) broadcastRoomState(still);
      }
      data.roomCode = null;
    });
  });
}
