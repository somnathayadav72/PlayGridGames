import Link from "next/link";

type Props = {
  /** Show a compact back affordance (game pages) */
  showBack?: boolean;
  backHref?: string;
  backLabel?: string;
  /** Transparent over hero vs solid glass */
  variant?: "hub" | "game";
};

export function Navbar({
  showBack = false,
  backHref = "/",
  backLabel = "Hub",
  variant = "hub",
}: Props) {
  return (
    <header
      className={`pointer-events-none sticky top-0 z-40 w-full ${
        variant === "hub" ? "bg-transparent" : ""
      }`}
    >
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-2 px-3 py-3 safe-pt sm:gap-4 sm:px-8 sm:py-4">
        <div className="pointer-events-auto flex min-w-0 items-center gap-2 sm:gap-3">
          {showBack && (
            <Link
              href={backHref}
              className="shrink-0 rounded-xl bg-white/10 px-2.5 py-1.5 font-[family-name:var(--font-inter)] text-[11px] text-white/80 backdrop-blur-md hover:bg-white/15 sm:px-3 sm:py-2 sm:text-xs"
            >
              ← {backLabel}
            </Link>
          )}
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2 truncate font-[family-name:var(--font-space)] text-base tracking-tight text-white/95 sm:text-xl"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icon.svg"
              alt=""
              width={28}
              height={28}
              className="h-7 w-7 shrink-0 rounded-lg sm:h-8 sm:w-8"
            />
            <span className="truncate">
              Play <span className="text-[#FFE9A8]">Grid</span> Games
            </span>
          </Link>
        </div>
        {variant === "hub" && (
          <Link
            href="/#games"
            className="pointer-events-auto shrink-0 rounded-xl bg-white/10 px-2.5 py-1.5 font-[family-name:var(--font-inter)] text-[11px] text-white/70 backdrop-blur-md hover:bg-white/15 hover:text-white sm:px-3 sm:py-2 sm:text-xs"
          >
            Games
          </Link>
        )}
      </div>
    </header>
  );
}
