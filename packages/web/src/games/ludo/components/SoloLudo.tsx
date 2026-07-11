"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  COLOR_HEX,
  type ColorId,
  type LegalMove,
  type LudoPlayer,
  type LudoSnapshot,
} from "@game-arena/ludo-shared";
import { Dice } from "@/games/ludo/components/Dice";
import { LudoBoard, type TokenAnim } from "@/games/ludo/components/LudoBoard";
import { TurnTimer } from "@/games/ludo/components/TurnTimer";
import {
  createSoloEngine,
  currentSoloPlayer,
  isBotId,
  restartSolo,
  snapshotSolo,
  soloAutoResolveHuman,
  soloBotSelect,
  soloMove,
  soloRoll,
  type SoloEngine,
} from "@/games/ludo/lib/soloEngine";

type Props = {
  playerName: string;
  /** 1 = 2-player (you + 1 bot), 3 = 4-player (you + 3 bots) */
  botCount: 1 | 3;
  onExit: () => void;
};

function deepPlayers(players: LudoPlayer[]): LudoPlayer[] {
  return players.map((p) => ({ ...p, tokens: p.tokens.map((t) => ({ ...t })) }));
}

export function SoloLudo({ playerName, botCount, onExit }: Props) {
  const engineRef = useRef<SoloEngine>(createSoloEngine(playerName, botCount));
  const [snap, setSnap] = useState<LudoSnapshot>(() => snapshotSolo(engineRef.current));
  const [diceSpin, setDiceSpin] = useState(false);
  const [displayDice, setDisplayDice] = useState<number | null>(null);
  const [anim, setAnim] = useState<TokenAnim | null>(null);
  const [displayPlayers, setDisplayPlayers] = useState<LudoPlayer[]>(() =>
    deepPlayers(engineRef.current.game.players),
  );
  const animatingRef = useRef(false);
  const diceSpinRef = useRef(false);
  const botBusyRef = useRef(false);
  const prevSnapRef = useRef<LudoSnapshot>(snapshotSolo(engineRef.current));
  const humanId = engineRef.current.humanId;

  /**
   * Publish engine state. If a new lastMove path exists, freeze the board on
   * *pre-move* positions and run path animation (never flash the destination).
   */
  const publish = useCallback(() => {
    if (animatingRef.current) return;

    const next = snapshotSolo(engineRef.current);
    const prev = prevSnapRef.current;
    const lm = next.lastMove;
    const isNewMove =
      !!lm &&
      lm.path.length > 1 &&
      (!prev.lastMove ||
        prev.lastMove.tokenId !== lm.tokenId ||
        prev.lastMove.path.join() !== lm.path.join());

    if (isNewMove && lm) {
      const mover = prev.players.find((p) => p.id === lm.playerId);
      const tok = mover?.tokens.find((t) => t.id === lm.tokenId);
      if (mover && tok) {
        animatingRef.current = true;
        // Board stays on pre-move layout while the token tweens along the path
        setDisplayPlayers(deepPlayers(prev.players));
        setAnim({
          tokenId: lm.tokenId,
          seatIndex: mover.seatIndex,
          tokenIndex: tok.index,
          path: lm.path,
          color: COLOR_HEX[mover.colorId as ColorId],
        });
        setSnap(next);
        if (next.diceValue != null) setDisplayDice(next.diceValue);
        prevSnapRef.current = next;
        return;
      }
    }

    prevSnapRef.current = next;
    setSnap(next);
    setDisplayPlayers(deepPlayers(next.players));
    if (!diceSpinRef.current) setDisplayDice(next.diceValue);
  }, []);

  const finishAnim = useCallback(() => {
    animatingRef.current = false;
    setAnim(null);
    const s = snapshotSolo(engineRef.current);
    prevSnapRef.current = s;
    setDisplayPlayers(deepPlayers(s.players));
    setDisplayDice(s.diceValue);
    setSnap(s);
  }, []);

  const currentPlayer = useMemo(() => {
    return snap.players.find((p) => p.seatIndex === snap.currentSeat) ?? null;
  }, [snap]);

  const isMyTurn = !!(
    currentPlayer?.id === humanId &&
    !anim &&
    snap.status === "playing"
  );

  const legalMoves: LegalMove[] =
    isMyTurn && snap.phase === "select" && !anim ? snap.legalMoves : [];

  // Always draw frozen/display layout (pre-move while animating)
  const boardPlayers = displayPlayers;
  const finished = snap.status === "finished";

  const onRoll = useCallback(() => {
    const eng = engineRef.current;
    const cur = currentSoloPlayer(eng);
    if (!cur || cur.id !== humanId) return;
    if (eng.game.phase !== "roll" || diceSpinRef.current || animatingRef.current) return;
    if (eng.game.status !== "playing") return;

    diceSpinRef.current = true;
    setDiceSpin(true);
    const res = soloRoll(eng, humanId);
    if (res.face != null) setDisplayDice(res.face);
    window.setTimeout(() => {
      diceSpinRef.current = false;
      setDiceSpin(false);
      publish();
    }, 650);
  }, [humanId, publish]);

  const onTokenClick = useCallback(
    (tokenId: string) => {
      const eng = engineRef.current;
      const cur = currentSoloPlayer(eng);
      if (!cur || cur.id !== humanId) return;
      if (eng.game.phase !== "select" || animatingRef.current) return;
      const res = soloMove(eng, humanId, tokenId);
      if (res.ok) publish();
    },
    [humanId, publish],
  );

  // Turn timer — same as online (20s). Auto-roll / auto-move if you wait.
  useEffect(() => {
    if (finished || anim || diceSpin) return;
    if (!isMyTurn) return;
    const deadline = snap.turnDeadline;
    if (deadline == null) return;

    const ms = Math.max(0, deadline - Date.now());
    const t = window.setTimeout(() => {
      if (animatingRef.current || diceSpinRef.current) return;
      const eng = engineRef.current;
      const cur = currentSoloPlayer(eng);
      if (!cur || cur.id !== humanId || eng.game.status !== "playing") return;

      if (eng.game.phase === "roll") {
        diceSpinRef.current = true;
        setDiceSpin(true);
        const res = soloAutoResolveHuman(eng);
        if (res.face != null) setDisplayDice(res.face);
        if (eng.game.lastEvent && !eng.game.lastEvent.startsWith("Time")) {
          eng.game.lastEvent = `Time’s up — ${eng.game.lastEvent}`;
        } else {
          eng.game.lastEvent = "Time’s up — auto played";
        }
        window.setTimeout(() => {
          diceSpinRef.current = false;
          setDiceSpin(false);
          publish();
        }, 650);
        return;
      }

      if (eng.game.phase === "select") {
        const res = soloAutoResolveHuman(eng);
        if (res.ok) {
          eng.game.lastEvent = "Time’s up — auto moved";
          publish();
        }
      }
    }, ms);

    return () => window.clearTimeout(t);
  }, [
    isMyTurn,
    snap.turnDeadline,
    snap.phase,
    snap.currentSeat,
    anim,
    diceSpin,
    finished,
    humanId,
    publish,
  ]);

  // AI turn loop
  useEffect(() => {
    if (finished || anim || diceSpin) return;
    const eng = engineRef.current;
    const cur = currentSoloPlayer(eng);
    if (!cur || !isBotId(eng, cur.id)) return;
    if (botBusyRef.current) return;
    if (eng.game.status !== "playing") return;

    botBusyRef.current = true;
    const delay = eng.game.phase === "roll" ? 700 : 550;

    const t = window.setTimeout(() => {
      const e = engineRef.current;
      const p = currentSoloPlayer(e);
      if (!p || !isBotId(e, p.id) || e.game.status !== "playing") {
        botBusyRef.current = false;
        return;
      }

      if (e.game.phase === "roll") {
        diceSpinRef.current = true;
        setDiceSpin(true);
        const res = soloRoll(e, p.id);
        if (res.face != null) setDisplayDice(res.face);
        window.setTimeout(() => {
          diceSpinRef.current = false;
          setDiceSpin(false);
          botBusyRef.current = false;
          publish();
        }, 650);
        return;
      }

      if (e.game.phase === "select") {
        soloBotSelect(e);
        botBusyRef.current = false;
        publish();
        return;
      }

      botBusyRef.current = false;
    }, delay);

    return () => {
      window.clearTimeout(t);
      // Don't clear botBusy on cleanup mid-timeout if component still mounted —
      // only clear when unmounting the scheduled work
    };
  }, [snap.currentSeat, snap.phase, snap.status, snap.lastEvent, anim, diceSpin, finished, publish]);

  const restart = () => {
    engineRef.current = restartSolo(engineRef.current, playerName, botCount);
    animatingRef.current = false;
    botBusyRef.current = false;
    setAnim(null);
    setDiceSpin(false);
    setDisplayDice(null);
    const s = snapshotSolo(engineRef.current);
    prevSnapRef.current = s;
    setSnap(s);
    setDisplayPlayers(deepPlayers(s.players));
  };

  const turnColor = currentPlayer
    ? COLOR_HEX[currentPlayer.colorId as ColorId]
    : "rgba(255,255,255,0.25)";

  const turnLabel = finished
    ? "Match over"
    : currentPlayer
      ? currentPlayer.id === humanId
        ? "Your turn"
        : `${currentPlayer.name}'s turn`
      : "…";

  const hintText =
    isMyTurn && snap.phase === "roll"
      ? "Roll the dice"
      : isMyTurn && snap.phase === "select"
        ? "Tap a glowing token"
        : null;

  return (
    <div className="relative flex h-dvh max-h-dvh flex-col overflow-hidden">
      <header className="mx-auto flex w-full max-w-6xl shrink-0 items-center gap-2 px-3 py-2 sm:gap-3 sm:px-4">
        <button
          type="button"
          onClick={onExit}
          className="shrink-0 rounded-lg bg-white/10 px-2.5 py-1.5 font-[family-name:var(--font-inter)] text-[11px] text-white/80 backdrop-blur-md hover:bg-white/16"
        >
          ← Menu
        </button>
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
            {hintText ? (
              <span className="font-[family-name:var(--font-inter)] font-normal text-[#FFE9A8]/90">
                {" · "}
                {hintText}
              </span>
            ) : snap.lastEvent ? (
              <span className="font-[family-name:var(--font-inter)] font-normal text-white/40">
                {" · "}
                {snap.lastEvent}
              </span>
            ) : null}
          </p>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <TurnTimer
              compact
              deadline={finished || !isMyTurn ? null : (snap.turnDeadline ?? null)}
              active={snap.status === "playing" && isMyTurn && !finished && !anim}
            />
            <span className="rounded-full bg-white/10 px-2 py-0.5 font-[family-name:var(--font-inter)] text-[10px] text-white/50">
              Offline · {botCount === 1 ? "1 bot" : "3 bots"}
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-2 px-3 pb-2 sm:flex-row sm:items-stretch sm:gap-4 sm:px-4 sm:pb-3">
        <div className="flex min-h-0 min-w-0 flex-1 items-center justify-center">
          <div className="aspect-square h-auto max-h-full w-full max-w-[min(100%,calc(100dvh-6.5rem))] sm:max-w-[min(100%,calc(100dvh-5.5rem))]">
            <LudoBoard
              players={boardPlayers}
              legalMoves={legalMoves}
              selectedTokenId={null}
              onTokenClick={onTokenClick}
              youId={humanId}
              anim={anim}
              onAnimEnd={finishAnim}
            />
          </div>
        </div>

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
              disabled={!isMyTurn || snap.phase !== "roll" || !!anim}
              active={!!(isMyTurn && snap.phase === "roll")}
              onRoll={onRoll}
            />
          </div>
          <div className="min-w-0 flex-1 overflow-x-auto sm:flex-none sm:overflow-visible">
            <div className="flex gap-2 pb-0.5 sm:flex-col sm:gap-2">
              {snap.players.map((p) => {
                const active = currentPlayer?.id === p.id;
                return (
                  <div
                    key={p.id}
                    className={[
                      "min-w-[84px] shrink-0 rounded-2xl px-2.5 py-2 text-[11px] sm:min-w-0",
                      active ? "bg-white/16 ring-1 ring-[#FFE9A8]/40" : "bg-white/8",
                    ].join(" ")}
                    style={{ borderLeft: `3px solid ${COLOR_HEX[p.colorId as ColorId]}` }}
                  >
                    <div className="truncate font-[family-name:var(--font-space)] text-sm text-white">
                      {p.name}
                      {p.id === humanId ? " · you" : ""}
                    </div>
                    <div className="text-white/45">{p.finishedCount}/4 home</div>
                  </div>
                );
              })}
            </div>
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
              {(snap.winners ?? []).map((id, i) => {
                const p = snap.players.find((x) => x.id === id);
                return (
                  <li key={id} className="flex justify-between rounded-xl bg-white/8 px-4 py-2">
                    <span>
                      {i + 1}. {p?.name ?? id}
                      {id === humanId ? " (you)" : ""}
                    </span>
                  </li>
                );
              })}
            </ol>
            <div className="mt-5 flex flex-col gap-2">
              <button type="button" className="btn-primary w-full" onClick={restart}>
                Play again
              </button>
              <button type="button" className="btn-ghost w-full" onClick={onExit}>
                Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
