"use client";

import { useEffect, useState } from "react";
import { TURN_SENSITIVITY_DEFAULT } from "@snack/shared";
import { SensitivityControl } from "@/games/snake/components/SensitivityControl";
import {
  loadSettings,
  saveSettings,
  type SteerMode,
} from "@/games/snake/lib/settings";

type Props = {
  sensitivity: number;
  onSensitivityChange: (v: number) => void;
  steerMode: SteerMode;
  onSteerModeChange: (m: SteerMode) => void;
  /** e.g. pause solo game while settings is open */
  onOpenChange?: (open: boolean) => void;
};

export function SettingsButton({
  sensitivity,
  onSensitivityChange,
  steerMode,
  onSteerModeChange,
  onOpenChange,
}: Props) {
  const [open, setOpen] = useState(false);

  const setOpenSafe = (next: boolean) => {
    setOpen(next);
    onOpenChange?.(next);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") setOpenSafe(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only while open
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="pointer-events-auto absolute right-2 top-[4.75rem] z-20 flex h-10 w-10 items-center justify-center rounded-xl bg-white/12 text-base text-white shadow-[0_8px_24px_rgba(0,0,0,0.25)] backdrop-blur-md hover:bg-white/18 sm:right-5 sm:top-24 sm:h-11 sm:w-11 sm:rounded-2xl sm:text-lg"
        onClick={() => setOpenSafe(true)}
        aria-label="Settings"
        title="Settings"
      >
        ⚙
      </button>

      {open && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-[#1A0F1F]/40 p-4 backdrop-blur-[2px]"
          onClick={() => setOpenSafe(false)}
        >
          <div
            className="modal-card w-[min(92vw,380px)]"
            onClick={(e) => e.stopPropagation()}
            data-no-steer
          >
            <p className="label">Settings</p>
            <h2 className="mt-1 font-[family-name:var(--font-space)] text-2xl text-white">
              Controls
            </h2>

            {/* Steer mode */}
            <div className="mt-5">
              <p className="label">Steer mode</p>
              <div
                className="mt-2 grid grid-cols-2 gap-1.5 rounded-2xl bg-white/[0.06] p-1.5"
                role="radiogroup"
                aria-label="Steer mode"
              >
                <ModeOption
                  active={steerMode === "cursor"}
                  title="Cursor"
                  desc="Point with mouse or finger"
                  onClick={() => onSteerModeChange("cursor")}
                />
                <ModeOption
                  active={steerMode === "analog"}
                  title="Analog"
                  desc="On-screen stick steers"
                  onClick={() => onSteerModeChange("analog")}
                />
              </div>
              <p className="mt-2 font-[family-name:var(--font-inter)] text-xs leading-relaxed text-white/45">
                {steerMode === "cursor"
                  ? "Cursor / touch aims from the snake’s head. WASD still works. Stick shows on phone."
                  : "On-screen stick always visible (desktop + phone). Stick overrides cursor while held."}
              </p>
            </div>

            <div className="mt-5 rounded-2xl bg-white/8 px-4 py-4">
              <SensitivityControl
                compact
                value={sensitivity}
                onChange={onSensitivityChange}
              />
            </div>

            <button
              type="button"
              className="btn-primary mt-5 w-full"
              onClick={() => setOpenSafe(false)}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function ModeOption({
  active,
  title,
  desc,
  onClick,
}: {
  active: boolean;
  title: string;
  desc: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={[
        "rounded-xl px-3 py-3 text-left transition",
        active
          ? "bg-[#5FD9C6]/20 ring-1 ring-[#5FD9C6]/50"
          : "bg-transparent hover:bg-white/[0.06]",
      ].join(" ")}
    >
      <span
        className={[
          "block font-[family-name:var(--font-space)] text-sm",
          active ? "text-[#5FD9C6]" : "text-white/85",
        ].join(" ")}
      >
        {title}
      </span>
      <span className="mt-0.5 block font-[family-name:var(--font-inter)] text-[11px] leading-snug text-white/45">
        {desc}
      </span>
    </button>
  );
}

/** Hook: load settings after mount (avoids SSR/localStorage mismatch). */
export function useSnakeSettings() {
  const [sensitivity, setSensitivity] = useState(TURN_SENSITIVITY_DEFAULT);
  const [steerMode, setSteerMode] = useState<SteerMode>("cursor");

  useEffect(() => {
    const s = loadSettings();
    setSensitivity(s.turnSensitivity);
    setSteerMode(s.steerMode);
  }, []);

  const updateSensitivity = (v: number) => {
    const next = saveSettings({ turnSensitivity: v });
    setSensitivity(next.turnSensitivity);
  };

  const updateSteerMode = (m: SteerMode) => {
    const next = saveSettings({ steerMode: m });
    setSteerMode(next.steerMode);
  };

  return {
    sensitivity,
    setSensitivity: updateSensitivity,
    steerMode,
    setSteerMode: updateSteerMode,
  } as const;
}

/** @deprecated use useSnakeSettings */
export function useTurnSensitivity() {
  const { sensitivity, setSensitivity } = useSnakeSettings();
  return { sensitivity, setSensitivity } as const;
}
