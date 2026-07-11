"use client";

import { useEffect, useState } from "react";
import { TURN_SENSITIVITY_DEFAULT } from "@snack/shared";
import { SensitivityControl } from "@/games/snake/components/SensitivityControl";
import { loadSettings, saveSettings } from "@/games/snake/lib/settings";

type Props = {
  sensitivity: number;
  onSensitivityChange: (v: number) => void;
  /** e.g. pause solo game while settings is open */
  onOpenChange?: (open: boolean) => void;
};

export function SettingsButton({ sensitivity, onSensitivityChange, onOpenChange }: Props) {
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
            className="modal-card w-[min(92vw,360px)]"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="label">Settings</p>
            <h2 className="mt-1 font-[family-name:var(--font-space)] text-2xl text-white">
              Controls
            </h2>
            <p className="mt-2 font-[family-name:var(--font-inter)] text-sm text-white/55">
              How quickly your snake turns toward the direction you aim.
            </p>

            <div className="mt-5 rounded-2xl bg-white/8 px-4 py-4">
              <SensitivityControl
                compact
                value={sensitivity}
                onChange={(v) => {
                  onSensitivityChange(v);
                }}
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

/** Hook: load sensitivity after mount (avoids SSR/localStorage mismatch). */
export function useTurnSensitivity() {
  const [sensitivity, setSensitivity] = useState(TURN_SENSITIVITY_DEFAULT);

  useEffect(() => {
    setSensitivity(loadSettings().turnSensitivity);
  }, []);

  const update = (v: number) => {
    const next = saveSettings({ turnSensitivity: v });
    setSensitivity(next.turnSensitivity);
  };

  return { sensitivity, setSensitivity: update } as const;
}
