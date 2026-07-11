"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GamePageEnter } from "@/components/GamePageEnter";
import { Navbar } from "@/components/Navbar";
import { RulesAccordion } from "@/components/RulesAccordion";
import { SoloTtt } from "@/games/ttt/components/SoloTtt";
import { TttGame } from "@/games/ttt/components/TttGame";

const RULES = [
  "Get three of your marks in a row — horizontal, vertical, or diagonal",
  "Offline: you are X (goes first) vs Computer as O",
  "Online: host is X, guest is O — share a room code",
  "Draw if the board fills with no winner",
];

type Mode = "menu" | "solo" | "create" | "join";

export default function TttPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("menu");
  const [name, setName] = useState("You");
  const [joinCode, setJoinCode] = useState("");

  const toMenu = () => setMode("menu");

  if (mode === "solo") {
    return <SoloTtt playerName={name.trim() || "You"} onExit={toMenu} />;
  }

  if (mode === "create") {
    return (
      <TttGame
        playerName={name.trim() || "You"}
        initialMode="create"
        onExit={toMenu}
      />
    );
  }

  if (mode === "join") {
    return (
      <TttGame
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
            <p className="label">Classic grid battle</p>
            <h1 className="mt-2 font-[family-name:var(--font-space)] text-3xl tracking-tight text-white sm:text-4xl">
              Grid Tac Toe
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-white/65">
              Three in a line. Play offline against the computer, or challenge a friend with a room
              code.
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

            <RulesAccordion title="How to play" items={RULES} />
          </div>
        </main>
      </div>
    </GamePageEnter>
  );
}
