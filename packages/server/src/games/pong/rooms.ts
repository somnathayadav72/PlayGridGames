import {
  COUNTDOWN_SEC,
  MAX_PLAYERS,
  MIN_PLAYERS_TO_START,
  TICK_DT,
  beginMatch,
  createLobbyState,
  forfeitWin,
  generateRoomCode,
  normalizeRoomCode,
  startPlaying,
  step,
  toSnapshot,
  y01ToCourt,
  type PongRoomPublic,
  type PongSnapshot,
  type PongState,
  type Side,
} from "@game-arena/pong-shared";

export type Seat = {
  id: string;
  name: string;
  side: Side;
  socketId: string;
  connected: boolean;
  /** Normalized 0–1 paddle target */
  y01: number;
};

export type PongRoom = {
  code: string;
  hostId: string;
  seats: Map<string, Seat>;
  game: PongState;
  countdownLeft: number;
  tickTimer: ReturnType<typeof setInterval> | null;
  onBroadcast: (room: PongRoom, snap: PongSnapshot) => void;
  onRoomState: (room: PongRoom) => void;
};

const rooms = new Map<string, PongRoom>();

function uniqueCode(): string {
  for (let i = 0; i < 40; i++) {
    const code = generateRoomCode();
    if (!rooms.has(code)) return code;
  }
  return generateRoomCode() + "X";
}

export function getPongRoom(code: string): PongRoom | undefined {
  return rooms.get(normalizeRoomCode(code));
}

function syncPlayersToGame(room: PongRoom): void {
  room.game.players = [...room.seats.values()].map((s) => ({
    id: s.id,
    name: s.name,
    side: s.side,
    connected: s.connected,
  }));
}

export function publicPongState(room: PongRoom, youId: string): PongRoomPublic {
  return {
    code: room.code,
    status: room.game.status,
    hostId: room.hostId,
    youId,
    players: [...room.seats.values()].map((s) => ({
      id: s.id,
      name: s.name,
      side: s.side,
      connected: s.connected,
    })),
    countdown:
      room.game.status === "countdown" ? Math.ceil(room.countdownLeft) : null,
    minPlayers: MIN_PLAYERS_TO_START,
    maxPlayers: MAX_PLAYERS,
    scoreLeft: room.game.scoreLeft,
    scoreRight: room.game.scoreRight,
  };
}

export function createPongRoom(
  playerId: string,
  name: string,
  socketId: string,
  hooks: Pick<PongRoom, "onBroadcast" | "onRoomState">,
): PongRoom {
  const code = uniqueCode();
  const seat: Seat = {
    id: playerId,
    name: name.trim().slice(0, 16) || "Player",
    side: "left",
    socketId,
    connected: true,
    y01: 0.5,
  };
  const room: PongRoom = {
    code,
    hostId: playerId,
    seats: new Map([[playerId, seat]]),
    game: createLobbyState(),
    countdownLeft: 0,
    tickTimer: null,
    onBroadcast: hooks.onBroadcast,
    onRoomState: hooks.onRoomState,
  };
  syncPlayersToGame(room);
  rooms.set(code, room);
  return room;
}

export function joinPongRoom(
  code: string,
  playerId: string,
  name: string,
  socketId: string,
): { room?: PongRoom; error?: string; playerId?: string } {
  const room = getPongRoom(code);
  if (!room) return { error: "Room not found" };

  const existing = room.seats.get(playerId);
  if (existing) {
    existing.connected = true;
    existing.socketId = socketId;
    existing.name = name.trim().slice(0, 16) || existing.name;
    syncPlayersToGame(room);
    return { room, playerId };
  }

  if (room.seats.size >= MAX_PLAYERS) return { error: "Room is full (2 players)" };
  if (room.game.status === "playing" || room.game.status === "countdown") {
    return { error: "Match already in progress" };
  }

  const side: Side = [...room.seats.values()].some((s) => s.side === "left")
    ? "right"
    : "left";

  const seat: Seat = {
    id: playerId,
    name: name.trim().slice(0, 16) || "Player",
    side,
    socketId,
    connected: true,
    y01: 0.5,
  };
  room.seats.set(playerId, seat);
  syncPlayersToGame(room);
  return { room, playerId };
}

export function setPaddleY(room: PongRoom, playerId: string, y01: number): void {
  const seat = room.seats.get(playerId);
  if (!seat || !Number.isFinite(y01)) return;
  seat.y01 = Math.max(0, Math.min(1, y01));
  const courtY = y01ToCourt(seat.y01);
  if (seat.side === "left") room.game.left.targetY = courtY;
  else room.game.right.targetY = courtY;
}

export function leavePongRoom(room: PongRoom, playerId: string): void {
  const seat = room.seats.get(playerId);
  if (!seat) return;
  seat.connected = false;

  const inMatch =
    room.game.status === "playing" || room.game.status === "countdown";

  if (inMatch) {
    const other = [...room.seats.values()].find((s) => s.id !== playerId && s.connected);
    if (other && room.game.status === "playing") {
      forfeitWin(room.game, other.side);
      stopTick(room);
      room.onBroadcast(room, toSnapshot(room.game));
    } else if (room.game.status === "countdown") {
      // Abort to lobby if someone leaves during countdown
      room.game.status = "lobby";
      room.countdownLeft = 0;
      stopTick(room);
    }
  } else {
    room.seats.delete(playerId);
  }

  if (room.hostId === playerId) {
    const next = [...room.seats.values()].find((s) => s.connected);
    if (next) room.hostId = next.id;
  }

  syncPlayersToGame(room);

  const anyConnected = [...room.seats.values()].some((s) => s.connected);
  if (!anyConnected) {
    destroyPongRoom(room.code);
    return;
  }
  room.onRoomState(room);
}

export function destroyPongRoom(code: string): void {
  const room = rooms.get(normalizeRoomCode(code));
  if (!room) return;
  stopTick(room);
  rooms.delete(normalizeRoomCode(code));
}

export function startPongMatch(
  room: PongRoom,
  requesterId: string,
): { ok: boolean; error?: string } {
  if (room.hostId !== requesterId) return { ok: false, error: "Only the host can start" };
  if (room.game.status !== "lobby" && room.game.status !== "gameover") {
    return { ok: false, error: "Match already running" };
  }
  const connected = [...room.seats.values()].filter((s) => s.connected);
  if (connected.length < MIN_PLAYERS_TO_START) {
    return { ok: false, error: "Need 2 players to start" };
  }

  // Drop disconnected seats before match
  for (const [id, s] of room.seats) {
    if (!s.connected) room.seats.delete(id);
  }
  syncPlayersToGame(room);
  beginMatch(room.game);
  room.countdownLeft = COUNTDOWN_SEC;
  for (const s of room.seats.values()) s.y01 = 0.5;
  ensureTick(room);
  room.onRoomState(room);
  return { ok: true };
}

export function playAgainPong(
  room: PongRoom,
  requesterId: string,
): { ok: boolean; error?: string } {
  if (room.hostId !== requesterId) return { ok: false, error: "Only the host can restart" };
  if (room.game.status !== "gameover" && room.game.status !== "lobby") {
    return { ok: false, error: "Wait for the match to end" };
  }
  for (const [id, s] of room.seats) {
    if (!s.connected) room.seats.delete(id);
  }
  const connected = [...room.seats.values()].filter((s) => s.connected);
  if (connected.length < MIN_PLAYERS_TO_START) {
    room.game.status = "lobby";
    stopTick(room);
    syncPlayersToGame(room);
    room.onRoomState(room);
    return { ok: false, error: "Need 2 players" };
  }
  syncPlayersToGame(room);
  beginMatch(room.game);
  room.countdownLeft = COUNTDOWN_SEC;
  for (const s of room.seats.values()) s.y01 = 0.5;
  ensureTick(room);
  room.onRoomState(room);
  return { ok: true };
}

function stopTick(room: PongRoom): void {
  if (room.tickTimer) {
    clearInterval(room.tickTimer);
    room.tickTimer = null;
  }
}

function ensureTick(room: PongRoom): void {
  if (room.tickTimer) return;
  room.tickTimer = setInterval(() => tickRoom(room), TICK_DT * 1000);
}

function tickRoom(room: PongRoom): void {
  const g = room.game;

  if (g.status === "countdown") {
    room.countdownLeft -= TICK_DT;
    if (room.countdownLeft <= 0) {
      room.countdownLeft = 0;
      startPlaying(g);
      room.onRoomState(room);
    } else {
      room.onBroadcast(room, toSnapshot(g));
      room.onRoomState(room);
      return;
    }
  }

  if (g.status === "playing") {
    const inputs = [...room.seats.values()]
      .filter((s) => s.connected)
      .map((s) => ({ playerId: s.id, y: s.y01 }));
    step(g, inputs, TICK_DT);
    room.onBroadcast(room, toSnapshot(g));
    if (room.game.status === "gameover") {
      room.onRoomState(room);
      stopTick(room);
    }
    return;
  }

  stopTick(room);
}
