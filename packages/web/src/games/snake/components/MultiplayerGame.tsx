"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ARENA_RADIUS_INITIAL,
  COLORS,
  PLAYER_TRAILS,
  type GameEvent,
  type GameSnapshot,
  type RoomPublicState,
} from "@snack/shared";
import { drawArena } from "@/games/snake/lib/render/arena";
import { drawFood } from "@/games/snake/lib/render/food";
import { drawSnake } from "@/games/snake/lib/render/snake";
import {
  drawParticles,
  spawnDeathShock,
  spawnEatBurst,
  updateParticles,
  type Particle,
} from "@/games/snake/lib/render/particles";
import {
  drawTrails,
  spawnTrail,
  updateTrails,
  type TrailParticle,
} from "@/games/snake/lib/render/trails";
import { pushSnapshot, sampleSnapshot, type SnapshotBuf } from "@/games/snake/lib/interpolate";
import { getSocket } from "@/games/snake/lib/socket";
import {
  aimFromDir,
  aimFromPointerToHead,
  attachPointerAim,
  clampSensitivity,
  dirFromState,
  emptyDirState,
  type PointerClient,
} from "@/games/snake/lib/input";
import type { SteerMode } from "@/games/snake/lib/settings";
import { sfxCountdown, sfxDeath, sfxEat, sfxShrink, toggleMute, isMuted } from "@/games/snake/lib/sfx";
import { AnalogStick } from "@/games/snake/components/AnalogStick";
import { Hud } from "@/games/snake/components/Hud";
import { GameOverCard } from "@/games/snake/components/GameOverCard";
import { CountdownOverlay } from "@/games/snake/components/CountdownOverlay";
import { Lobby } from "@/games/snake/components/Lobby";
import { SettingsButton, useSnakeSettings } from "@/games/snake/components/SettingsButton";

type Props = {
  playerName: string;
  initialMode: "create" | "join";
  joinCode?: string;
  onExit: () => void;
};

export function MultiplayerGame({ playerName, initialMode, joinCode, onExit }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const aimRef = useRef<number | null>(null);
  const pointerPointRef = useRef<PointerClient | null>(null);
  const analogRef = useRef<{ x: number; y: number } | null>(null);
  const keysRef = useRef(emptyDirState());
  const particlesRef = useRef<Particle[]>([]);
  const trailsRef = useRef<TrailParticle[]>([]);
  const trailAccRef = useRef(0);
  const vignetteRef = useRef(0);
  const shakeRef = useRef(0);
  const displayScoreRef = useRef(0);
  const lastTsRef = useRef(0);
  const rafRef = useRef(0);
  const hudAccRef = useRef(0);
  const bufRef = useRef<SnapshotBuf>({ from: null, to: null, fromAt: 0, toAt: 0 });
  const playerIdRef = useRef<string | null>(null);
  const lastEventTickRef = useRef(-1);
  const lastCountdownSfxRef = useRef<number | null>(null);
  const { sensitivity, setSensitivity, steerMode, setSteerMode } = useSnakeSettings();
  const sensitivityRef = useRef(sensitivity);
  sensitivityRef.current = sensitivity;
  const steerModeRef = useRef<SteerMode>(steerMode);
  steerModeRef.current = steerMode;

  const [room, setRoom] = useState<RoomPublicState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [starting, setStarting] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [hud, setHud] = useState({
    score: 0,
    displayScore: 0,
    timeToShrink: 20,
    arenaRadius: ARENA_RADIUS_INITIAL,
    status: "lobby" as string,
    alive: true,
    players: [] as { name: string; score: number; colorIndex: number; alive: boolean }[],
  });
  const [rankings, setRankings] = useState<{ id: string; name: string; score: number }[] | null>(null);
  const [winnerId, setWinnerId] = useState<string | null>(null);

  const emitAim = useCallback((aim: number | null) => {
    aimRef.current = aim;
    const s = getSocket();
    if (s.connected) {
      s.emit("input", { aim, gain: clampSensitivity(sensitivityRef.current) });
    }
  }, []);

  const recomputeAim = useCallback(() => {
    // Priority: stick → keyboard → cursor
    const stick = analogRef.current;
    if (stick) {
      emitAim(Math.atan2(stick.y, stick.x));
      return;
    }
    const cardinal = dirFromState(keysRef.current);
    if (cardinal) {
      emitAim(aimFromDir(cardinal));
      return;
    }
    const snap = sampleSnapshot(bufRef.current, performance.now());
    const me =
      snap?.players.find((p) => p.id === playerIdRef.current) ??
      bufRef.current.to?.players.find((p) => p.id === playerIdRef.current);
    const head = me?.alive ? me : null;
    const next = aimFromPointerToHead(pointerPointRef.current, wrapRef.current, head);
    if (next !== null || !pointerPointRef.current) {
      emitAim(next);
    }
  }, [emitAim]);

  useEffect(() => {
    recomputeAim();
  }, [sensitivity, steerMode, recomputeAim]);

  useEffect(() => {
    const s = getSocket();

    const onConnect = () => {
      setConnected(true);
      setError(null);
      if (initialMode === "create") {
        s.emit("room:create", { name: playerName }, (res) => {
          if (!res?.ok) {
            setError(res && "error" in res ? res.error : "Couldn’t create the room. Try again.");
            return;
          }
          playerIdRef.current = res.playerId;
        });
      } else {
        s.emit("room:join", { code: joinCode ?? "", name: playerName }, (res) => {
          if (!res?.ok) {
            setError(res && "error" in res ? res.error : "Couldn’t join. Check the code and try again.");
            return;
          }
          playerIdRef.current = res.playerId;
        });
      }
    };

    const onDisconnect = () => setConnected(false);

    const onRoomState = (st: RoomPublicState) => {
      setRoom(st);
      playerIdRef.current = st.youId;
      // One beep per displayed second (3 → 2 → 1), not every room-state tick
      if (st.status === "countdown" && st.countdown !== null && st.countdown > 0) {
        if (lastCountdownSfxRef.current !== st.countdown) {
          lastCountdownSfxRef.current = st.countdown;
          sfxCountdown(st.countdown);
        }
      } else {
        lastCountdownSfxRef.current = null;
      }
    };

    const onSnapshot = (snap: GameSnapshot) => {
      pushSnapshot(bufRef.current, snap);
      // SFX / FX once per tick (events only travel on snapshots)
      if (snap.events?.length && snap.tick !== lastEventTickRef.current) {
        lastEventTickRef.current = snap.tick;
        handleEvents(snap.events, snap);
      }
    };

    const onError = (p: { message: string }) => setError(p.message);

    function handleEvents(events: GameEvent[], snap: GameSnapshot) {
      for (const ev of events) {
        if (ev.type === "eat") {
          const color =
            COLORS.players[snap.players.find((p) => p.id === ev.playerId)?.colorIndex ?? 0];
          particlesRef.current.push(...spawnEatBurst(ev.x, ev.y, color));
          shakeRef.current = Math.min(1, shakeRef.current + 0.25);
          sfxEat();
        } else if (ev.type === "death") {
          const color =
            COLORS.players[snap.players.find((p) => p.id === ev.playerId)?.colorIndex ?? 0];
          particlesRef.current.push(...spawnDeathShock(ev.x, ev.y, color));
          shakeRef.current = 1;
          sfxDeath();
        } else if (ev.type === "shrink") {
          vignetteRef.current = 1;
          sfxShrink();
        } else if (ev.type === "gameover") {
          setRankings(ev.rankings);
          setWinnerId(ev.winnerId);
        }
      }
    }

    s.on("connect", onConnect);
    s.on("disconnect", onDisconnect);
    s.on("room:state", onRoomState);
    s.on("game:snapshot", onSnapshot);
    s.on("room:error", onError);

    if (s.connected) onConnect();
    else s.connect();

    return () => {
      s.off("connect", onConnect);
      s.off("disconnect", onDisconnect);
      s.off("room:state", onRoomState);
      s.off("game:snapshot", onSnapshot);
      s.off("room:error", onError);
      s.emit("room:leave");
    };
  }, [initialMode, joinCode, playerName]);

  // Keyboard: mute + WASD/arrows
  useEffect(() => {
    const onKey = (e: KeyboardEvent, down: boolean) => {
      if (e.code === "KeyM" && down) {
        setMutedState(toggleMute());
        return;
      }
      if (e.code === "ArrowUp" || e.code === "KeyW") {
        keysRef.current.up = down;
        e.preventDefault();
      }
      if (e.code === "ArrowDown" || e.code === "KeyS") {
        keysRef.current.down = down;
        e.preventDefault();
      }
      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        keysRef.current.left = down;
        e.preventDefault();
      }
      if (e.code === "ArrowRight" || e.code === "KeyD") {
        keysRef.current.right = down;
        e.preventDefault();
      }
      recomputeAim();
    };
    const kd = (e: KeyboardEvent) => onKey(e, true);
    const ku = (e: KeyboardEvent) => onKey(e, false);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    return () => {
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  }, [recomputeAim]);

  // Cursor / touch — always attached (not gated by Analog setting)
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    return attachPointerAim(
      el,
      (point) => {
        pointerPointRef.current = point;
        recomputeAim();
      },
      {
        isBlocked: () => {
          const st = room?.status;
          return st !== "playing" && st !== "countdown";
        },
      },
    );
  }, [recomputeAim, room?.status]);

  // Recompute head→pointer aim + resend at ~20 Hz (snake moves under a still cursor)
  useEffect(() => {
    const id = setInterval(() => {
      const st = room?.status;
      if (st === "playing" || st === "countdown") {
        recomputeAim();
        getSocket().emit("input", {
          aim: aimRef.current,
          gain: clampSensitivity(sensitivityRef.current),
        });
      }
    }, 50);
    return () => clearInterval(id);
  }, [room?.status, recomputeAim]);

  // Render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { clientWidth: w, clientHeight: h } = wrap;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const frame = (ts: number) => {
      if (!lastTsRef.current) lastTsRef.current = ts;
      let frameDt = (ts - lastTsRef.current) / 1000;
      lastTsRef.current = ts;
      frameDt = Math.min(frameDt, 0.05);

      const snap = sampleSnapshot(bufRef.current, ts);
      vignetteRef.current = Math.max(0, vignetteRef.current - frameDt / 0.3);
      shakeRef.current = Math.max(0, shakeRef.current - frameDt * 2.5);
      particlesRef.current = updateParticles(particlesRef.current, frameDt);
      trailsRef.current = updateTrails(trailsRef.current, frameDt);

      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      const pad = 24;
      const scale = Math.min(w, h) / (ARENA_RADIUS_INITIAL * 2 + pad * 2);
      const shakeAmp = shakeRef.current * 4;
      const sx = (Math.random() - 0.5) * shakeAmp;
      const sy = (Math.random() - 0.5) * shakeAmp;
      const cx = w / 2 + sx;
      const cy = h / 2 + sy;
      const worldToScreen = (x: number, y: number) => ({
        x: cx + x * scale,
        y: cy + y * scale,
      });

      const radius = snap?.arenaRadius ?? ARENA_RADIUS_INITIAL;
      drawArena(ctx, w, h, radius, worldToScreen, scale, vignetteRef.current);

      if (snap) {
        drawFood(ctx, snap.food, worldToScreen, scale, ts / 1000);
        drawTrails(ctx, trailsRef.current, worldToScreen, scale);

        const me = snap.players.find((p) => p.id === playerIdRef.current);
        if (me?.alive) {
          trailAccRef.current += frameDt;
          if (trailAccRef.current > 0.04) {
            trailAccRef.current = 0;
            const style = PLAYER_TRAILS[me.colorIndex % PLAYER_TRAILS.length];
            const color = COLORS.players[me.colorIndex % COLORS.players.length];
            const t = spawnTrail(me.x, me.y, me.angle, color, style);
            if (t) trailsRef.current.push(t);
          }
        }

        for (const p of snap.players) {
          const color = COLORS.players[p.colorIndex % COLORS.players.length];
          drawSnake(ctx, p.segments, color, worldToScreen, scale, p.alive);
        }

        drawParticles(ctx, particlesRef.current, worldToScreen, scale);

        const myScore = me?.score ?? 0;
        displayScoreRef.current += (myScore - displayScoreRef.current) * Math.min(1, frameDt * 8);

        hudAccRef.current += frameDt;
        if (hudAccRef.current >= 0.1 || snap.status === "gameover") {
          hudAccRef.current = 0;
          setHud({
            score: myScore,
            displayScore: displayScoreRef.current,
            timeToShrink: snap.timeToShrink,
            arenaRadius: snap.arenaRadius,
            status: snap.status,
            alive: me?.alive ?? false,
            players: snap.players.map((p) => ({
              name: p.name,
              score: p.score,
              colorIndex: p.colorIndex,
              alive: p.alive,
            })),
          });
        }
      } else {
        // lobby backdrop only
        drawArena(ctx, w, h, ARENA_RADIUS_INITIAL, worldToScreen, scale, 0);
      }

      rafRef.current = requestAnimationFrame(frame);
    };

    rafRef.current = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafRef.current);
      ro.disconnect();
      lastTsRef.current = 0;
    };
  }, []);

  const onStart = () => {
    setStarting(true);
    setError(null);
    getSocket().emit("room:start", (res) => {
      setStarting(false);
      if (!res?.ok) setError(res?.error ?? "Could not start");
    });
  };

  const onPlayAgain = () => {
    setRankings(null);
    setWinnerId(null);
    bufRef.current = { from: null, to: null, fromAt: 0, toAt: 0 };
    particlesRef.current = [];
    getSocket().emit("room:playAgain", (res) => {
      if (!res?.ok) setError(res?.error ?? "Could not restart");
    });
  };

  const onLeave = () => {
    getSocket().emit("room:leave");
    onExit();
  };

  const inLobby = !room || room.status === "lobby";
  const showGame =
    room &&
    (room.status === "countdown" || room.status === "playing" || room.status === "gameover");
  const isHost = room?.youId === room?.hostId;

  return (
    <div className="relative h-dvh w-full overflow-hidden">
      <div
        ref={wrapRef}
        className="absolute inset-0 touch-none select-none"
        style={{ touchAction: "none", cursor: "crosshair" }}
        aria-label="Game area. Point with cursor or finger — snake turns toward that spot from its head."
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>

      {inLobby && (
        <div className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-[#1A0F1F]/25 p-3 backdrop-blur-[2px] safe-pb sm:p-6">
          {!connected && !error ? (
            <div className="modal-card text-center">
              <p className="font-[family-name:var(--font-space)] text-lg text-white">
                Getting you into the arena…
              </p>
              <p className="mt-2 font-[family-name:var(--font-inter)] text-sm text-white/55">
                This can take a few seconds if the lobby is waking up. Hang tight.
              </p>
            </div>
          ) : error && !room ? (
            <div className="modal-card text-center">
              <p className="text-[#E85D75]">{error}</p>
              <button type="button" className="btn-primary mt-4 w-full" onClick={onExit}>
                Back
              </button>
            </div>
          ) : room ? (
            <Lobby
              room={room}
              onStart={onStart}
              onLeave={onLeave}
              starting={starting}
              error={error}
              sensitivity={sensitivity}
              onSensitivityChange={setSensitivity}
            />
          ) : null}
        </div>
      )}

      {showGame && (
        <>
          <Hud
            score={hud.displayScore}
            timeToShrink={hud.timeToShrink}
            arenaRadius={hud.arenaRadius}
            alive={hud.alive}
            status={hud.status}
            players={hud.players}
          />
          <CountdownOverlay value={room?.countdown ?? null} />
          <SettingsButton
            sensitivity={sensitivity}
            onSensitivityChange={setSensitivity}
            steerMode={steerMode}
            onSteerModeChange={(m) => {
              setSteerMode(m);
              pointerPointRef.current = null;
              analogRef.current = null;
              recomputeAim();
            }}
          />
          {room?.status !== "gameover" && (
            <div className={steerMode === "analog" ? "" : "md:hidden"}>
              <AnalogStick
                onVector={(v) => {
                  analogRef.current = v;
                  recomputeAim();
                }}
              />
            </div>
          )}
          {room?.status === "gameover" && (
            <GameOverCard
              score={hud.score}
              rankings={rankings ?? undefined}
              winnerId={winnerId}
              youId={room.youId}
              isHost={!!isHost}
              onRestart={isHost ? onPlayAgain : undefined}
              onLeave={onLeave}
              multiplayer
            />
          )}
          <div
            className="pointer-events-none absolute left-1/2 z-10 hidden -translate-x-1/2 text-center font-[family-name:var(--font-inter)] text-xs text-white/50 sm:block"
            style={{ bottom: "max(1rem, env(safe-area-inset-bottom))" }}
          >
            Cursor · WASD · Room {room?.code} · M mute
          </div>
        </>
      )}
    </div>
  );
}
