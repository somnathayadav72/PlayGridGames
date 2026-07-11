import {
  TURN_SENSITIVITY_DEFAULT,
  TURN_SENSITIVITY_MAX,
  TURN_SENSITIVITY_MIN,
} from "@snack/shared";

const STORAGE_KEY = "snake-arena-settings-v2";

/** Cursor = aim at pointer from head; Analog = on-screen stick steers. */
export type SteerMode = "cursor" | "analog";

export type ClientSettings = {
  /** Multiplier on base turn rate (0.5–2, default 1) */
  turnSensitivity: number;
  steerMode: SteerMode;
};

const DEFAULTS: ClientSettings = {
  turnSensitivity: TURN_SENSITIVITY_DEFAULT,
  steerMode: "cursor",
};

function clampSensitivity(v: number): number {
  if (!Number.isFinite(v)) return TURN_SENSITIVITY_DEFAULT;
  return Math.max(TURN_SENSITIVITY_MIN, Math.min(TURN_SENSITIVITY_MAX, v));
}

function parseSteerMode(v: unknown): SteerMode {
  return v === "analog" ? "analog" : "cursor";
}

export function loadSettings(): ClientSettings {
  if (typeof window === "undefined") return { ...DEFAULTS };
  try {
    // Prefer v2; fall back to v1 sensitivity only
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem("snake-arena-settings-v1");
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<ClientSettings>;
    return {
      turnSensitivity: clampSensitivity(
        typeof parsed.turnSensitivity === "number"
          ? parsed.turnSensitivity
          : TURN_SENSITIVITY_DEFAULT,
      ),
      steerMode: parseSteerMode(parsed.steerMode),
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(partial: Partial<ClientSettings>): ClientSettings {
  const next: ClientSettings = {
    ...loadSettings(),
    ...partial,
  };
  next.turnSensitivity = clampSensitivity(next.turnSensitivity);
  next.steerMode = parseSteerMode(next.steerMode);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota / private mode
  }
  return next;
}

export function formatSensitivity(v: number): string {
  return `${v.toFixed(1)}×`;
}
