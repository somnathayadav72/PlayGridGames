"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GamePageEnter } from "@/components/GamePageEnter";
import { Navbar } from "@/components/Navbar";
import { RulesAccordion } from "@/components/RulesAccordion";
import { PongGame } from "@/games/pong/components/PongGame";
import { SoloPong } from "@/games/pong/components/SoloPong";

const PONG_RULES = [
  "First to 7 points wins",
  "Online: 2 players · host is left (amber), guest is right (teal)",
  "Offline: you are right (teal), Computer is left (amber) — no server needed",
  "Move paddle: drag on the court, or W/S and ↑/↓",
  "Ball speeds up slightly on each paddle hit",
  "Online rooms need a short connection first — offline vs computer works anytime",
];

type Mode = "menu" | "solo" | "create" | "join";

export default function PongPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("menu");
  const [name, setName] = useState("You");
  const [joinCode, setJoinCode] = useState("");

  const toMenu = () => setMode("menu");

  if (mode === "solo") {
    return <SoloPong playerName={name.trim() || "You"} onExit={toMenu} />;
  }

  if (mode === "create") {
    return (
      <PongGame
        playerName={name.trim() || "You"}
        initialMode="create"
        onExit={toMenu}
      />
    );
  }

  if (mode === "join") {
    return (
      <PongGame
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
            <p className="label">Real-time rally</p>
            <h1 className="mt-2 font-[family-name:var(--font-space)] text-3xl tracking-tight text-white sm:text-4xl">
              Arena Pong
            </h1>
            <p className="mt-3 font-[family-name:var(--font-inter)] text-sm leading-relaxed text-white/65">
              Rally online with a friend, or practice offline against the computer. First to seven.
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

            <div className="mt-5 flex flex-col gap-2">
              <button type="button" className="btn-primary w-full" onClick={() => setMode("solo")}>
                Play vs computer
              </button>
              <button type="button" className="btn-ghost w-full" onClick={() => setMode("create")}>
                Create room (online)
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
              <button
                type="button"
                className="btn-ghost w-full text-white/55"
                onClick={() => router.push("/")}
              >
                Back to Play Grid Games
              </button>
            </div>

            <RulesAccordion title="How to play" items={PONG_RULES} />
          </div>
        </main>
      </div>
    </GamePageEnter>
  );
}
