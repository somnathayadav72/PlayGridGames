"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { LudoGame } from "@/games/ludo/components/LudoGame";
import { clearLudoSession, loadLudoSession } from "@/games/ludo/lib/session";

type Mode = "menu" | "create" | "join" | "resume";

export default function LudoPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<Mode>("menu");
  const [name, setName] = useState("You");
  const [joinCode, setJoinCode] = useState("");

  // Restore in-progress session after refresh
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
    <div className="flex min-h-dvh flex-col overflow-y-auto safe-pb">
      <Navbar variant="game" showBack backHref="/" backLabel="Arena" />
      <main className="flex flex-1 items-center justify-center p-3 sm:p-6">
        <div className="modal-card">
          <p className="label">Classic multiplayer</p>
          <h1 className="mt-2 font-[family-name:var(--font-space)] text-3xl tracking-tight text-white sm:text-4xl">
            Ludo Arena
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-white/65">
            2–4 players. Roll a six to leave base. Capture, block, and race home. Choose your color
            in the lobby.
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
            <button
              type="button"
              className="btn-ghost w-full text-white/55"
              onClick={() => router.push("/")}
            >
              Back to Game Arena
            </button>
          </div>

          <ul className="mt-6 space-y-2 text-xs text-white/45">
            <li>· Refresh keeps you in the same room (reconnect)</li>
            <li>· 6 color choices — 4 unique seats max</li>
            <li>· House rules: enter on 1/6, quick mode</li>
          </ul>
        </div>
      </main>
    </div>
  );
}
