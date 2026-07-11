"use client";

import { useState } from "react";
import { GamePageEnter } from "@/components/GamePageEnter";
import { Navbar } from "@/components/Navbar";
import { RulesAccordion } from "@/components/RulesAccordion";
import { HotseatMemory } from "@/games/memory/components/HotseatMemory";
import { MemoryGame } from "@/games/memory/components/MemoryGame";
import { SoloMemory } from "@/games/memory/components/SoloMemory";

const RULES = [
  "Flip two cards per turn — match a pair to score and go again",
  "Miss and it becomes the other player’s turn",
  "Most pairs when the board is clear wins",
  "Offline: vs computer, or pass-and-play with a friend on this device",
  "Online: 2 players with a room code",
];

type Mode = "menu" | "solo" | "hotseat" | "create" | "join";

export default function MemoryPage() {
  const [mode, setMode] = useState<Mode>("menu");
  const [name, setName] = useState("You");
  const [name2, setName2] = useState("Player 2");
  const [joinCode, setJoinCode] = useState("");

  const toMenu = () => setMode("menu");

  if (mode === "solo") {
    return <SoloMemory playerName={name.trim() || "You"} onExit={toMenu} />;
  }
  if (mode === "hotseat") {
    return (
      <HotseatMemory
        player1Name={name.trim() || "Player 1"}
        player2Name={name2.trim() || "Player 2"}
        onExit={toMenu}
      />
    );
  }
  if (mode === "create") {
    return (
      <MemoryGame
        playerName={name.trim() || "You"}
        initialMode="create"
        onExit={toMenu}
      />
    );
  }
  if (mode === "join") {
    return (
      <MemoryGame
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
            <p className="label">Match pairs</p>
            <h1 className="mt-2 font-[family-name:var(--font-space)] text-3xl tracking-tight text-white sm:text-4xl">
              Memory Flip
            </h1>
            <p className="mt-3 font-[family-name:var(--font-inter)] text-sm leading-relaxed text-white/65">
              Flip cards, remember positions, steal pairs. Play offline vs computer, pass-and-play,
              or online with a room code.
            </p>

            <label className="mt-6 block">
              <span className="label">Your name</span>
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
              <button type="button" className="btn-ghost w-full" onClick={() => setMode("hotseat")}>
                Pass & play (2 on this device)
              </button>
              <label className="block">
                <span className="label">Player 2 name (pass & play)</span>
                <input
                  value={name2}
                  onChange={(e) => setName2(e.target.value)}
                  maxLength={16}
                  className="field-input mt-2"
                  placeholder="Player 2"
                />
              </label>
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
            </div>

            <RulesAccordion title="How to play" items={RULES} />
          </div>
        </main>
      </div>
    </GamePageEnter>
  );
}
