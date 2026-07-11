/**
 * Offline Ludo engine — human + AI bots, same rules as multiplayer.
 */

import {
  COLOR_OPTIONS,
  DEFAULT_HOUSE_RULES,
  TURN_TIMEOUT_MS,
  applyMove,
  createPlayer,
  getLegalMoves,
  pickLudoBotMove,
  rollDice,
  type ColorId,
  type HouseRules,
  type LegalMove,
  type LudoGameState,
  type LudoSnapshot,
} from "@game-arena/ludo-shared";

export type SoloEngine = {
  game: LudoGameState;
  rngState: number;
  humanId: string;
  botIds: string[];
};

const BOT_NAMES = ["Computer", "Bot Nova", "Bot Pixel", "Bot Ember"] as const;

export function createSoloEngine(
  playerName: string,
  botCount: 1 | 3,
  houseRules: Partial<HouseRules> = {},
): SoloEngine {
  const humanId = "human";
  const botIds: string[] = [];
  const players = [];
  // Human sits at seat 0; bots fill following seats
  players.push(
    createPlayer(humanId, playerName.trim().slice(0, 16) || "You", 0, COLOR_OPTIONS[0]!.id),
  );
  for (let i = 0; i < botCount; i++) {
    const seat = i + 1;
    const color = COLOR_OPTIONS[seat]!.id as ColorId;
    const id = `bot-${i}`;
    botIds.push(id);
    players.push(createPlayer(id, BOT_NAMES[i] ?? `Bot ${i + 1}`, seat, color));
  }

  const game: LudoGameState = {
    status: "playing",
    houseRules: { ...DEFAULT_HOUSE_RULES, ...houseRules },
    players,
    currentSeat: 0,
    phase: "roll",
    diceValue: null,
    consecutiveSixes: 0,
    legalMoves: [],
    winners: [],
    lastEvent: botCount === 1 ? "You vs Computer — roll!" : "You vs 3 bots — roll!",
    lastMove: null,
    turnDeadline: Date.now() + TURN_TIMEOUT_MS, // human starts first
  };

  return {
    game,
    rngState: (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0 || 1,
    humanId,
    botIds,
  };
}

export function snapshotSolo(engine: SoloEngine): LudoSnapshot {
  return {
    ...engine.game,
    legalMoves: [...engine.game.legalMoves],
    serverTime: Date.now(),
  };
}

export function isBotId(engine: SoloEngine, playerId: string): boolean {
  return engine.botIds.includes(playerId);
}

export function currentSoloPlayer(engine: SoloEngine) {
  return engine.game.players.find((p) => p.seatIndex === engine.game.currentSeat);
}

function nextSeat(engine: SoloEngine): number {
  const seats = engine.game.players.map((p) => p.seatIndex).sort((a, b) => a - b);
  const idx = seats.indexOf(engine.game.currentSeat);
  return seats[(idx + 1) % seats.length]!;
}

function armDeadlineIfHuman(engine: SoloEngine): void {
  const g = engine.game;
  if (g.status !== "playing") {
    g.turnDeadline = null;
    return;
  }
  const cur = g.players.find((p) => p.seatIndex === g.currentSeat);
  if (cur && cur.id === engine.humanId && (g.phase === "roll" || g.phase === "select")) {
    g.turnDeadline = Date.now() + TURN_TIMEOUT_MS;
  } else {
    g.turnDeadline = null;
  }
}

function advanceTurn(engine: SoloEngine, extra: boolean, eventMsg?: string): void {
  const g = engine.game;
  if (g.status === "finished") {
    g.turnDeadline = null;
    return;
  }
  if (extra) {
    g.phase = "roll";
    g.diceValue = null;
    g.legalMoves = [];
    g.lastEvent = eventMsg ?? "Extra turn!";
  } else {
    g.currentSeat = nextSeat(engine);
    g.phase = "roll";
    g.diceValue = null;
    g.consecutiveSixes = 0;
    g.legalMoves = [];
    g.lastEvent = eventMsg ?? "Next player";
  }
  armDeadlineIfHuman(engine);
}

function afterMove(
  engine: SoloEngine,
  playerId: string,
  move: LegalMove,
  rolledSix: boolean,
): void {
  const g = engine.game;
  g.lastMove = {
    playerId,
    tokenId: move.tokenId,
    path: [...move.path],
  };
  const extra = move.grantsExtraTurn || rolledSix;
  advanceTurn(engine, extra && g.status === "playing");
}

/** Human or bot roll. Returns face when successful. */
export function soloRoll(
  engine: SoloEngine,
  playerId: string,
): { ok: boolean; error?: string; face?: number } {
  const g = engine.game;
  if (g.status !== "playing") return { ok: false, error: "Not playing" };
  if (g.phase !== "roll") return { ok: false, error: "Not time to roll" };
  const player = currentSoloPlayer(engine);
  if (!player || player.id !== playerId) return { ok: false, error: "Not your turn" };

  g.lastMove = null;
  const rolled = rollDice(engine.rngState);
  engine.rngState = rolled.state;
  const face = rolled.face;
  g.diceValue = face;

  if (face === 6) {
    g.consecutiveSixes += 1;
    if (g.consecutiveSixes >= 3) {
      g.lastEvent = "Three sixes — turn forfeited!";
      g.consecutiveSixes = 0;
      g.phase = "between";
      g.legalMoves = [];
      advanceTurn(engine, false);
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
    advanceTurn(engine, false, `${why} · turn passed`);
    return { ok: true, face };
  }

  if (legal.length === 1) {
    applyMove(g, playerId, legal[0]!);
    g.lastEvent = "Moved";
    afterMove(engine, playerId, legal[0]!, face === 6);
    return { ok: true, face };
  }

  g.phase = "select";
  g.lastEvent = isBotId(engine, playerId) ? "Computer is choosing…" : "Choose a token";
  if (!isBotId(engine, playerId)) {
    g.turnDeadline = Date.now() + TURN_TIMEOUT_MS;
  } else {
    g.turnDeadline = null;
  }
  return { ok: true, face };
}

/**
 * Auto-play for the human when the turn timer expires (same idea as online AFK).
 * Rolls if needed; picks best legal move if selecting.
 */
export function soloAutoResolveHuman(engine: SoloEngine): {
  ok: boolean;
  kind?: "roll" | "move" | "skip";
  face?: number;
} {
  const g = engine.game;
  if (g.status !== "playing") return { ok: false };
  const player = currentSoloPlayer(engine);
  if (!player || player.id !== engine.humanId) return { ok: false };

  if (g.phase === "roll") {
    const res = soloRoll(engine, engine.humanId);
    return { ok: res.ok, kind: "roll", face: res.face };
  }

  if (g.phase === "select" && g.legalMoves.length > 0) {
    const move = pickLudoBotMove(g, engine.humanId) ?? g.legalMoves[0]!;
    const res = soloMove(engine, engine.humanId, move.tokenId);
    return { ok: res.ok, kind: "move" };
  }

  g.lastEvent = "Time’s up — turn skipped";
  advanceTurn(engine, false);
  return { ok: true, kind: "skip" };
}

export function soloMove(
  engine: SoloEngine,
  playerId: string,
  tokenId: string,
): { ok: boolean; error?: string } {
  const g = engine.game;
  if (g.status !== "playing") return { ok: false, error: "Not playing" };
  if (g.phase !== "select") return { ok: false, error: "Not selecting" };
  const player = currentSoloPlayer(engine);
  if (!player || player.id !== playerId) return { ok: false, error: "Not your turn" };
  const move = g.legalMoves.find((m) => m.tokenId === tokenId);
  if (!move) return { ok: false, error: "Illegal move" };
  applyMove(g, playerId, move);
  g.lastEvent = "Moved";
  afterMove(engine, playerId, move, g.diceValue === 6);
  return { ok: true };
}

/** Bot: pick best move in select phase */
export function soloBotSelect(engine: SoloEngine): { ok: boolean; tokenId?: string } {
  const player = currentSoloPlayer(engine);
  if (!player || !isBotId(engine, player.id)) return { ok: false };
  if (engine.game.phase !== "select") return { ok: false };
  const move = pickLudoBotMove(engine.game, player.id);
  if (!move) return { ok: false };
  const res = soloMove(engine, player.id, move.tokenId);
  return res.ok ? { ok: true, tokenId: move.tokenId } : { ok: false };
}

export function restartSolo(engine: SoloEngine, playerName: string, botCount: 1 | 3): SoloEngine {
  return createSoloEngine(playerName, botCount, engine.game.houseRules);
}
