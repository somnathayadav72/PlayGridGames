import {
  MAX_PLAYERS,
  MIN_PLAYERS_TO_START,
  MISMATCH_MS,
  beginMatch,
  createLobbyState,
  flipCard,
  generateRoomCode,
  normalizeRoomCode,
  resolveMismatch,
  toSnapshot,
  type MemorySnapshot,
  type MemoryState,
  type RoomPublicState,
} from "@game-arena/memory-shared";

export type MemorySeat = {
  id: string;
  name: string;
  socketId: string;
  connected: boolean;
};

export type MemoryRoom = {
  code: string;
  hostId: string;
  seats: Map<string, MemorySeat>;
  game: MemoryState;
  resolveTimer: ReturnType<typeof setTimeout> | null;
  hooks: {
    onBroadcast: (room: MemoryRoom, snap: MemorySnapshot) => void;
    onRoomState: (room: MemoryRoom) => void;
  };
};

const rooms = new Map<string, MemoryRoom>();

export function getMemoryRoom(code: string): MemoryRoom | undefined {
  return rooms.get(normalizeRoomCode(code));
}

function uniqueCode(): string {
  for (let i = 0; i < 40; i++) {
    const c = generateRoomCode();
    if (!rooms.has(c)) return c;
  }
  return generateRoomCode() + String(Date.now() % 100);
}

export function createMemoryRoom(
  hostId: string,
  name: string,
  socketId: string,
  hooks: MemoryRoom["hooks"],
): MemoryRoom {
  const code = uniqueCode();
  const room: MemoryRoom = {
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
        },
      ],
    ]),
    game: createLobbyState(),
    resolveTimer: null,
    hooks,
  };
  rooms.set(code, room);
  return room;
}

export function joinMemoryRoom(
  code: string,
  playerId: string,
  name: string,
  socketId: string,
): { room?: MemoryRoom; playerId?: string; error?: string } {
  const room = getMemoryRoom(code);
  if (!room) return { error: "Room not found" };

  // Rejoin by name if disconnected
  for (const seat of room.seats.values()) {
    if (!seat.connected && seat.name.toLowerCase() === name.trim().toLowerCase()) {
      seat.connected = true;
      seat.socketId = socketId;
      return { room, playerId: seat.id };
    }
  }

  if (room.game.status !== "lobby") {
    return { error: "Game already started" };
  }
  if (room.seats.size >= MAX_PLAYERS) return { error: "Room is full (2 players)" };

  room.seats.set(playerId, {
    id: playerId,
    name: name.trim().slice(0, 16) || "Player",
    socketId,
    connected: true,
  });
  return { room, playerId };
}

export function leaveMemoryRoom(room: MemoryRoom, playerId: string): void {
  const seat = room.seats.get(playerId);
  if (!seat) return;
  seat.connected = false;
  if (room.game.status === "lobby") {
    room.seats.delete(playerId);
    if (room.hostId === playerId) {
      const next = room.seats.values().next().value as MemorySeat | undefined;
      if (next) room.hostId = next.id;
    }
  }
  if ([...room.seats.values()].every((s) => !s.connected) || room.seats.size === 0) {
    if (room.resolveTimer) clearTimeout(room.resolveTimer);
    rooms.delete(room.code);
  }
}

export function publicMemoryState(room: MemoryRoom, youId: string): RoomPublicState {
  const players = [...room.seats.values()].map((s) => {
    const score = room.game.players.find((p) => p.id === s.id)?.score ?? 0;
    return {
      id: s.id,
      name: s.name,
      score,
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
    minPlayersToStart: MIN_PLAYERS_TO_START,
    canStart:
      room.hostId === youId &&
      room.game.status === "lobby" &&
      connected >= MIN_PLAYERS_TO_START,
  };
}

export function startMemoryMatch(
  room: MemoryRoom,
  byPlayerId: string,
): { ok: boolean; error?: string } {
  if (room.hostId !== byPlayerId) return { ok: false, error: "Only host can start" };
  if (room.game.status !== "lobby" && room.game.status !== "finished") {
    return { ok: false, error: "Already playing" };
  }
  const connected = [...room.seats.values()].filter((s) => s.connected);
  if (connected.length < MIN_PLAYERS_TO_START) {
    return { ok: false, error: "Need 2 players" };
  }
  beginMatch(
    room.game,
    connected.map((s) => ({
      id: s.id,
      name: s.name,
      score: 0,
      connected: true,
    })),
  );
  room.hooks.onBroadcast(room, toSnapshot(room.game));
  room.hooks.onRoomState(room);
  return { ok: true };
}

export function playAgainMemory(
  room: MemoryRoom,
  byPlayerId: string,
): { ok: boolean; error?: string } {
  if (room.hostId !== byPlayerId) return { ok: false, error: "Only host can restart" };
  if (room.game.status !== "finished") return { ok: false, error: "Game not finished" };
  return startMemoryMatch(room, byPlayerId);
}

export function flipMemoryCard(
  room: MemoryRoom,
  playerId: string,
  index: number,
): { ok: boolean; error?: string } {
  const res = flipCard(room.game, playerId, index);
  if (!res.ok) return res;
  room.hooks.onBroadcast(room, toSnapshot(room.game));
  room.hooks.onRoomState(room);

  if (res.needsResolve) {
    if (room.resolveTimer) clearTimeout(room.resolveTimer);
    room.resolveTimer = setTimeout(() => {
      resolveMismatch(room.game);
      room.resolveTimer = null;
      room.hooks.onBroadcast(room, toSnapshot(room.game));
      room.hooks.onRoomState(room);
    }, MISMATCH_MS);
  }
  return { ok: true };
}
