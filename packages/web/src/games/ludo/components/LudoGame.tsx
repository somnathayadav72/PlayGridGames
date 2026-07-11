"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  COLOR_HEX,
  COLOR_OPTIONS,
  type ColorId,
  type LegalMove,
  type LudoPlayer,
  type LudoRoomPublic,
  type LudoSnapshot,
} from "@game-arena/ludo-shared";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Dice } from "@/games/ludo/components/Dice";
import { LudoBoard, type TokenAnim } from "@/games/ludo/components/LudoBoard";
import { TurnTimer } from "@/games/ludo/components/TurnTimer";
import { getLudoSocket } from "@/games/ludo/lib/socket";
import {
  clearLudoSession,
  loadLudoPrefs,
  loadLudoSession,
  saveLudoPrefs,
  saveLudoSession,
} from "@/games/ludo/lib/session";

type Props = {
  playerName: string;
  initialMode: "create" | "join";
  joinCode?: string;
  onExit: () => void;
  /** Auto-rejoin after refresh */
  resuming?: boolean;
};

export function LudoGame({
  playerName,
  initialMode,
  joinCode,
  onExit,
  resuming = false,
}: Props) {
  const [room, setRoom] = useState<LudoRoomPublic | null>(null);
  const [snap, setSnap] = useState<LudoSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [starting, setStarting] = useState(false);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [diceSpin, setDiceSpin] = useState(false);
  const [displayDice, setDisplayDice] = useState<number | null>(null);
  const [anim, setAnim] = useState<TokenAnim | null>(null);
  const [displayPlayers, setDisplayPlayers] = useState<LudoPlayer[]>([]);
  const [autoRoll, setAutoRoll] = useState(false);
  const pendingSnap = useRef<LudoSnapshot | null>(null);
  const prevSnapRef = useRef<LudoSnapshot | null>(null);
  const animatingRef = useRef(false);
  const diceSpinRef = useRef(false);
  const latestSnapRef = useRef<LudoSnapshot | null>(null);
  /** true = allowed to auto-roll once when we next enter "your roll" */
  const autoRollArmedRef = useRef(true);

  useEffect(() => {
    setAutoRoll(loadLudoPrefs().autoRoll);
  }, []);

  useEffect(() => {
    const s = getLudoSocket();
    const session = loadLudoSession();
    const storedId = session?.playerId;

    const persist = (pid: string, code: string) => {
      saveLudoSession({
        playerId: pid,
        roomCode: code,
        name: playerName.trim() || "You",
      });
    };

    const onConnect = () => {
      setConnected(true);
      setError(null);
      // Prefer rejoin when we have a room code (join or resume after refresh)
      if (initialMode === "join" || resuming) {
        const code = (joinCode || session?.roomCode || "").trim().toUpperCase();
        s.emit(
          "room:join",
          {
            code,
            name: playerName,
            playerId: storedId ?? undefined,
          },
          (res) => {
            if (!res?.ok) {
              clearLudoSession();
              setError(
                resuming
                  ? (res && "error" in res ? res.error : "Session expired — join again")
                  : res && "error" in res
                    ? res.error
                    : "Couldn’t join. Check the code and try again.",
              );
              return;
            }
            setPlayerId(res.playerId);
            persist(res.playerId, res.code);
          },
        );
      } else {
        s.emit("room:create", { name: playerName, playerId: storedId ?? undefined }, (res) => {
          if (!res?.ok) {
            setError(res && "error" in res ? res.error : "Couldn’t create the room. Try again.");
            return;
          }
          setPlayerId(res.playerId);
          persist(res.playerId, res.code);
        });
      }
    };

    const onRoom = (st: LudoRoomPublic) => {
      setRoom(st);
      setPlayerId(st.youId);
      persist(st.youId, st.code);
    };

    const onSnap = (sn: LudoSnapshot) => {
      latestSnapRef.current = sn;

      // Mid-animation: hold authoritative snap until path animation finishes
      if (animatingRef.current) {
        pendingSnap.current = sn;
        return;
      }

      const prev = prevSnapRef.current;

      // Animate only from server lastMove (correct path). Never invent paths from pos.
      const lm = sn.lastMove;
      const isNewMove =
        lm &&
        lm.path.length > 1 &&
        (!prev?.lastMove ||
          prev.lastMove.tokenId !== lm.tokenId ||
          prev.lastMove.path.join() !== lm.path.join());

      if (isNewMove && lm && prev) {
        const mover = prev.players.find((p) => p.id === lm.playerId);
        const tok = mover?.tokens.find((t) => t.id === lm.tokenId);
        if (mover && tok) {
          pendingSnap.current = sn;
          animatingRef.current = true;
          // Keep pieces at pre-move positions while the token animates along lastMove.path
          setDisplayPlayers(prev.players);
          setAnim({
            tokenId: lm.tokenId,
            seatIndex: mover.seatIndex,
            tokenIndex: tok.index,
            path: lm.path,
            color: COLOR_HEX[mover.colorId],
          });
          if (sn.diceValue != null) setDisplayDice(sn.diceValue);
          prevSnapRef.current = sn;
          return;
        }
      }

      prevSnapRef.current = sn;
      setSnap(sn);
      setDisplayPlayers(sn.players);
      if (!diceSpinRef.current) {
        setDisplayDice(sn.diceValue);
      } else if (sn.diceValue != null) {
        setDisplayDice(sn.diceValue);
      }
    };

    const onErr = (p: { message: string }) => setError(p.message);

    s.on("connect", onConnect);
    s.on("disconnect", () => setConnected(false));
    s.on("room:state", onRoom);
    s.on("game:snapshot", onSnap);
    s.on("room:error", onErr);
    if (s.connected) onConnect();
    else s.connect();

    return () => {
      s.off("connect", onConnect);
      s.off("room:state", onRoom);
      s.off("game:snapshot", onSnap);
      s.off("room:error", onErr);
      // Do NOT room:leave on unmount — refresh/disconnect is soft-leave on server
    };
  }, [initialMode, joinCode, playerName, resuming]);

  const finishAnim = useCallback(() => {
    animatingRef.current = false;
    setAnim(null);
    const held = pendingSnap.current;
    pendingSnap.current = null;
    if (held) {
      latestSnapRef.current = held;
      prevSnapRef.current = held;
      setSnap(held);
      setDisplayPlayers(held.players);
      setDisplayDice(held.diceValue);
    }
  }, []);

  const isHost = room?.youId === room?.hostId;
  const inLobby = !room || room.status === "lobby";
  const playing = room?.status === "playing" || snap?.status === "playing";
  const finished = room?.status === "finished" || snap?.status === "finished";

  const you = useMemo(() => room?.players.find((p) => p.id === room.youId), [room]);

  const currentPlayer = useMemo(() => {
    if (!snap) return null;
    return snap.players.find((p) => p.seatIndex === snap.currentSeat) ?? null;
  }, [snap]);

  const isMyTurn = !!(snap && playerId && currentPlayer?.id === playerId && !anim);

  const legalMoves: LegalMove[] =
    snap && isMyTurn && snap.phase === "select" && !anim ? snap.legalMoves : [];

  const onPickColor = (colorId: ColorId) => {
    getLudoSocket().emit("lobby:setColor", { colorId }, (res) => {
      if (!res?.ok) setError(res?.error ?? "Could not set color");
    });
  };

  const onStart = () => {
    setStarting(true);
    getLudoSocket().emit("room:start", (res) => {
      setStarting(false);
      if (!res?.ok) setError(res?.error ?? "Could not start");
    });
  };

  const onRoll = useCallback(() => {
    const sn = latestSnapRef.current;
    const me = sn?.players.find((p) => p.seatIndex === sn.currentSeat);
    const myTurn = !!(sn && playerId && me?.id === playerId && !animatingRef.current);
    if (!myTurn || sn?.phase !== "roll" || diceSpinRef.current) return;

    diceSpinRef.current = true;
    autoRollArmedRef.current = false;
    setDiceSpin(true);
    getLudoSocket().emit("dice:roll", (res) => {
      if (res?.face != null) setDisplayDice(res.face);
      setTimeout(() => {
        diceSpinRef.current = false;
        setDiceSpin(false);
        const latest = latestSnapRef.current;
        setDisplayDice(
          latest?.diceValue ?? (latest?.phase === "select" ? res?.face ?? null : null),
        );
      }, 650);
    });
  }, [playerId]);

  // Re-arm auto-roll when it's not our roll phase (next time we can fire once)
  useEffect(() => {
    if (!isMyTurn || snap?.phase !== "roll") {
      autoRollArmedRef.current = true;
    }
  }, [isMyTurn, snap?.phase, snap?.currentSeat]);

  // Auto-roll when enabled and it's your turn to roll
  useEffect(() => {
    if (!autoRoll || finished) return;
    if (!isMyTurn || snap?.phase !== "roll" || diceSpin || anim) return;
    if (!autoRollArmedRef.current) return;
    autoRollArmedRef.current = false;
    const t = window.setTimeout(() => onRoll(), 400);
    return () => window.clearTimeout(t);
  }, [autoRoll, isMyTurn, snap?.phase, snap?.currentSeat, diceSpin, anim, finished, onRoll]);

  const runMove = useCallback(
    (tokenId: string) => {
      if (!snap || !isMyTurn || snap.phase !== "select" || anim) return;
      const move = snap.legalMoves.find((m) => m.tokenId === tokenId);
      if (!move) return;
      // Server applies move and returns lastMove path — onSnap starts animation
      getLudoSocket().emit("token:move", { tokenId });
    },
    [snap, isMyTurn, anim],
  );

  const onTokenClick = useCallback(
    (tokenId: string) => {
      runMove(tokenId);
    },
    [runMove],
  );

  const onPlayAgain = () => {
    getLudoSocket().emit("room:playAgain", (res) => {
      if (!res?.ok) setError(res?.error ?? "Could not restart");
    });
  };

  const onLeave = () => {
    getLudoSocket().emit("room:leave");
    clearLudoSession();
    onExit();
  };

  // ——— Lobby ———
  if (inLobby && !playing) {
    return (
      <div className="flex min-h-dvh flex-col overflow-y-auto safe-pb">
        <Navbar variant="game" showBack backHref="/games/ludo" backLabel="Menu" />
        <main className="flex flex-1 items-center justify-center p-3 sm:p-6">
          {!connected && !error ? (
            <div className="modal-card text-center">
              <p className="font-[family-name:var(--font-space)] text-lg text-white">
                {resuming ? "Rejoining your game…" : "Getting you into the arena…"}
              </p>
              <p className="mt-2 font-[family-name:var(--font-inter)] text-sm text-white/55">
                {resuming
                  ? "Hold on — we’re putting you back at the table."
                  : "This can take a few seconds if the lobby is waking up. Hang tight."}
              </p>
            </div>
          ) : error && !room ? (
            <div className="modal-card text-center">
              <p className="font-[family-name:var(--font-space)] text-lg text-white">Couldn’t connect</p>
              <p className="mt-2 font-[family-name:var(--font-inter)] text-sm text-[#E85D75]">{error}</p>
              {resuming && (
                <p className="mt-2 font-[family-name:var(--font-inter)] text-xs text-white/45">
                  The room may have closed after everyone left. Start a new one from the menu.
                </p>
              )}
              <button type="button" className="btn-primary mt-4 w-full" onClick={onLeave}>
                Back to menu
              </button>
            </div>
          ) : room ? (
            <div className="modal-card max-h-[min(88dvh,720px)] overflow-y-auto">
              <p className="label">Ludo lobby</p>
              <h2 className="mt-1 font-[family-name:var(--font-space)] text-3xl text-white">
                Code <span className="tracking-[0.2em] text-[#FFE9A8]">{room.code}</span>
              </h2>
              <p className="mt-2 text-sm text-white/60">
                2–4 players. Pick a unique color. Host starts when ready.
              </p>

              <ul className="mt-5 space-y-2">
                {room.players.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between rounded-2xl bg-white/8 px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="inline-block h-3 w-3 rounded-full"
                        style={{ background: COLOR_HEX[p.colorId] }}
                      />
                      <span className="font-[family-name:var(--font-space)] text-white">
                        {p.name}
                        {p.id === room.youId ? " (you)" : ""}
                        {p.id === room.hostId ? " · host" : ""}
                      </span>
                    </div>
                    <span className="text-xs text-white/45">
                      {p.connected ? "ready" : "offline"}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-4">
                <p className="label mb-2">Your color</p>
                <div className="flex flex-wrap gap-2">
                  {COLOR_OPTIONS.map((c) => {
                    const taken = room.players.some(
                      (p) => p.colorId === c.id && p.id !== room.youId,
                    );
                    const selected = you?.colorId === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        disabled={taken}
                        title={c.label}
                        onClick={() => onPickColor(c.id)}
                        className="h-10 w-10 rounded-full border-2 transition disabled:opacity-30"
                        style={{
                          background: c.hex,
                          borderColor: selected ? "#fff" : "transparent",
                          boxShadow: selected ? `0 0 0 2px ${c.hex}` : undefined,
                        }}
                      />
                    );
                  })}
                </div>
              </div>

              {isHost && (
                <div className="mt-4 space-y-3 rounded-2xl bg-white/8 px-4 py-3">
                  <p className="label">House rules (host)</p>
                  <label className="field-check-row">
                    <span>Enter on 1 or 6</span>
                    <input
                      type="checkbox"
                      className="field-check"
                      checked={room.houseRules.enterOnOneOrSix}
                      onChange={(e) =>
                        getLudoSocket().emit("lobby:setHouseRules", {
                          enterOnOneOrSix: e.target.checked,
                        })
                      }
                    />
                  </label>
                  <label className="field-check-row">
                    <span>Quick mode (2 tokens to win)</span>
                    <input
                      type="checkbox"
                      className="field-check"
                      checked={room.houseRules.quickMode}
                      onChange={(e) =>
                        getLudoSocket().emit("lobby:setHouseRules", {
                          quickMode: e.target.checked,
                        })
                      }
                    />
                  </label>
                </div>
              )}

              {error && <p className="mt-3 text-sm text-[#E85D75]">{error}</p>}

              <div className="mt-6 flex flex-col gap-2">
                {isHost ? (
                  <button
                    type="button"
                    className="btn-primary w-full disabled:opacity-50"
                    disabled={
                      starting ||
                      room.players.filter((p) => p.connected).length < room.minPlayers
                    }
                    onClick={onStart}
                  >
                    {starting ? "Starting…" : "Start match"}
                  </button>
                ) : (
                  <p className="text-center text-sm text-white/55">Waiting for host…</p>
                )}
                <button type="button" className="btn-ghost w-full" onClick={onLeave}>
                  Leave
                </button>
              </div>
            </div>
          ) : null}
        </main>
      </div>
    );
  }

  const boardPlayers = displayPlayers.length ? displayPlayers : snap?.players ?? [];
  const turnColor = currentPlayer ? COLOR_HEX[currentPlayer.colorId] : "#FFE9A8";
  const roster = snap?.players ?? room?.players ?? [];

  const hintText =
    isMyTurn && snap?.phase === "select" && legalMoves.length > 0
      ? "Tap a glowing piece"
      : isMyTurn && snap?.phase === "roll" && !autoRoll
        ? "Tap the dice to roll"
        : isMyTurn && snap?.phase === "roll" && autoRoll
          ? "Auto-rolling…"
          : "\u00a0";

  const showHint =
    (isMyTurn && snap?.phase === "roll" && !diceSpin && !anim) ||
    (isMyTurn && snap?.phase === "select" && legalMoves.length > 0 && !anim);

  const playerCards = (
    <div className="flex w-full flex-col gap-2">
      {roster.map((p) => {
        const active = currentPlayer?.id === p.id;
        return (
          <div
            key={p.id}
            className={[
              "rounded-2xl px-3 py-2.5 text-xs transition",
              active ? "bg-white/16 ring-1 ring-[#FFE9A8]/40" : "bg-white/8",
            ].join(" ")}
            style={{ borderLeft: `3px solid ${COLOR_HEX[p.colorId as ColorId]}` }}
          >
            <div className="font-[family-name:var(--font-space)] text-sm text-white">
              {p.name}
              {p.id === playerId ? " · you" : ""}
            </div>
            <div className="mt-0.5 text-white/50">
              {"finishedCount" in p ? p.finishedCount : 0}/4 home
            </div>
          </div>
        );
      })}
    </div>
  );

  const turnLabel = finished
    ? "Match over"
    : currentPlayer
      ? isMyTurn
        ? "Your turn"
        : `${currentPlayer.name}'s turn`
      : "…";

  return (
    <div className="relative flex h-dvh max-h-dvh flex-col overflow-hidden">
      {/* Single slim top strip: nav + turn + timer (no big card) */}
      <header className="mx-auto flex w-full max-w-6xl shrink-0 items-center gap-2 px-3 py-2 sm:gap-3 sm:px-4">
        <Link
          href="/"
          className="shrink-0 rounded-lg bg-white/10 px-2.5 py-1.5 font-[family-name:var(--font-inter)] text-[11px] text-white/80 backdrop-blur-md hover:bg-white/16"
        >
          ← Hub
        </Link>

        <div
          className="flex min-w-0 flex-1 items-center gap-2 rounded-xl bg-white/[0.07] px-2.5 py-1.5 backdrop-blur-md sm:gap-3 sm:px-3"
          style={{
            boxShadow: isMyTurn ? `inset 0 0 0 1px ${turnColor}55` : undefined,
          }}
        >
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ background: currentPlayer ? turnColor : "rgba(255,255,255,0.25)" }}
          />
          <p className="min-w-0 truncate font-[family-name:var(--font-space)] text-sm text-white">
            {turnLabel}
            {showHint ? (
              <span className="font-[family-name:var(--font-inter)] font-normal text-[#FFE9A8]/90">
                {" · "}
                {hintText}
              </span>
            ) : snap?.lastEvent ? (
              <span className="font-[family-name:var(--font-inter)] font-normal text-white/40">
                {" · "}
                {snap.lastEvent}
              </span>
            ) : null}
          </p>
          <div className="ml-auto shrink-0">
            <TurnTimer
              compact
              deadline={finished ? null : (snap?.turnDeadline ?? null)}
              active={snap?.status === "playing" && !finished}
            />
          </div>
        </div>
      </header>

      {/* Main: board + side / bottom controls — no page scroll needed */}
      <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-2 px-3 pb-2 sm:flex-row sm:items-stretch sm:gap-4 sm:px-4 sm:pb-3">
        {/* Board grows to fill remaining height */}
        <div className="flex min-h-0 min-w-0 flex-1 items-center justify-center">
          <div className="aspect-square h-auto max-h-full w-full max-w-[min(100%,calc(100dvh-6.5rem))] sm:max-w-[min(100%,calc(100dvh-5.5rem))]">
            <LudoBoard
              players={boardPlayers}
              legalMoves={legalMoves}
              selectedTokenId={null}
              onTokenClick={onTokenClick}
              youId={playerId}
              anim={anim}
              onAnimEnd={finishAnim}
            />
          </div>
        </div>

        {/* Side panel (desktop right) / bottom strip (mobile) */}
        <aside
          className="flex shrink-0 flex-row items-center gap-2 rounded-2xl bg-white/[0.05] p-2 sm:w-[148px] sm:flex-col sm:items-stretch sm:justify-center sm:gap-4 sm:bg-transparent sm:p-0"
          style={{
            paddingBottom: "max(0.5rem, env(safe-area-inset-bottom, 0px))",
          }}
        >
          <div className="flex shrink-0 flex-col items-center gap-2 sm:pt-1">
            <Dice
              value={displayDice}
              spinning={diceSpin}
              disabled={!isMyTurn || snap?.phase !== "roll" || !!anim || autoRoll}
              active={!!(isMyTurn && snap?.phase === "roll" && !autoRoll)}
              onRoll={onRoll}
            />
            <label className="field-check-row w-full max-w-[9.5rem] justify-between gap-2 rounded-xl bg-white/8 px-2.5 py-2 text-[11px] sm:text-xs">
              <span className="text-white/75">Auto-roll</span>
              <input
                type="checkbox"
                className="field-check"
                checked={autoRoll}
                onChange={(e) => {
                  const on = e.target.checked;
                  setAutoRoll(on);
                  saveLudoPrefs({ autoRoll: on });
                  if (on) autoRollArmedRef.current = true;
                }}
                aria-label="Auto-roll dice on your turn"
              />
            </label>
          </div>
          <div className="min-w-0 flex-1 overflow-x-auto sm:flex-none sm:overflow-visible">
            {/* Mobile: horizontal player chips; desktop: stacked */}
            <div className="flex gap-2 pb-0.5 sm:hidden">
              {roster.map((p) => {
                const active = currentPlayer?.id === p.id;
                return (
                  <div
                    key={p.id}
                    className={[
                      "min-w-[84px] shrink-0 rounded-2xl px-2.5 py-2 text-center text-[11px]",
                      active ? "bg-white/16 ring-1 ring-[#FFE9A8]/40" : "bg-white/8",
                    ].join(" ")}
                    style={{ borderTop: `3px solid ${COLOR_HEX[p.colorId as ColorId]}` }}
                  >
                    <div className="truncate font-[family-name:var(--font-space)] text-white">
                      {p.name}
                      {p.id === playerId ? " · you" : ""}
                    </div>
                    <div className="text-white/45">
                      {"finishedCount" in p ? p.finishedCount : 0}/4
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="hidden sm:block">{playerCards}</div>
          </div>
        </aside>
      </div>

      {finished && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#1A0F1F]/45 p-4 backdrop-blur-[2px]">
          <div className="modal-card w-full max-w-md text-center">
            <p className="label">Results</p>
            <h2 className="mt-1 font-[family-name:var(--font-space)] text-3xl text-white">
              Game over
            </h2>
            <ol className="mt-4 space-y-2 text-left">
              {(snap?.winners ?? []).map((id, i) => {
                const p = boardPlayers.find((x) => x.id === id);
                return (
                  <li key={id} className="flex justify-between rounded-xl bg-white/8 px-4 py-2">
                    <span>
                      {i + 1}. {p?.name ?? id}
                      {id === playerId ? " (you)" : ""}
                    </span>
                  </li>
                );
              })}
            </ol>
            <div className="mt-5 flex flex-col gap-2">
              {isHost && (
                <button type="button" className="btn-primary w-full" onClick={onPlayAgain}>
                  Play again
                </button>
              )}
              <button type="button" className="btn-ghost w-full" onClick={onLeave}>
                Leave
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


