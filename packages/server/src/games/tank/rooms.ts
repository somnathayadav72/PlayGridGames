import {
  MAX_PLAYERS,
  TICK_DT,
  beginMatch,
  createLobbyState,
  generateRoomCode,
  normalizeRoomCode,
  step,
  toSnapshot,
  type TankInput,
  type TankSnapshot,
  type TankState,
  type RoomPublicState,
} from "@game-arena/tank-shared";

export type TankSeat = {
  id: string;
  name: string;
  socketId: string;
  connected: boolean;
  input: TankInput;
};

export type TankRoom = {
  code: string;
  hostId: string;
  seats: Map<string, TankSeat>;
  game: TankState;
  tickTimer: ReturnType<typeof setInterval> | null;
  hooks: {
    onBroadcast: (room: TankRoom, snap: TankSnapshot) => void;
    onRoomState: (room: TankRoom) => void;
  };
};

const rooms = new Map<string, TankRoom>();

function emptyInput(playerId: string): TankInput {
  return { playerId, throttle: 0, turn: 0, aim: null, fire: false };
}

export function getTankRoom(code: string): TankRoom | undefined {
  return rooms.get(normalizeRoomCode(code));
}

function uniqueCode(): string {
  for (let i = 0; i < 40; i++) {
    const c = generateRoomCode();
    if (!rooms.has(c)) return c;
  }
  return generateRoomCode() + String(Date.now() % 99);
}

export function createTankRoom(
  hostId: string,
  name: string,
  socketId: string,
  hooks: TankRoom["hooks"],
): TankRoom {
  const code = uniqueCode();
  const room: TankRoom = {
    code,
    hostId,
    seats: new Map([
      [
        hostId,
        {
          id: hostId,
          name: name.trim().slice(0, 16) || "Player",
          socketId,
          connected: true,
          input: emptyInput(hostId),
        },
      ],
    ]),
    game: createLobbyState(),
    tickTimer: null,
    hooks,
  };
  rooms.set(code, room);
  return room;
}

export function joinTankRoom(
  code: string,
  playerId: string,
  name: string,
  socketId: string,
): { room?: TankRoom; playerId?: string; error?: string } {
  const room = getTankRoom(code);
  if (!room) return { error: "Room not found" };

  for (const seat of room.seats.values()) {
    if (!seat.connected && seat.name.toLowerCase() === name.trim().toLowerCase()) {
      seat.connected = true;
      seat.socketId = socketId;
      seat.input = emptyInput(seat.id);
      return { room, playerId: seat.id };
    }
  }

  if (room.game.status !== "lobby") return { error: "Game already started" };
  if (room.seats.size >= MAX_PLAYERS) return { error: "Room is full (2 players)" };

  room.seats.set(playerId, {
    id: playerId,
    name: name.trim().slice(0, 16) || "Player",
    socketId,
    connected: true,
    input: emptyInput(playerId),
  });
  return { room, playerId };
}

export function leaveTankRoom(room: TankRoom, playerId: string): void {
  const seat = room.seats.get(playerId);
  if (!seat) return;
  seat.connected = false;
  if (room.game.status === "lobby") {
    room.seats.delete(playerId);
    if (room.hostId === playerId) {
      const next = room.seats.values().next().value as TankSeat | undefined;
      if (next) room.hostId = next.id;
    }
  }
  const anyLive = [...room.seats.values()].some((s) => s.connected);
  if (!anyLive || room.seats.size === 0) {
    stopTick(room);
    rooms.delete(room.code);
  }
}

export function publicTankState(room: TankRoom, youId: string): RoomPublicState {
  const players = [...room.seats.values()].map((s, i) => {
    const t = room.game.tanks.find((x) => x.id === s.id);
    return {
      id: s.id,
      name: s.name,
      score: t?.score ?? 0,
      colorIndex: (i === 0 ? 0 : 1) as 0 | 1,
      connected: s.connected,
      you: s.id === youId,
    };
  });
  const connected = players.filter((p) => p.connected).length;
  return {
    code: room.code,
    hostId: room.hostId,
    youId,
    status: room.game.status,
    players,
    minPlayersToStart: 2,
    canStart: room.hostId === youId && room.game.status === "lobby" && connected >= 2,
  };
}

function stopTick(room: TankRoom) {
  if (room.tickTimer) {
    clearInterval(room.tickTimer);
    room.tickTimer = null;
  }
}

function startTick(room: TankRoom) {
  if (room.tickTimer) return;
  room.tickTimer = setInterval(() => {
    const before = room.game.status as string;
    if (before !== "countdown" && before !== "playing") {
      stopTick(room);
      return;
    }
    const inputs = [...room.seats.values()]
      .filter((s) => s.connected)
      .map((s) => ({ ...s.input, playerId: s.id }));
    step(room.game, inputs, TICK_DT);
    // clear one-shot fire
    for (const s of room.seats.values()) s.input.fire = false;
    room.hooks.onBroadcast(room, toSnapshot(room.game));
    if ((room.game.status as string) === "gameover") {
      stopTick(room);
      room.hooks.onRoomState(room);
    }
  }, TICK_DT * 1000);
}

export function startTankMatch(
  room: TankRoom,
  byPlayerId: string,
): { ok: boolean; error?: string } {
  if (room.hostId !== byPlayerId) return { ok: false, error: "Only host can start" };
  if (room.game.status !== "lobby" && room.game.status !== "gameover") {
    return { ok: false, error: "Already playing" };
  }
  const connected = [...room.seats.values()].filter((s) => s.connected);
  if (connected.length < 2) return { ok: false, error: "Need 2 players" };
  beginMatch(
    room.game,
    connected.map((s) => ({ id: s.id, name: s.name })),
  );
  for (const s of room.seats.values()) s.input = emptyInput(s.id);
  startTick(room);
  room.hooks.onBroadcast(room, toSnapshot(room.game));
  room.hooks.onRoomState(room);
  return { ok: true };
}

export function playAgainTank(
  room: TankRoom,
  byPlayerId: string,
): { ok: boolean; error?: string } {
  if (room.hostId !== byPlayerId) return { ok: false, error: "Only host can restart" };
  if (room.game.status !== "gameover") return { ok: false, error: "Game not finished" };
  return startTankMatch(room, byPlayerId);
}

export function setTankInput(
  room: TankRoom,
  playerId: string,
  payload: { throttle: number; turn: number; aim: number | null; fire: boolean },
): void {
  const seat = room.seats.get(playerId);
  if (!seat) return;
  seat.input = {
    playerId,
    throttle: payload.throttle,
    turn: payload.turn,
    aim: payload.aim,
    fire: payload.fire || seat.input.fire,
  };
}
