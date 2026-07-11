const KEY = "pgg-wave-dash-scores-v1";

export type WaveBest = {
  /** Best progress 0..1 per level id */
  byLevel: Record<string, number>;
  /** Levels fully cleared at least once */
  cleared: string[];
  totalDeaths: number;
};

function empty(): WaveBest {
  return { byLevel: {}, cleared: [], totalDeaths: 0 };
}

export function loadWaveBest(): WaveBest {
  if (typeof window === "undefined") return empty();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const parsed = JSON.parse(raw) as WaveBest;
    return {
      byLevel: parsed.byLevel ?? {},
      cleared: Array.isArray(parsed.cleared) ? parsed.cleared : [],
      totalDeaths: typeof parsed.totalDeaths === "number" ? parsed.totalDeaths : 0,
    };
  } catch {
    return empty();
  }
}

export function saveWaveProgress(levelId: string, progress: number, died: boolean, won: boolean) {
  if (typeof window === "undefined") return;
  const cur = loadWaveBest();
  const prev = cur.byLevel[levelId] ?? 0;
  if (progress > prev) cur.byLevel[levelId] = progress;
  if (died) cur.totalDeaths += 1;
  if (won && !cur.cleared.includes(levelId)) cur.cleared.push(levelId);
  try {
    localStorage.setItem(KEY, JSON.stringify(cur));
  } catch {
    /* ignore quota */
  }
}
