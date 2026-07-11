import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  applyMove,
  beginMatch,
  createLobbyState,
  generateRoomCode,
  normalizeRoomCode,
  toSnapshot,
  type Mark,
  type TttRoomPublic,
  type TttSnapshot,
  type TttState,
} from "@game-arena/ttt-shared";

export type Seat = {
  id: string;
  name: string;
  mark: Mark;
  socketId: string;
  connected: boolean;
};

export type TttRoom = {
  code: string;
  hostId: string;
  seats: Map<string, Seat>;
  game: TttState;
  onBroadcast: (room: TttRoom, snap: TttSnapshot) => void;
  onRoomState: (room: TttRoom) => void;
};

const rooms = new Map<string, TttRoom>();

function uniqueCode(): string {
  for (let i = 0; i < 40; i++) {
    const code = generateRoomCode();
    if (!rooms.has(code)) return code;
  }
  return generateRoomCode() + "X";
}

export function getTttRoom(code: string): TttRoom | undefined {
  return rooms.get(normalizeRoomCode(code));
}

function syncPlayers(room: TttRoom): void {
  room.game.players = [...room.seats.values()].map((s) => ({
    id: s.id,
    name: s.name,
    mark: s.mark,
    connected: s.connected,
  }));
}

export function publicTttState(room: TttRoom, youId: string): TttRoomPublic {
  return {
    code: room.code,
    status: room.game.status,
    hostId: room.hostId,
    youId,
    players: [...room.seats.values()].map((s) => ({
      id: s.id,
      name: s.name,
      mark: s.mark,
      connected: s.connected,
    })),
    minPlayers: MIN_PLAYERS,
    maxPlayers: MAX_PLAYERS,
  };
}

export function createTttRoom(
  playerId: string,
  name: string,
  socketId: string,
  hooks: Pick<TttRoom, "onBroadcast" | "onRoomState">,
): TttRoom {
  const code = uniqueCode();
  const seat: Seat = {
    id: playerId,
    name: name.trim().slice(0, 16) || "Player",
    mark: "X",
    socketId,
    connected: true,
  };
  const room: TttRoom = {
    code,
    hostId: playerId,
    seats: new Map([[playerId, seat]]),
    game: createLobbyState(),
    onBroadcast: hooks.onBroadcast,
    onRoomState: hooks.onRoomState,
  };
  syncPlayers(room);
  rooms.set(code, room);
  return room;
}

export function joinTttRoom(
  code: string,
  playerId: string,
  name: string,
  socketId: string,
): { room?: TttRoom; error?: string; playerId?: string } {
  const room = getTttRoom(code);
  if (!room) return { error: "Room not found" };

  const existing = room.seats.get(playerId);
  if (existing) {
    existing.connected = true;
    existing.socketId = socketId;
    existing.name = name.trim().slice(0, 16) || existing.name;
    syncPlayers(room);
    return { room, playerId };
  }

  if (room.seats.size >= MAX_PLAYERS) return { error: "Room is full (2 players)" };
  if (room.game.status === "playing") return { error: "Match already in progress" };

  const seat: Seat = {
    id: playerId,
    name: name.trim().slice(0, 16) || "Player",
    mark: "O",
    socketId,
    connected: true,
  };
  room.seats.set(playerId, seat);
  syncPlayers(room);
  return { room, playerId };
}

export function leaveTttRoom(room: TttRoom, playerId: string): void {
  const seat = room.seats.get(playerId);
  if (!seat) return;
  seat.connected = false;

  if (room.game.status === "playing") {
    const other = [...room.seats.values()].find((s) => s.id !== playerId && s.connected);
    if (other) {
      room.game.status = "finished";
      room.game.winnerId = other.id;
      room.game.lastEvent = `${other.name} wins — opponent left`;
      room.onBroadcast(room, toSnapshot(room.game));
    }
  } else {
    room.seats.delete(playerId);
  }

  if (room.hostId === playerId) {
    const next = [...room.seats.values()].find((s) => s.connected);
    if (next) room.hostId = next.id;
  }

  syncPlayers(room);
  const any = [...room.seats.values()].some((s) => s.connected);
  if (!any) {
    destroyTttRoom(room.code);
    return;
  }
  room.onRoomState(room);
}

export function destroyTttRoom(code: string): void {
  rooms.delete(normalizeRoomCode(code));
}

export function startTttMatch(
  room: TttRoom,
  requesterId: string,
): { ok: boolean; error?: string } {
  if (room.hostId !== requesterId) return { ok: false, error: "Only the host can start" };
  if (room.game.status === "playing") return { ok: false, error: "Already playing" };
  const connected = [...room.seats.values()].filter((s) => s.connected);
  if (connected.length < MIN_PLAYERS) return { ok: false, error: "Need 2 players" };

  for (const [id, s] of room.seats) {
    if (!s.connected) room.seats.delete(id);
  }
  // Ensure marks: host X, other O
  for (const s of room.seats.values()) {
    s.mark = s.id === room.hostId ? "X" : "O";
  }
  syncPlayers(room);
  beginMatch(
    room.game,
    [...room.seats.values()].map((s) => ({
      id: s.id,
      name: s.name,
      mark: s.mark,
      connected: s.connected,
    })),
  );
  room.onBroadcast(room, toSnapshot(room.game));
  room.onRoomState(room);
  return { ok: true };
}

export function playAgainTtt(
  room: TttRoom,
  requesterId: string,
): { ok: boolean; error?: string } {
  return startTttMatch(room, requesterId);
}

export function playCell(
  room: TttRoom,
  playerId: string,
  cell: number,
): { ok: boolean; error?: string } {
  const res = applyMove(room.game, playerId, cell);
  if (!res.ok) return res;
  room.onBroadcast(room, toSnapshot(room.game));
  if (room.game.status === "finished") room.onRoomState(room);
  return { ok: true };
}
