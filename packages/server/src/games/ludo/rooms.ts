import {
  COLOR_OPTIONS,
  DEFAULT_HOUSE_RULES,
  MAX_PLAYERS,
  MIN_PLAYERS,
  TURN_TIMEOUT_MS,
  applyMove,
  createPlayer,
  generateRoomCode,
  getLegalMoves,
  normalizeRoomCode,
  rollDice,
  tokensNeededToWin,
  type ColorId,
  type HouseRules,
  type LegalMove,
  type LudoGameState,
  type LudoPlayer,
  type LudoSnapshot,
  type LudoRoomPublic,
} from "@game-arena/ludo-shared";

export type LudoSeat = {
  id: string;
  name: string;
  seatIndex: number;
  colorId: ColorId;
  socketId: string;
  connected: boolean;
};

export type LudoRoom = {
  code: string;
  hostId: string;
  seats: Map<string, LudoSeat>;
  game: LudoGameState;
  rngState: number;
  afkTimer: ReturnType<typeof setTimeout> | null;
  /** Delay room teardown so refresh can rejoin */
  emptyTimer: ReturnType<typeof setTimeout> | null;
  onBroadcast: (room: LudoRoom, snap: LudoSnapshot) => void;
  onRoomState: (room: LudoRoom) => void;
};

const rooms = new Map<string, LudoRoom>();

/** Keep empty rooms briefly so a refresh can reconnect (ms) */
const REJOIN_GRACE_MS = 120_000;

function uniqueCode(): string {
  for (let i = 0; i < 40; i++) {
    const code = generateRoomCode();
    if (!rooms.has(code)) return code;
  }
  return generateRoomCode() + "X";
}

function freeColor(room: LudoRoom): ColorId {
  const used = new Set([...room.seats.values()].map((s) => s.colorId));
  for (const c of COLOR_OPTIONS) {
    if (!used.has(c.id)) return c.id;
  }
  return "coral";
}

function freeSeat(room: LudoRoom): number {
  const used = new Set([...room.seats.values()].map((s) => s.seatIndex));
  for (let i = 0; i < MAX_PLAYERS; i++) {
    if (!used.has(i)) return i;
  }
  return 0;
}

export function getLudoRoom(code: string): LudoRoom | undefined {
  return rooms.get(normalizeRoomCode(code));
}

function emptyGame(): LudoGameState {
  return {
    status: "lobby",
    houseRules: { ...DEFAULT_HOUSE_RULES },
    players: [],
    currentSeat: 0,
    phase: "roll",
    diceValue: null,
    consecutiveSixes: 0,
    legalMoves: [],
    winners: [],
    turnDeadline: null,
    lastEvent: null,
    lastMove: null,
  };
}

export function createLudoRoom(
  playerId: string,
  name: string,
  socketId: string,
  hooks: Pick<LudoRoom, "onBroadcast" | "onRoomState">,
  preferredId?: string,
): LudoRoom {
  const id = preferredId || playerId;
  const code = uniqueCode();
  const seat: LudoSeat = {
    id,
    name: name.trim().slice(0, 16) || "Player",
    seatIndex: 0,
    colorId: COLOR_OPTIONS[0]!.id,
    socketId,
    connected: true,
  };
  const room: LudoRoom = {
    code,
    hostId: id,
    seats: new Map([[id, seat]]),
    game: emptyGame(),
    rngState: (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0 || 1,
    afkTimer: null,
    emptyTimer: null,
    onBroadcast: hooks.onBroadcast,
    onRoomState: hooks.onRoomState,
  };
  rooms.set(code, room);
  return room;
}

function cancelEmptyTimer(room: LudoRoom): void {
  if (room.emptyTimer) {
    clearTimeout(room.emptyTimer);
    room.emptyTimer = null;
  }
}

function scheduleEmptyDestroy(room: LudoRoom): void {
  cancelEmptyTimer(room);
  room.emptyTimer = setTimeout(() => {
    const still = getLudoRoom(room.code);
    if (!still) return;
    if (![...still.seats.values()].some((s) => s.connected)) {
      destroyLudoRoom(still.code);
    }
  }, REJOIN_GRACE_MS);
}

export function joinLudoRoom(
  code: string,
  playerId: string,
  name: string,
  socketId: string,
  preferredId?: string,
): { room?: LudoRoom; error?: string; playerId?: string } {
  const room = getLudoRoom(code);
  if (!room) return { error: "Room not found" };

  const id = preferredId || playerId;
  const existing = room.seats.get(id);
  if (existing) {
    // Reconnect / refresh — resume same seat & game state
    existing.socketId = socketId;
    existing.connected = true;
    existing.name = name.trim().slice(0, 16) || existing.name;
    const gp = room.game.players.find((p) => p.id === id);
    if (gp) gp.connected = true;
    cancelEmptyTimer(room);
    return { room, playerId: id };
  }

  if (room.game.status === "playing" || room.game.status === "finished") {
    return { error: "Match already in progress" };
  }
  if (room.seats.size >= MAX_PLAYERS) return { error: "Room is full (max 4)" };

  const seat: LudoSeat = {
    id,
    name: name.trim().slice(0, 16) || "Player",
    seatIndex: freeSeat(room),
    colorId: freeColor(room),
    socketId,
    connected: true,
  };
  room.seats.set(id, seat);
  cancelEmptyTimer(room);
  return { room, playerId: id };
}

/**
 * @param permanent — true when user clicks Leave (drop seat);
 *                    false on disconnect/refresh (keep seat for rejoin grace).
 */
export function leaveLudoRoom(
  room: LudoRoom,
  playerId: string,
  permanent = false,
): void {
  const seat = room.seats.get(playerId);
  if (!seat) return;
  seat.connected = false;
  const gp = room.game.players.find((p) => p.id === playerId);
  if (gp) gp.connected = false;

  // Intentional leave: remove seat so they must re-join as a new player
  if (permanent) {
    room.seats.delete(playerId);
  }

  if (room.hostId === playerId) {
    const next = [...room.seats.values()].find((s) => s.connected);
    if (next) room.hostId = next.id;
  }

  if (![...room.seats.values()].some((s) => s.connected)) {
    // Grace period so a browser refresh can rejoin the same room/code
    scheduleEmptyDestroy(room);
  }
  room.onRoomState(room);
}

export function destroyLudoRoom(code: string): void {
  const room = rooms.get(normalizeRoomCode(code));
  if (!room) return;
  clearAfk(room);
  cancelEmptyTimer(room);
  rooms.delete(normalizeRoomCode(code));
}

export function setColor(room: LudoRoom, playerId: string, colorId: ColorId): { ok: boolean; error?: string } {
  if (room.game.status !== "lobby") return { ok: false, error: "Colors locked after start" };
  if (!COLOR_OPTIONS.some((c) => c.id === colorId)) return { ok: false, error: "Invalid color" };
  for (const s of room.seats.values()) {
    if (s.id !== playerId && s.colorId === colorId) return { ok: false, error: "Color taken" };
  }
  const seat = room.seats.get(playerId);
  if (!seat) return { ok: false, error: "Not in room" };
  seat.colorId = colorId;
  return { ok: true };
}

export function setHouseRules(
  room: LudoRoom,
  hostId: string,
  partial: Partial<HouseRules>,
): { ok: boolean; error?: string } {
  if (room.hostId !== hostId) return { ok: false, error: "Only host can change rules" };
  if (room.game.status !== "lobby") return { ok: false, error: "Rules locked" };
  if (typeof partial.enterOnOneOrSix === "boolean") {
    room.game.houseRules.enterOnOneOrSix = partial.enterOnOneOrSix;
  }
  if (typeof partial.quickMode === "boolean") {
    room.game.houseRules.quickMode = partial.quickMode;
  }
  return { ok: true };
}

export function startLudoMatch(room: LudoRoom, hostId: string): { ok: boolean; error?: string } {
  if (room.hostId !== hostId) return { ok: false, error: "Only host can start" };
  if (room.game.status !== "lobby" && room.game.status !== "finished") {
    return { ok: false, error: "Already playing" };
  }
  const connected = [...room.seats.values()].filter((s) => s.connected);
  if (connected.length < MIN_PLAYERS) {
    return { ok: false, error: `Need at least ${MIN_PLAYERS} players` };
  }
  // unique colors
  const colors = new Set(connected.map((s) => s.colorId));
  if (colors.size < connected.length) return { ok: false, error: "Each player needs a unique color" };

  const players: LudoPlayer[] = connected
    .sort((a, b) => a.seatIndex - b.seatIndex)
    .map((s) => createPlayer(s.id, s.name, s.seatIndex, s.colorId));

  room.game = {
    status: "playing",
    houseRules: { ...room.game.houseRules },
    players,
    currentSeat: players[0]!.seatIndex,
    phase: "roll",
    diceValue: null,
    consecutiveSixes: 0,
    legalMoves: [],
    winners: [],
    turnDeadline: Date.now() + TURN_TIMEOUT_MS,
    lastEvent: "Match started — roll the dice!",
    lastMove: null,
  };
  armAfk(room);
  return { ok: true };
}

export function playAgainLudo(room: LudoRoom, hostId: string): { ok: boolean; error?: string } {
  if (room.hostId !== hostId) return { ok: false, error: "Only host can restart" };
  for (const [id, s] of room.seats) {
    if (!s.connected) room.seats.delete(id);
  }
  room.game = emptyGame();
  room.game.houseRules = { ...DEFAULT_HOUSE_RULES };
  return startLudoMatch(room, hostId);
}

function clearAfk(room: LudoRoom): void {
  if (room.afkTimer) {
    clearTimeout(room.afkTimer);
    room.afkTimer = null;
  }
}

function armAfk(room: LudoRoom): void {
  clearAfk(room);
  if (room.game.status !== "playing") return;
  room.game.turnDeadline = Date.now() + TURN_TIMEOUT_MS;
  room.afkTimer = setTimeout(() => {
    if (room.game.status !== "playing") return;
    autoResolveTurn(room, "timeout");
  }, TURN_TIMEOUT_MS);
}

function currentPlayer(room: LudoRoom): LudoPlayer | undefined {
  return room.game.players.find((p) => p.seatIndex === room.game.currentSeat);
}

function nextSeat(room: LudoRoom): number {
  const seats = room.game.players.map((p) => p.seatIndex).sort((a, b) => a - b);
  const idx = seats.indexOf(room.game.currentSeat);
  return seats[(idx + 1) % seats.length]!;
}

function advanceTurn(room: LudoRoom, extra: boolean, eventMsg?: string): void {
  if (room.game.status === "finished") {
    clearAfk(room);
    return;
  }
  if (extra) {
    room.game.phase = "roll";
    room.game.diceValue = null;
    room.game.legalMoves = [];
    room.game.lastEvent = eventMsg ?? "Extra turn!";
  } else {
    room.game.currentSeat = nextSeat(room);
    room.game.phase = "roll";
    room.game.diceValue = null;
    room.game.consecutiveSixes = 0;
    room.game.legalMoves = [];
    room.game.lastEvent = eventMsg ?? "Next player";
  }
  armAfk(room);
}

function snapshot(room: LudoRoom): LudoSnapshot {
  return { ...room.game, legalMoves: [...room.game.legalMoves], serverTime: Date.now() };
}

function broadcast(room: LudoRoom): void {
  room.onBroadcast(room, snapshot(room));
  room.onRoomState(room);
}

function afterMove(
  room: LudoRoom,
  playerId: string,
  move: LegalMove,
  rolledSix: boolean,
): void {
  room.game.lastMove = {
    playerId,
    tokenId: move.tokenId,
    path: [...move.path],
  };
  const extra = move.grantsExtraTurn || rolledSix;
  advanceTurn(room, extra && room.game.status === "playing");
  broadcast(room);
}

function autoResolveTurn(room: LudoRoom, reason: string): void {
  const g = room.game;
  if (g.status !== "playing") return;
  const player = currentPlayer(room);
  if (!player) {
    advanceTurn(room, false);
    broadcast(room);
    return;
  }

  if (g.phase === "roll") {
    // force roll then maybe move
    doRoll(room, player.id, true);
    return;
  }

  if (g.phase === "select" && g.legalMoves.length > 0) {
    const move = g.legalMoves[0]!;
    applyMove(g, player.id, move);
    g.lastEvent = reason === "timeout" ? "AFK — auto moved" : "Auto-moved";
    const six = g.diceValue === 6;
    afterMove(room, player.id, move, six);
    return;
  }

  g.lastEvent = "No moves — turn skipped";
  advanceTurn(room, false);
  broadcast(room);
}

function doRoll(room: LudoRoom, playerId: string, isAuto: boolean): { ok: boolean; error?: string; face?: number } {
  const g = room.game;
  if (g.status !== "playing") return { ok: false, error: "Not playing" };
  if (g.phase !== "roll") return { ok: false, error: "Not time to roll" };
  const player = currentPlayer(room);
  if (!player || player.id !== playerId) return { ok: false, error: "Not your turn" };

  g.lastMove = null; // clear previous anim path

  const rolled = rollDice(room.rngState);
  room.rngState = rolled.state;
  const face = rolled.face;
  g.diceValue = face;

  if (face === 6) {
    g.consecutiveSixes += 1;
    if (g.consecutiveSixes >= 3) {
      g.lastEvent = "Three sixes — turn forfeited!";
      g.consecutiveSixes = 0;
      g.phase = "between";
      g.legalMoves = [];
      advanceTurn(room, false);
      broadcast(room);
      return { ok: true, face };
    }
  } else {
    g.consecutiveSixes = 0;
  }

  const legal = getLegalMoves(g, playerId, face);
  g.legalMoves = legal;

  if (legal.length === 0) {
    const allInBase = player.tokens.every((t) => t.state === "base" || t.state === "finished");
    const why =
      allInBase && face !== 6 && !(g.houseRules.enterOnOneOrSix && face === 1)
        ? `Rolled ${face} — need a 6 to leave base`
        : `Rolled ${face} — no legal moves`;
    const msg = isAuto ? `AFK: ${why}` : `${why} · turn passed`;
    advanceTurn(room, false, msg);
    broadcast(room);
    return { ok: true, face };
  }

  if (legal.length === 1) {
    applyMove(g, playerId, legal[0]!);
    g.lastEvent = isAuto ? "AFK auto-move" : "Auto-moved only option";
    afterMove(room, playerId, legal[0]!, face === 6);
    return { ok: true, face };
  }

  g.phase = "select";
  g.lastEvent = "Choose a token";
  armAfk(room);
  broadcast(room);
  return { ok: true, face };
}

export function rollForPlayer(room: LudoRoom, playerId: string): { ok: boolean; error?: string; face?: number } {
  return doRoll(room, playerId, false);
}

export function moveToken(
  room: LudoRoom,
  playerId: string,
  tokenId: string,
): { ok: boolean; error?: string } {
  const g = room.game;
  if (g.status !== "playing") return { ok: false, error: "Not playing" };
  if (g.phase !== "select") return { ok: false, error: "Not selecting" };
  const player = currentPlayer(room);
  if (!player || player.id !== playerId) return { ok: false, error: "Not your turn" };
  const move = g.legalMoves.find((m) => m.tokenId === tokenId);
  if (!move) return { ok: false, error: "Illegal move" };
  applyMove(g, playerId, move);
  g.lastEvent = "Moved";
  afterMove(room, playerId, move, g.diceValue === 6);
  return { ok: true };
}

export function publicLudoState(room: LudoRoom, youId: string): LudoRoomPublic {
  const players =
    room.game.status === "lobby"
      ? [...room.seats.values()].map((s) => ({
          id: s.id,
          name: s.name,
          seatIndex: s.seatIndex,
          colorId: s.colorId,
          connected: s.connected,
          finishedCount: 0,
        }))
      : room.game.players.map((p) => {
          const seat = room.seats.get(p.id);
          return {
            id: p.id,
            name: p.name,
            seatIndex: p.seatIndex,
            colorId: p.colorId,
            connected: seat?.connected ?? p.connected,
            finishedCount: p.finishedCount,
          };
        });

  return {
    code: room.code,
    status: room.game.status,
    hostId: room.hostId,
    youId,
    players,
    houseRules: room.game.houseRules,
    minPlayers: MIN_PLAYERS,
    maxPlayers: MAX_PLAYERS,
  };
}

// silence unused import if tree shakes
void tokensNeededToWin;
