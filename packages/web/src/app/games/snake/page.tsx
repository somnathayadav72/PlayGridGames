"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { TURN_SENSITIVITY_DEFAULT } from "@snack/shared";
import { GamePageEnter } from "@/components/GamePageEnter";
import { Navbar } from "@/components/Navbar";
import { RulesAccordion } from "@/components/RulesAccordion";
import { GameCanvas } from "@/games/snake/components/GameCanvas";
import { MultiplayerGame } from "@/games/snake/components/MultiplayerGame";
import { SensitivityControl } from "@/games/snake/components/SensitivityControl";
import { formatScore, loadSoloScores } from "@/games/snake/lib/scores";
import { loadSettings, saveSettings } from "@/games/snake/lib/settings";

const SNAKE_RULES = [
  "Aim 4 ways on screen (up/down/left/right) — or WASD / arrows / D-pad. Snake turns to face that side.",
  "Turn sensitivity and solo best are saved on this device",
  "Edge food is worth more — risk it near the void",
  "Arena shrinks over time — last snake alive wins online",
  "Solo practice works offline; online multiplayer needs a short connection first",
];

type Mode = "menu" | "solo" | "create" | "join";

export default function SnakeGamePage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("menu");
  const [name, setName] = useState("You");
  const [joinCode, setJoinCode] = useState("");
  const [sensitivity, setSensitivity] = useState(TURN_SENSITIVITY_DEFAULT);
  const [bestScore, setBestScore] = useState(0);

  useEffect(() => {
    setSensitivity(loadSettings().turnSensitivity);
    setBestScore(loadSoloScores().bestScore);
  }, []);

  const toHub = () => router.push("/");
  const toMenu = () => {
    setBestScore(loadSoloScores().bestScore);
    setMode("menu");
  };

  if (mode === "solo") {
    return <GameCanvas playerName={name.trim() || "You"} onExit={toMenu} />;
  }

  if (mode === "create") {
    return (
      <MultiplayerGame
        playerName={name.trim() || "You"}
        initialMode="create"
        onExit={toMenu}
      />
    );
  }

  if (mode === "join") {
    return (
      <MultiplayerGame
        playerName={name.trim() || "You"}
        initialMode="join"
        joinCode={joinCode.trim().toUpperCase()}
        onExit={toMenu}
      />
    );
  }

  return (
    <GamePageEnter>
    <div className="flex min-h-dvh flex-col overflow-y-auto safe-pb">
      <Navbar variant="game" showBack backHref="/" backLabel="Hub" />
      <main className="flex flex-1 items-center justify-center p-3 sm:p-6">
        <div className="modal-card">
          <p className="label">Shrinking Arena</p>
          <h1 className="mt-2 font-[family-name:var(--font-space)] text-3xl leading-tight tracking-tight text-white sm:text-4xl">
            Snake Arena
          </h1>
          <p className="mt-3 font-[family-name:var(--font-inter)] text-sm leading-relaxed text-white/65">
            Up to 4 players. Risk orbs near the void. Death feeds the arena. Survive the shrink.
          </p>

          <div className="mt-4 flex items-center justify-between rounded-2xl bg-white/8 px-4 py-3">
            <div>
              <p className="label text-[10px]">Solo best (this device)</p>
              <p className="mt-0.5 font-[family-name:var(--font-inter)] text-xs text-white/45">
                Offline practice only
              </p>
            </div>
            <p className="score-num tabular-nums text-2xl leading-none text-[#FFE9A8]">
              {formatScore(bestScore)}
            </p>
          </div>

          <label className="mt-6 block">
            <span className="label">Display name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={16}
              className="field-input mt-2"
              placeholder="Your name"
            />
          </label>

          <div className="mt-4 rounded-2xl bg-white/8 px-4 py-4">
            <SensitivityControl
              value={sensitivity}
              onChange={(v) => {
                setSensitivity(v);
                saveSettings({ turnSensitivity: v });
              }}
            />
          </div>

          <div className="mt-5 flex flex-col gap-2">
            <button type="button" className="btn-primary w-full" onClick={() => setMode("create")}>
              Create room
            </button>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={8}
                placeholder="CODE"
                className="field-input field-input--code min-w-0 flex-1"
                autoCapitalize="characters"
                autoCorrect="off"
                enterKeyHint="go"
              />
              <button
                type="button"
                className="btn-ghost w-full shrink-0 px-5 sm:w-auto"
                disabled={joinCode.trim().length < 4}
                onClick={() => setMode("join")}
              >
                Join
              </button>
            </div>
            <button type="button" className="btn-ghost w-full" onClick={() => setMode("solo")}>
              Solo practice (offline)
            </button>
            <button type="button" className="btn-ghost w-full text-white/55" onClick={toHub}>
              Back to Play Grid Games
            </button>
          </div>

          <RulesAccordion title="How to play" items={SNAKE_RULES} />
        </div>
      </main>
    </div>
    </GamePageEnter>
  );
}
