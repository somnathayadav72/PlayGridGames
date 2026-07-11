/** Persist Ludo seat so refresh reconnects to the same room */

const KEY = "ludo-arena-session-v1";
const PREFS_KEY = "ludo-arena-prefs-v1";

export type LudoSession = {
  playerId: string;
  roomCode: string;
  name: string;
};

export type LudoPrefs = {
  /** Auto-roll dice on your turn — you only pick pieces */
  autoRoll: boolean;
};

const DEFAULT_PREFS: LudoPrefs = { autoRoll: false };

export function loadLudoPrefs(): LudoPrefs {
  if (typeof window === "undefined") return { ...DEFAULT_PREFS };
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<LudoPrefs>;
    return {
      autoRoll: !!parsed.autoRoll,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function saveLudoPrefs(partial: Partial<LudoPrefs>): LudoPrefs {
  const next = { ...loadLudoPrefs(), ...partial };
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  return next;
}

export function loadLudoSession(): LudoSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LudoSession>;
    if (
      typeof parsed.playerId === "string" &&
      typeof parsed.roomCode === "string" &&
      parsed.roomCode.length >= 4 &&
      typeof parsed.name === "string"
    ) {
      return {
        playerId: parsed.playerId,
        roomCode: parsed.roomCode.toUpperCase(),
        name: parsed.name.slice(0, 16) || "You",
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveLudoSession(session: LudoSession): void {
  try {
    sessionStorage.setItem(
      KEY,
      JSON.stringify({
        playerId: session.playerId,
        roomCode: session.roomCode.toUpperCase(),
        name: session.name.slice(0, 16) || "You",
      }),
    );
  } catch {
    /* private mode / quota */
  }
}

export function clearLudoSession(): void {
  try {
    sessionStorage.removeItem(KEY);
    sessionStorage.removeItem("ludo-player-id");
  } catch {
    /* ignore */
  }
}
