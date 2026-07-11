/** Offline solo high scores — this browser only (localStorage). */

const STORAGE_KEY = "snake-arena-scores-v1";

export type SoloScores = {
  bestScore: number;
  gamesPlayed: number;
  updatedAt: number | null;
};

const DEFAULTS: SoloScores = {
  bestScore: 0,
  gamesPlayed: 0,
  updatedAt: null,
};

function normalizeScore(n: number): number {
  if (!Number.isFinite(n) || n < 0) return 0;
  // Scores are usually whole numbers; keep one decimal if fractional
  return Math.round(n * 10) / 10;
}

export function loadSoloScores(): SoloScores {
  if (typeof window === "undefined") return { ...DEFAULTS };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<SoloScores>;
    return {
      bestScore: normalizeScore(
        typeof parsed.bestScore === "number" ? parsed.bestScore : 0,
      ),
      gamesPlayed:
        typeof parsed.gamesPlayed === "number" && parsed.gamesPlayed >= 0
          ? Math.floor(parsed.gamesPlayed)
          : 0,
      updatedAt:
        typeof parsed.updatedAt === "number" && Number.isFinite(parsed.updatedAt)
          ? parsed.updatedAt
          : null,
    };
  } catch {
    return { ...DEFAULTS };
  }
}

function persist(scores: SoloScores): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
  } catch {
    // ignore quota / private mode
  }
}

export type RecordSoloResult = {
  bestScore: number;
  isNewBest: boolean;
};

/** Call once when a solo run ends. Returns whether this beat the stored best. */
export function recordSoloGame(score: number): RecordSoloResult {
  const prev = loadSoloScores();
  const finalScore = normalizeScore(score);
  const isNewBest = finalScore > prev.bestScore;
  const next: SoloScores = {
    bestScore: isNewBest ? finalScore : prev.bestScore,
    gamesPlayed: prev.gamesPlayed + 1,
    updatedAt: Date.now(),
  };
  persist(next);
  return {
    bestScore: next.bestScore,
    isNewBest,
  };
}

export function formatScore(n: number): string {
  if (!Number.isFinite(n)) return "0";
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}
