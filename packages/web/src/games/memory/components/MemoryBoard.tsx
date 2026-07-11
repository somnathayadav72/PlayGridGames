"use client";

import { GRID_COLS, symbolMeta, type MemoryCard } from "@game-arena/memory-shared";

type Props = {
  cards: MemoryCard[];
  disabled?: boolean;
  onFlip: (index: number) => void;
};

export function MemoryBoard({ cards, disabled, onFlip }: Props) {
  return (
    <div
      className="mx-auto grid w-full max-w-[min(100%,420px)] gap-2 sm:gap-2.5"
      style={{ gridTemplateColumns: `repeat(${GRID_COLS}, minmax(0, 1fr))` }}
      role="grid"
      aria-label="Memory cards"
    >
      {cards.map((card, i) => {
        const show = card.faceUp || card.matched;
        const meta = symbolMeta(card.symbolId);
        const clickable = !disabled && !card.matched && !card.faceUp;
        return (
          <button
            key={card.id}
            type="button"
            role="gridcell"
            disabled={!clickable}
            onClick={() => clickable && onFlip(i)}
            aria-label={
              card.matched
                ? `Matched ${meta.label}`
                : show
                  ? meta.label
                  : `Card ${i + 1}, face down`
            }
            className={[
              "memory-card relative aspect-[3/4] w-full touch-manipulation select-none rounded-2xl transition",
              "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE9A8]",
              clickable ? "cursor-pointer hover:scale-[1.02] active:scale-[0.98]" : "cursor-default",
              card.matched ? "opacity-90" : "",
            ].join(" ")}
          >
            <div
              className={[
                "absolute inset-0 rounded-2xl transition-transform duration-300 [transform-style:preserve-3d]",
                show ? "[transform:rotateY(180deg)]" : "",
              ].join(" ")}
              style={{ transitionTimingFunction: "cubic-bezier(0.2, 0.8, 0.2, 1)" }}
            >
              {/* Back */}
              <div
                className="absolute inset-0 flex items-center justify-center rounded-2xl border border-white/12 bg-gradient-to-br from-[#3d2a55] to-[#241128] shadow-[0_8px_24px_rgba(0,0,0,0.3)] [backface-visibility:hidden]"
              >
                <div className="flex h-[42%] w-[42%] items-center justify-center rounded-xl border border-[#8E7DE3]/35 bg-[#8E7DE3]/15">
                  <span className="font-[family-name:var(--font-space)] text-lg text-[#8E7DE3]/90 sm:text-xl">
                    ?
                  </span>
                </div>
              </div>
              {/* Front */}
              <div
                className={[
                  "absolute inset-0 flex flex-col items-center justify-center rounded-2xl border shadow-[0_8px_24px_rgba(0,0,0,0.3)] [backface-visibility:hidden] [transform:rotateY(180deg)]",
                  card.matched
                    ? "border-[#FFE9A8]/35 bg-gradient-to-br from-white/12 to-white/[0.04]"
                    : "border-white/15 bg-gradient-to-br from-white/14 to-white/[0.05]",
                ].join(" ")}
              >
                <span
                  className="text-2xl leading-none sm:text-3xl"
                  style={{
                    color: meta.color,
                    textShadow: `0 0 18px ${meta.color}66`,
                  }}
                  aria-hidden
                >
                  {meta.emoji}
                </span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
