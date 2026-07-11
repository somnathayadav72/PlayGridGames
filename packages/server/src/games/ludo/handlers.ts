import { randomUUID } from "node:crypto";
import type { Namespace, Socket } from "socket.io";
import type { ColorId, LudoSnapshot } from "@game-arena/ludo-shared";
import {
  createLudoRoom,
  getLudoRoom,
  joinLudoRoom,
  leaveLudoRoom,
  moveToken,
  playAgainLudo,
  publicLudoState,
  rollForPlayer,
  setColor,
  setHouseRules,
  startLudoMatch,
  type LudoRoom,
} from "./rooms";

type SockData = {
  playerId: string;
  roomCode: string | null;
};

export function registerLudoNamespace(nsp: Namespace): void {
  function broadcastRoomState(room: LudoRoom): void {
    for (const seat of room.seats.values()) {
      if (!seat.connected) continue;
      nsp.to(seat.socketId).emit("room:state", publicLudoState(room, seat.id));
    }
  }

  function hooks() {
    return {
      onBroadcast: (_room: LudoRoom, snap: LudoSnapshot) => {
        nsp.to(_room.code).emit("game:snapshot", snap);
      },
      onRoomState: (room: LudoRoom) => broadcastRoomState(room),
    };
  }

  nsp.on("connection", (socket: Socket) => {
    const data: SockData = { playerId: randomUUID(), roomCode: null };
    (socket.data as SockData) = data;

    socket.on("room:create", (payload: { name?: string; playerId?: string }, cb) => {
      try {
        if (data.roomCode) {
          const prev = getLudoRoom(data.roomCode);
          if (prev) {
            void socket.leave(prev.code);
            leaveLudoRoom(prev, data.playerId);
          }
          data.roomCode = null;
        }
        const preferred = payload?.playerId;
        const room = createLudoRoom(
          data.playerId,
          payload?.name ?? "Player",
          socket.id,
          hooks(),
          preferred,
        );
        data.playerId = preferred || room.hostId;
        // ensure seat id matches
        if (preferred && preferred !== room.hostId) {
          /* create already used preferred as host via createLudoRoom */
        }
        data.playerId = [...room.seats.keys()][0]!;
        data.roomCode = room.code;
        void socket.join(room.code);
        cb?.({ ok: true, code: room.code, playerId: data.playerId });
        socket.emit("room:state", publicLudoState(room, data.playerId));
      } catch (e) {
        cb?.({ ok: false, error: e instanceof Error ? e.message : "Create failed" });
      }
    });

    socket.on(
      "room:join",
      (payload: { code?: string; name?: string; playerId?: string }, cb) => {
        try {
          if (data.roomCode) {
            const prev = getLudoRoom(data.roomCode);
            if (prev) {
              void socket.leave(prev.code);
              leaveLudoRoom(prev, data.playerId);
            }
            data.roomCode = null;
          }
          const result = joinLudoRoom(
            payload?.code ?? "",
            data.playerId,
            payload?.name ?? "Player",
            socket.id,
            payload?.playerId,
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
          // Resume board state after refresh
          if (
            result.room.game.status === "playing" ||
            result.room.game.status === "finished"
          ) {
            socket.emit("game:snapshot", {
              ...result.room.game,
              serverTime: Date.now(),
            });
          }
        } catch (e) {
          cb?.({ ok: false, error: e instanceof Error ? e.message : "Join failed" });
        }
      },
    );

    socket.on("room:start", (cb) => {
      const room = data.roomCode ? getLudoRoom(data.roomCode) : undefined;
      if (!room) {
        cb?.({ ok: false, error: "Not in a room" });
        return;
      }
      const res = startLudoMatch(room, data.playerId);
      cb?.(res);
      if (res.ok) {
        broadcastRoomState(room);
        nsp.to(room.code).emit("game:snapshot", {
          ...room.game,
          serverTime: Date.now(),
        });
      }
    });

    socket.on("room:playAgain", (cb) => {
      const room = data.roomCode ? getLudoRoom(data.roomCode) : undefined;
      if (!room) {
        cb?.({ ok: false, error: "Not in a room" });
        return;
      }
      const res = playAgainLudo(room, data.playerId);
      cb?.(res);
      if (res.ok) {
        broadcastRoomState(room);
        nsp.to(room.code).emit("game:snapshot", {
          ...room.game,
          serverTime: Date.now(),
        });
      }
    });

    socket.on("lobby:setColor", (payload: { colorId?: ColorId }, cb) => {
      const room = data.roomCode ? getLudoRoom(data.roomCode) : undefined;
      if (!room) {
        cb?.({ ok: false, error: "Not in a room" });
        return;
      }
      const res = setColor(room, data.playerId, payload?.colorId as ColorId);
      cb?.(res);
      if (res.ok) broadcastRoomState(room);
    });

    socket.on("lobby:setHouseRules", (payload, cb) => {
      const room = data.roomCode ? getLudoRoom(data.roomCode) : undefined;
      if (!room) {
        cb?.({ ok: false, error: "Not in a room" });
        return;
      }
      const res = setHouseRules(room, data.playerId, payload ?? {});
      cb?.(res);
      if (res.ok) broadcastRoomState(room);
    });

    socket.on("dice:roll", (cb) => {
      const room = data.roomCode ? getLudoRoom(data.roomCode) : undefined;
      if (!room) {
        cb?.({ ok: false, error: "Not in a room" });
        return;
      }
      const res = rollForPlayer(room, data.playerId);
      cb?.(res);
    });

    socket.on("token:move", (payload: { tokenId?: string }, cb) => {
      const room = data.roomCode ? getLudoRoom(data.roomCode) : undefined;
      if (!room) {
        cb?.({ ok: false, error: "Not in a room" });
        return;
      }
      const res = moveToken(room, data.playerId, payload?.tokenId ?? "");
      cb?.(res);
    });

    socket.on("room:leave", () => {
      if (!data.roomCode) return;
      const room = getLudoRoom(data.roomCode);
      void socket.leave(data.roomCode);
      // Permanent leave — seat dropped, client should clear session
      if (room) leaveLudoRoom(room, data.playerId, true);
      data.roomCode = null;
    });

    socket.on("disconnect", () => {
      if (!data.roomCode) return;
      const room = getLudoRoom(data.roomCode);
      // Soft leave — keep seat ~2min for refresh rejoin
      if (room) leaveLudoRoom(room, data.playerId, false);
      data.roomCode = null;
    });
  });
}
