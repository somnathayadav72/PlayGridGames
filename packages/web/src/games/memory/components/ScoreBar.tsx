"use client";

type Player = {
  id: string;
  name: string;
  score: number;
  active?: boolean;
  you?: boolean;
  accent: string;
};

type Props = {
  players: Player[];
  pairCount: number;
  totalPairs: number;
};

export function ScoreBar({ players, pairCount, totalPairs }: Props) {
  return (
    <div className="mb-4 space-y-2">
      <div className="flex items-center justify-between gap-2">
        {players.map((p) => (
          <div
            key={p.id}
            className={[
              "min-w-0 flex-1 rounded-2xl border px-3 py-2.5 transition",
              p.active
                ? "border-white/20 bg-white/12 shadow-[0_0_20px_rgba(142,125,227,0.2)]"
                : "border-white/8 bg-white/[0.05]",
            ].join(" ")}
          >
            <p className="label !normal-case tracking-normal text-white/45">
              {p.you ? "You" : p.name}
              {p.active ? " · turn" : ""}
            </p>
            <p
              className="mt-0.5 font-[family-name:var(--font-space)] text-2xl tabular-nums"
              style={{ color: p.accent }}
            >
              {p.score}
            </p>
          </div>
        ))}
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#8E7DE3] to-[#FFE9A8] transition-[width] duration-300"
          style={{ width: `${(pairCount / Math.max(1, totalPairs)) * 100}%` }}
        />
      </div>
      <p className="text-center font-[family-name:var(--font-inter)] text-[11px] text-white/40">
        {pairCount}/{totalPairs} pairs found
      </p>
    </div>
  );
}
