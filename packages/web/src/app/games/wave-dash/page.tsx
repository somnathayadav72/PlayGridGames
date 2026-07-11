"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LEVELS } from "@game-arena/wave-shared";
import { GamePageEnter } from "@/components/GamePageEnter";
import { Navbar } from "@/components/Navbar";
import { RulesAccordion } from "@/components/RulesAccordion";
import { LevelSelect } from "@/games/wave/components/LevelSelect";
import { SoloWave } from "@/games/wave/components/SoloWave";
import { loadWaveBest } from "@/games/wave/lib/scores";

const WAVE_RULES = [
  "You always move forward automatically",
  "Hold (tap / space / ↑) to fly up at 45° · release to dive at 45°",
  "Hit blocks or spikes and you restart the attempt",
  "Reach the golden finish line to clear the level",
  "Ten levels — speed builds as you fly; later stages get denser",
  "Pause with P or Escape · Restart with R · Works offline",
];

type Mode = "menu" | "play";

export default function WaveDashPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("menu");
  const [startLevel, setStartLevel] = useState(0);
  const [selected, setSelected] = useState(0);
  const [bestMap] = useState(() => (typeof window !== "undefined" ? loadWaveBest() : { byLevel: {}, cleared: [], totalDeaths: 0 }));

  if (mode === "play") {
    return <SoloWave startLevel={startLevel} onExit={() => setMode("menu")} />;
  }

  return (
    <GamePageEnter>
      <div className="flex min-h-dvh flex-col overflow-y-auto safe-pb">
        <Navbar variant="game" showBack backHref="/" backLabel="Hub" />
        <main className="flex flex-1 items-center justify-center p-3 sm:p-6">
          <div className="modal-card">
            <p className="label">Geometry wave</p>
            <h1 className="mt-2 font-[family-name:var(--font-space)] text-3xl tracking-tight text-white sm:text-4xl">
              Wave Dash
            </h1>
            <p className="mt-3 font-[family-name:var(--font-inter)] text-sm leading-relaxed text-white/65">
              Hold to rise, release to fall — pure 45° rhythm through neon geometry. Ten levels,
              instant retries, phone and desktop.
            </p>

            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="label">Select level</p>
                <p className="font-[family-name:var(--font-inter)] text-[11px] tabular-nums text-white/40">
                  {bestMap.cleared.length}/10 cleared
                </p>
              </div>
              <LevelSelect
                activeIndex={selected}
                clearedIds={bestMap.cleared}
                onSelect={setSelected}
              />
            </div>

            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                className="btn-primary w-full"
                onClick={() => {
                  setStartLevel(selected);
                  setMode("play");
                }}
              >
                Play {String(selected + 1).padStart(2, "0")} · {LEVELS[selected]?.name ?? "level"}
              </button>
              <button
                type="button"
                className="btn-ghost w-full text-white/55"
                onClick={() => router.push("/")}
              >
                Back to Play Grid Games
              </button>
            </div>

            <RulesAccordion title="How to play" items={WAVE_RULES} />
          </div>
        </main>
      </div>
    </GamePageEnter>
  );
}
