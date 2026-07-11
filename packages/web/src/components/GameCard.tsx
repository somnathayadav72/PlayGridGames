"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import type { GameEntry } from "@/lib/games-registry";

type Props = {
  game: GameEntry;
};

const LAUNCH_MS = 720;

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function GameCard({ game }: Props) {
  const router = useRouter();
  const live = game.status === "live";
  const [launching, setLaunching] = useState(false);
  const [mounted, setMounted] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const href = `/games/${game.slug}`;

  useEffect(() => {
    setMounted(true);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (live) router.prefetch(href);
  }, [live, href, router]);

  const launch = useCallback(
    (e: MouseEvent<HTMLAnchorElement>) => {
      if (!live || launching) return;
      // Allow open in new tab / modified click without animation hijack
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();

      if (prefersReducedMotion()) {
        router.push(href);
        return;
      }

      setLaunching(true);
      timerRef.current = setTimeout(() => {
        router.push(href);
      }, LAUNCH_MS);
    },
    [live, launching, href, router],
  );

  const inner = (
    <>
      <div
        className={`game-card-thumb relative aspect-[16/10] overflow-hidden ${
          live ? "" : "grayscale"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={game.thumbnail} alt="" className="h-full w-full object-cover" />
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background: `linear-gradient(180deg, transparent 40%, ${game.accentColor}55)`,
          }}
        />
        {live && (
          <div className="pointer-events-none absolute inset-0 game-card-shine" aria-hidden />
        )}
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="min-w-0 font-[family-name:var(--font-space)] text-lg tracking-tight text-white sm:text-xl">
            {game.title}
          </h2>
          {live ? (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-500/15 px-2 py-1 font-[family-name:var(--font-inter)] text-[10px] font-medium uppercase tracking-wider text-emerald-300 sm:px-2.5">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </span>
              Play now
            </span>
          ) : (
            <span className="inline-flex shrink-0 rounded-full bg-white/10 px-2 py-1 font-[family-name:var(--font-inter)] text-[10px] font-medium uppercase tracking-wider text-white/50 sm:px-2.5">
              Coming soon
            </span>
          )}
        </div>

        <p className="mt-1 font-[family-name:var(--font-space)] text-sm text-white/70">
          {game.tagline}
        </p>
        <p className="mt-2 flex-1 font-[family-name:var(--font-inter)] text-xs leading-relaxed text-white/45 sm:text-sm">
          {game.description}
        </p>

        <div className="mt-3 sm:mt-4">
          <span className="inline-flex rounded-full border border-white/10 bg-white/5 px-3 py-1 font-[family-name:var(--font-inter)] text-xs text-white/55">
            {game.players}
          </span>
        </div>
      </div>
    </>
  );

  if (!live) {
    return (
      <div
        className="game-card game-card--soon flex cursor-not-allowed flex-col opacity-60"
        aria-disabled
      >
        {inner}
      </div>
    );
  }

  return (
    <>
      <a
        href={href}
        className={`game-card group flex flex-col ${launching ? "game-card--launching" : ""}`}
        style={{ ["--card-accent" as string]: game.accentColor }}
        onClick={launch}
        aria-busy={launching}
      >
        {inner}
      </a>

      {mounted &&
        launching &&
        createPortal(
          <div
            className="game-launch-overlay"
            style={{ ["--launch-accent" as string]: game.accentColor }}
            role="status"
            aria-live="polite"
            aria-label={`Opening ${game.title}`}
          >
            <div className="game-launch-burst" aria-hidden />
            <div className="game-launch-ring" aria-hidden />
            <div className="game-launch-ring game-launch-ring--delay" aria-hidden />
            <div className="game-launch-panel">
              <div className="game-launch-thumb">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={game.thumbnail} alt="" />
              </div>
              <p className="game-launch-kicker">Entering arena</p>
              <h2 className="game-launch-title">{game.title}</h2>
              <p className="game-launch-tag">{game.tagline}</p>
              <div className="game-launch-bar" aria-hidden>
                <span />
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
