import Link from "next/link";
import type { GameEntry } from "@/lib/games-registry";

type Props = {
  game: GameEntry;
};

export function GameCard({ game }: Props) {
  const live = game.status === "live";
  const inner = (
    <>
      <div
        className={`game-card-thumb relative aspect-[16/10] overflow-hidden ${
          live ? "" : "grayscale"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={game.thumbnail}
          alt=""
          className="h-full w-full object-cover"
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background: `linear-gradient(180deg, transparent 40%, ${game.accentColor}55)`,
          }}
        />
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
    <Link
      href={`/games/${game.slug}`}
      className="game-card group flex flex-col"
      style={{ ["--card-accent" as string]: game.accentColor }}
    >
      {inner}
    </Link>
  );
}
