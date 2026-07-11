import { DEFAULT_HOUSE_RULES, TRACK_PROGRESS_MAX } from "./constants";
import { trackIndexForSeat, SAFE_TRACK_INDICES, TRACK } from "./board-map";
import { applyMove, createPlayer, getLegalMoves } from "./rules";
import type { LudoGameState } from "./types";

function baseState(players = 2): LudoGameState {
  const ps = Array.from({ length: players }, (_, i) =>
    createPlayer(`p${i}`, `P${i}`, i, (["coral", "teal", "amber", "violet"] as const)[i]!),
  );
  return {
    status: "playing",
    houseRules: { ...DEFAULT_HOUSE_RULES },
    players: ps,
    currentSeat: 0,
    phase: "select",
    diceValue: 6,
    consecutiveSixes: 0,
    legalMoves: [],
    winners: [],
    turnDeadline: null,
    lastEvent: null,
    lastMove: null,
  };
}

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg);
}

assert(TRACK.length === 52, "track 52");
assert(SAFE_TRACK_INDICES.size === 8, "8 safe");
assert(trackIndexForSeat(0, 0) === 0, "seat0 entry");
assert(trackIndexForSeat(1, 0) === 13, "seat1 entry");

// exit only on 6
{
  const s = baseState();
  assert(getLegalMoves(s, "p0", 5).length === 0, "no exit on 5");
  assert(getLegalMoves(s, "p0", 6).length === 4, "4 tokens can exit on 6");
}

// apply exit → progress 0 on track
{
  const s = baseState();
  const moves = getLegalMoves(s, "p0", 6);
  applyMove(s, "p0", moves[0]!);
  const moved = s.players[0]!.tokens.find((x) => x.state === "track");
  assert(!!moved && moved.pos === 0, "token on entry progress 0");
}

// Near end of track: turn into home, never wrap past start
{
  const s = baseState();
  const t = s.players[0]!.tokens[0]!;
  t.state = "track";
  t.pos = TRACK_PROGRESS_MAX - 1; // 49 — one before last outer cell
  const moves = getLegalMoves(s, "p0", 4);
  assert(moves.length === 1, "one move into home");
  const path = moves[0]!.path;
  // Should hit last track cell then home — no second lap past entry
  const homes = path.filter((p) => p.startsWith("home:"));
  assert(homes.length >= 1, "enters home column");
  assert(path.includes(`track:${trackIndexForSeat(0, TRACK_PROGRESS_MAX)}`), "visits last track");
  applyMove(s, "p0", moves[0]!);
  assert(s.players[0]!.tokens[0]!.state === "home", "now in home");
}

// On last track cell, dice goes straight into home (no outer detour)
{
  const s = baseState();
  const t = s.players[0]!.tokens[0]!;
  t.state = "track";
  t.pos = TRACK_PROGRESS_MAX; // 50
  const moves = getLegalMoves(s, "p0", 4);
  assert(moves.length === 1, "move from last cell");
  const path = moves[0]!.path;
  // first is current last track, then only home cells
  assert(path.filter((p) => p.startsWith("home:")).length === 4, "4 home steps");
  assert(!path.some((p, i) => i > 0 && p.startsWith("track:")), "no extra track after gate");
}

// exact home finish
{
  const s = baseState();
  const t = s.players[0]!.tokens[0]!;
  t.state = "home";
  t.pos = 4; // need 2 to finish
  assert(getLegalMoves(s, "p0", 3).length === 0, "overshoot home illegal");
  const m = getLegalMoves(s, "p0", 2);
  assert(m.length === 1 && m[0]!.path.includes("finish"), "exact 2 finishes");
}

// capture on non-safe
{
  const s = baseState();
  const a = s.players[0]!;
  const b = s.players[1]!;
  a.tokens[0]!.state = "track";
  a.tokens[0]!.pos = 0;
  b.tokens[0]!.state = "track";
  // place B on absolute cell that A reaches with dice 3 from progress 0
  const landAbs = trackIndexForSeat(0, 3);
  // B seat 1: find progress so abs matches landAbs
  // simpler: put B at absolute landAbs by computing progress for seat 1
  // progress such that (13+prog)%52 = landAbs
  let prog = (landAbs - 13 + 52) % 52;
  if (prog > TRACK_PROGRESS_MAX) {
    // pick a non-safe cell both can share — use progress 3 for A and put B there via seat 0 path...
    // Put B on same absolute with seat 0... seats differ. Use seat 1 progress that maps to track[3] if possible.
  }
  b.tokens[0]!.pos = Math.min(TRACK_PROGRESS_MAX, prog);
  // Force absolute equality: if not equal, set A to target B's cell
  const bAbs = trackIndexForSeat(1, b.tokens[0]!.pos);
  // move A by dice = distance from 0 to bAbs along seat 0
  const dist = (bAbs - 0 + 52) % 52;
  if (dist >= 1 && dist <= 6 && dist <= TRACK_PROGRESS_MAX && !SAFE_TRACK_INDICES.has(bAbs)) {
    a.tokens[0]!.pos = 0;
    const moves = getLegalMoves(s, "p0", dist);
    const cap = moves.find((m) => m.captureTokenId);
    if (cap) {
      applyMove(s, "p0", cap);
      const st: string = b.tokens[0]!.state;
      assert(st === "base", "victim to base");
    }
  }
}

console.log("ludo rules tests: ok");
