import {
  COUNTDOWN_SEC,
  MAX_PLAYERS,
  MIN_PLAYERS_TO_START,
  TICK_DT,
  TURN_INPUT_MAX,
  TURN_SENSITIVITY_DEFAULT,
  beginMatchFromLobby,
  createGameState,
  forceKill,
  generateRoomCode,
  normalizeRoomCode,
  step,
  toSnapshot,
  type GameSnapshot,
  type GameState,
  type LobbyPlayer,
  type RoomPublicState,
  type RoomStatus,
} from "@snack/shared";

function gameStatus(game: GameState): RoomStatus {
  return game.status;
}

export type Seat = {
  id: string;
  name: string;
  colorIndex: number;
  socketId: string;
  connected: boolean;
  /** Desired world heading, or null when released */
  aim: number | null;
  /** Client turn sensitivity */
  gain: number;
};

export type Room = {
  code: string;
  hostId: string;
  seats: Map<string, Seat>;
  game: GameState;
  countdownLeft: number;
  tickTimer: ReturnType<typeof setInterval> | null;
  onBroadcast: (room: Room, snapshot: GameSnapshot) => void;
  onRoomState: (room: Room) => void;
};

const rooms = new Map<string, Room>();

function uniqueCode(): string {
  for (let i = 0; i < 40; i++) {
    const code = generateRoomCode();
    if (!rooms.has(code)) return code;
  }
  return generateRoomCode() + generateRoomCode().slice(0, 2);
}

function nextColorIndex(room: Room): number {
  const used = new Set([...room.seats.values()].map((s) => s.colorIndex));
  for (let i = 0; i < MAX_PLAYERS; i++) {
    if (!used.has(i)) return i;
  }
  return 0;
}

export function getRoom(code: string): Room | undefined {
  return rooms.get(normalizeRoomCode(code));
}

export function createRoom(
  playerId: string,
  name: string,
  socketId: string,
  hooks: Pick<Room, "onBroadcast" | "onRoomState">,
): Room {
  const code = uniqueCode();
  const seat: Seat = {
    id: playerId,
    name: name.trim().slice(0, 16) || "Player",
    colorIndex: 0,
    socketId,
    connected: true,
    aim: null,
    gain: TURN_SENSITIVITY_DEFAULT,
  };
  const room: Room = {
    code,
    hostId: playerId,
    seats: new Map([[playerId, seat]]),
    game: createGameState(Date.now(), "lobby"),
    countdownLeft: 0,
    tickTimer: null,
    onBroadcast: hooks.onBroadcast,
    onRoomState: hooks.onRoomState,
  };
  rooms.set(code, room);
  return room;
}

export function joinRoom(
  code: string,
  playerId: string,
  name: string,
  socketId: string,
): { room?: Room; error?: string } {
  const room = getRoom(code);
  if (!room) return { error: "Room not found" };
  if (room.seats.size >= MAX_PLAYERS && !room.seats.has(playerId)) {
    return { error: "Room is full (max 4)" };
  }
  if (room.game.status === "playing" || room.game.status === "countdown") {
    // allow reconnect of existing seat only
    const existing = [...room.seats.values()].find((s) => s.id === playerId);
    if (!existing) return { error: "Match already in progress" };
  }

  const seat: Seat = {
    id: playerId,
    name: name.trim().slice(0, 16) || "Player",
    colorIndex: nextColorIndex(room),
    socketId,
    connected: true,
    aim: null,
    gain: TURN_SENSITIVITY_DEFAULT,
  };
  // If re-joining with same id, keep color
  const prev = room.seats.get(playerId);
  if (prev) {
    seat.colorIndex = prev.colorIndex;
    seat.name = name.trim().slice(0, 16) || prev.name;
  }
  room.seats.set(playerId, seat);
  return { room };
}

export function leaveRoom(room: Room, playerId: string): void {
  const seat = room.seats.get(playerId);
  if (!seat) return;
  seat.connected = false;

  const inMatch = room.game.status === "playing" || room.game.status === "countdown";
  if (inMatch) {
    const gp = room.game.players.find((p) => p.id === playerId);
    if (gp) gp.connected = false;
    // Kill on leave during countdown too — otherwise they become a turn-0 bot when play starts
    room.game.events = [];
    const events = forceKill(room.game, playerId);
    if (events.length) {
      room.onBroadcast(room, toSnapshot(room.game));
    }
    if (gameStatus(room.game) === "gameover") {
      stopTick(room);
      room.onRoomState(room);
    }
  } else {
    room.seats.delete(playerId);
  }

  if (room.hostId === playerId) {
    const nextHost = [...room.seats.values()].find((s) => s.connected);
    if (nextHost) room.hostId = nextHost.id;
  }

  const anyConnected = [...room.seats.values()].some((s) => s.connected);
  if (!anyConnected) {
    destroyRoom(room.code);
    return;
  }
  room.onRoomState(room);
}

export function destroyRoom(code: string): void {
  const room = rooms.get(code);
  if (!room) return;
  if (room.tickTimer) clearInterval(room.tickTimer);
  rooms.delete(code);
}

export function setAim(
  room: Room,
  playerId: string,
  aim: number | null,
  gain?: number,
): void {
  const seat = room.seats.get(playerId);
  if (!seat) return;
  if (aim === null) {
    seat.aim = null;
  } else if (typeof aim === "number" && Number.isFinite(aim)) {
    seat.aim = aim;
  } else {
    return;
  }
  if (typeof gain === "number" && Number.isFinite(gain)) {
    seat.gain = Math.max(0.5, Math.min(TURN_INPUT_MAX, gain));
  }
}

export function startMatch(room: Room, requesterId: string): { ok: boolean; error?: string } {
  if (room.hostId !== requesterId) return { ok: false, error: "Only the host can start" };
  if (room.game.status !== "lobby" && room.game.status !== "gameover") {
    return { ok: false, error: "Match already running" };
  }
  const connected = [...room.seats.values()].filter((s) => s.connected);
  if (connected.length < MIN_PLAYERS_TO_START) {
    return { ok: false, error: `Need at least ${MIN_PLAYERS_TO_START} player(s)` };
  }

  beginMatchFromLobby(
    room.game,
    connected.map((s) => ({ id: s.id, name: s.name, colorIndex: s.colorIndex })),
    Date.now(),
  );
  room.countdownLeft = COUNTDOWN_SEC;
  room.game.status = "countdown";
  for (const s of room.seats.values()) {
    s.aim = null;
    s.gain = TURN_SENSITIVITY_DEFAULT;
  }
  ensureTick(room);
  room.onRoomState(room);
  return { ok: true };
}

export function playAgain(room: Room, requesterId: string): { ok: boolean; error?: string } {
  if (room.hostId !== requesterId) return { ok: false, error: "Only the host can restart" };
  if (room.game.status !== "gameover" && room.game.status !== "lobby") {
    return { ok: false, error: "Wait for the match to end" };
  }
  // Drop disconnected seats from next match roster
  for (const [id, s] of room.seats) {
    if (!s.connected) room.seats.delete(id);
  }
  const connected = [...room.seats.values()].filter((s) => s.connected);
  if (connected.length < MIN_PLAYERS_TO_START) {
    room.game.status = "lobby";
    stopTick(room);
    room.onRoomState(room);
    return { ok: false, error: "Not enough players" };
  }
  beginMatchFromLobby(
    room.game,
    connected.map((s) => ({ id: s.id, name: s.name, colorIndex: s.colorIndex })),
    Date.now(),
  );
  room.countdownLeft = COUNTDOWN_SEC;
  for (const s of room.seats.values()) {
    s.aim = null;
    s.gain = TURN_SENSITIVITY_DEFAULT;
  }
  ensureTick(room);
  room.onRoomState(room);
  return { ok: true };
}

function stopTick(room: Room): void {
  if (room.tickTimer) {
    clearInterval(room.tickTimer);
    room.tickTimer = null;
  }
}

function ensureTick(room: Room): void {
  if (room.tickTimer) return;
  room.tickTimer = setInterval(() => tickRoom(room), TICK_DT * 1000);
}

function tickRoom(room: Room): void {
  const g = room.game;

  if (g.status === "countdown") {
    room.countdownLeft -= TICK_DT;
    if (room.countdownLeft <= 0) {
      room.countdownLeft = 0;
      // Safety: remove anyone who disconnected mid-countdown
      g.events = [];
      for (const p of g.players) {
        if (!p.connected && p.alive) forceKill(g, p.id);
      }
      // forceKill may end the match — re-read via helper (avoids TS narrowing trap)
      if (gameStatus(room.game) === "gameover") {
        room.onBroadcast(room, toSnapshot(room.game));
        room.onRoomState(room);
        stopTick(room);
        return;
      }
      room.game.events = [];
      room.game.status = "playing";
      room.onRoomState(room);
    } else {
      // Freeze + countdown overlay; events empty
      room.onBroadcast(room, toSnapshot(g));
      room.onRoomState(room);
      return;
    }
  }

  if (gameStatus(room.game) === "playing") {
    const inputs = [...room.seats.values()]
      .filter((s) => s.connected)
      .map((s) => ({ playerId: s.id, aim: s.aim, gain: s.gain }));
    step(room.game, inputs, TICK_DT);
    room.onBroadcast(room, toSnapshot(room.game));
    if (gameStatus(room.game) === "gameover") {
      room.onRoomState(room);
      stopTick(room);
    }
    return;
  }

  // lobby / gameover idle
  stopTick(room);
}

export function publicRoomState(room: Room, youId: string): RoomPublicState {
  const lobbyPlayers: LobbyPlayer[] = [...room.seats.values()].map((s) => {
    const gp = room.game.players.find((p) => p.id === s.id);
    return {
      id: s.id,
      name: s.name,
      colorIndex: s.colorIndex,
      connected: s.connected,
      score: gp?.score ?? 0,
      alive: gp?.alive ?? true,
    };
  });

  return {
    code: room.code,
    status: room.game.status,
    hostId: room.hostId,
    youId,
    players: lobbyPlayers,
    countdown: room.game.status === "countdown" ? Math.ceil(room.countdownLeft) : null,
    minPlayersToStart: MIN_PLAYERS_TO_START,
    maxPlayers: MAX_PLAYERS,
  };
}


