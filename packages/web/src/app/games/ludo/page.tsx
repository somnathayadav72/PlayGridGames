"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { GamePageEnter } from "@/components/GamePageEnter";
import { Navbar } from "@/components/Navbar";
import { RulesAccordion } from "@/components/RulesAccordion";
import { LudoGame } from "@/games/ludo/components/LudoGame";
import { SoloLudo } from "@/games/ludo/components/SoloLudo";
import { clearLudoSession, loadLudoSession } from "@/games/ludo/lib/session";

const LUDO_RULES = [
  "Roll a 6 (or 1 with house rules) to leave base",
  "Capture rivals on non-safe squares; stacks of 2+ block the path",
  "Safe stars protect tokens; finish all tokens to win (or 2 in quick mode)",
  "Offline: play vs 1 or 3 computers on this device — no server needed",
  "Online: 2–4 players with room codes; refresh can reconnect",
];

type Mode = "menu" | "solo1" | "solo3" | "create" | "join" | "resume";

export default function LudoPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<Mode>("menu");
  const [name, setName] = useState("You");
  const [joinCode, setJoinCode] = useState("");

  useEffect(() => {
    const s = loadLudoSession();
    if (s) {
      setName(s.name);
      setJoinCode(s.roomCode);
      setMode("resume");
    }
    setReady(true);
  }, []);

  const exitToMenu = () => {
    clearLudoSession();
    setMode("menu");
  };

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-white/50">
        Loading…
      </div>
    );
  }

  if (mode === "solo1") {
    return (
      <SoloLudo playerName={name.trim() || "You"} botCount={1} onExit={exitToMenu} />
    );
  }

  if (mode === "solo3") {
    return (
      <SoloLudo playerName={name.trim() || "You"} botCount={3} onExit={exitToMenu} />
    );
  }

  if (mode === "create") {
    return (
      <LudoGame
        playerName={name.trim() || "You"}
        initialMode="create"
        onExit={exitToMenu}
      />
    );
  }

  if (mode === "join" || mode === "resume") {
    return (
      <LudoGame
        playerName={name.trim() || "You"}
        initialMode="join"
        joinCode={joinCode.trim().toUpperCase()}
        onExit={exitToMenu}
        resuming={mode === "resume"}
      />
    );
  }

  return (
    <GamePageEnter>
      <div className="flex min-h-dvh flex-col overflow-y-auto safe-pb">
        <Navbar variant="game" showBack backHref="/" backLabel="Hub" />
        <main className="flex flex-1 items-center justify-center p-3 sm:p-6">
          <div className="modal-card">
            <p className="label">Classic multiplayer</p>
            <h1 className="mt-2 font-[family-name:var(--font-space)] text-3xl tracking-tight text-white sm:text-4xl">
              Ludo Arena
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-white/65">
              Race home online with friends, or practice offline against the computer — 1 bot or a
              full table of 3.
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
              <p className="label text-[10px] text-white/40">Offline</p>
              <button type="button" className="btn-primary w-full" onClick={() => setMode("solo1")}>
                Play vs 1 computer
              </button>
              <button type="button" className="btn-ghost w-full" onClick={() => setMode("solo3")}>
                Play vs 3 computers
              </button>

              <p className="label mt-3 text-[10px] text-white/40">Online</p>
              <button type="button" className="btn-ghost w-full" onClick={() => setMode("create")}>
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
              <button
                type="button"
                className="btn-ghost w-full text-white/55"
                onClick={() => router.push("/")}
              >
                Back to Play Grid Games
              </button>
            </div>

            <RulesAccordion title="Rules & tips" items={LUDO_RULES} />
          </div>
        </main>
      </div>
    </GamePageEnter>
  );
}
