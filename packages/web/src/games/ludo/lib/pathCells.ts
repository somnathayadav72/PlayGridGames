import {
  BASE_SLOTS,
  CENTER,
  HOME_COLUMNS,
  TRACK,
  trackIndexForSeat,
  type LudoPlayer,
} from "@game-arena/ludo-shared";

export type XY = { x: number; y: number };
export type RC = { r: number; c: number };

export function pathStepToCell(step: string, seatIndex: number, tokenIndex: number): RC | null {
  if (!step || typeof step !== "string") return null;
  const seat = Number.isFinite(seatIndex) ? Math.max(0, Math.min(3, seatIndex)) : 0;

  if (step.startsWith("base:")) {
    const i = Number(step.slice(5));
    const idx = Number.isFinite(i) ? i : tokenIndex;
    return BASE_SLOTS[seat]?.[idx] ?? BASE_SLOTS[seat]?.[tokenIndex] ?? null;
  }
  if (step.startsWith("track:")) {
    const i = Number(step.slice(6));
    if (!Number.isFinite(i)) return null;
    const idx = ((Math.floor(i) % 52) + 52) % 52;
    return TRACK[idx] ?? null;
  }
  if (step.startsWith("home:")) {
    const i = Number(step.slice(5));
    if (!Number.isFinite(i)) return null;
    const col = HOME_COLUMNS[seat];
    if (!col?.length) return null;
    if (i >= col.length) return CENTER;
    if (i < 0) return col[0] ?? null;
    return col[i] ?? null;
  }
  if (step === "finish") return CENTER;
  return null;
}

export function tokenStaticCell(player: LudoPlayer, tokenId: string): RC | null {
  const token = player.tokens.find((t) => t.id === tokenId);
  if (!token) return null;
  if (token.state === "base") return BASE_SLOTS[player.seatIndex]?.[token.index] ?? null;
  if (token.state === "track") {
    // pos is progress 0..50 from seat entry
    const abs = trackIndexForSeat(player.seatIndex, token.pos);
    return TRACK[abs] ?? null;
  }
  if (token.state === "home") return HOME_COLUMNS[player.seatIndex]?.[token.pos] ?? null;
  if (token.state === "finished") return CENTER;
  return null;
}
