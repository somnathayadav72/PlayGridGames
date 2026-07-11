"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { TURN_SENSITIVITY_DEFAULT } from "@snack/shared";
import { Navbar } from "@/components/Navbar";
import { GameCanvas } from "@/games/snake/components/GameCanvas";
import { MultiplayerGame } from "@/games/snake/components/MultiplayerGame";
import { SensitivityControl } from "@/games/snake/components/SensitivityControl";
import { loadSettings, saveSettings } from "@/games/snake/lib/settings";

type Mode = "menu" | "solo" | "create" | "join";

export default function SnakeGamePage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("menu");
  const [name, setName] = useState("You");
  const [joinCode, setJoinCode] = useState("");
  const [sensitivity, setSensitivity] = useState(TURN_SENSITIVITY_DEFAULT);

  useEffect(() => {
    setSensitivity(loadSettings().turnSensitivity);
  }, []);

  const toHub = () => router.push("/");
  const toMenu = () => setMode("menu");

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
    <div className="flex min-h-dvh flex-col overflow-y-auto safe-pb">
      <Navbar variant="game" showBack backHref="/" backLabel="Arena" />
      <main className="flex flex-1 items-center justify-center p-3 sm:p-6">
        <div className="modal-card">
          <p className="label">Shrinking Arena</p>
          <h1 className="mt-2 font-[family-name:var(--font-space)] text-3xl leading-tight tracking-tight text-white sm:text-4xl">
            Snake Arena
          </h1>
          <p className="mt-3 font-[family-name:var(--font-inter)] text-sm leading-relaxed text-white/65">
            Up to 4 players. Risk orbs near the void. Death feeds the arena. Survive the shrink.
          </p>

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
              Back to Game Arena
            </button>
          </div>

          <ul className="mt-6 space-y-2 font-[family-name:var(--font-inter)] text-xs text-white/45">
            <li>· Steer with ← → / A D, swipe, or on-screen buttons</li>
            <li>· Turn sensitivity is saved on this device</li>
            <li>· Edge food is worth more — risk it</li>
            <li>· Multiplayer needs the game server on :3001</li>
          </ul>
        </div>
      </main>
    </div>
  );
}
