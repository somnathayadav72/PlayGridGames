import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { GameCard } from "@/components/GameCard";
import { Navbar } from "@/components/Navbar";
import { games } from "@/lib/games-registry";

export const metadata: Metadata = {
  title: "Play Grid Games — Free multiplayer browser games",
  description:
    "One hub for free real-time multiplayer browser games. Play Snake and Ludo with friends using room codes — no install required.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Play Grid Games — Free multiplayer browser games",
    description:
      "Real-time multiplayer in your browser. Snake, Ludo, and more. Create a room, share the code, play.",
    url: "/",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Play Grid Games — multiplayer browser games",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Play Grid Games — Free multiplayer browser games",
    description:
      "Real-time multiplayer in your browser. Snake, Ludo, and more. Create a room, share the code, play.",
    images: ["/opengraph-image"],
  },
};

export default function HubPage() {
  const liveCount = games.filter((g) => g.status === "live").length;

  return (
    <div className="hub-page">
      <Navbar variant="hub" />

      <main className="mx-auto max-w-[1200px] px-4 pb-12 pt-2 sm:px-8 sm:pb-16 sm:pt-6">
        <section className="relative mb-10 text-center sm:mb-16">
          <div className="hub-ember" aria-hidden />
          <p className="label mb-3 sm:mb-4">Free multiplayer · browser only</p>
          <h1 className="hub-hero-title font-[family-name:var(--font-space)] text-[2.5rem] font-semibold leading-[1.05] tracking-tight sm:text-6xl md:text-7xl">
            <span className="block">Play Grid</span>
            <span className="block">Games</span>
          </h1>
          <p className="mx-auto mt-4 max-w-lg px-2 font-[family-name:var(--font-inter)] text-[0.95rem] leading-relaxed text-white/65 sm:mt-5 sm:text-lg">
            Real-time multiplayer games. Create a room, share a code, play with friends — no download.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 sm:mt-6">
            <span className="rounded-full border border-white/12 bg-white/6 px-3 py-1 font-[family-name:var(--font-inter)] text-[11px] text-white/55">
              {liveCount} live now
            </span>
            <span className="rounded-full border border-white/12 bg-white/6 px-3 py-1 font-[family-name:var(--font-inter)] text-[11px] text-white/55">
              Room codes
            </span>
            <span className="rounded-full border border-white/12 bg-white/6 px-3 py-1 font-[family-name:var(--font-inter)] text-[11px] text-white/55">
              Mobile friendly
            </span>
          </div>
        </section>

        <section id="games" className="scroll-mt-16 sm:scroll-mt-20">
          <div className="mb-4 flex flex-col gap-1 sm:mb-5 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
            <h2 className="font-[family-name:var(--font-space)] text-lg text-white/90 sm:text-2xl">
              Choose a game
            </h2>
            <p className="font-[family-name:var(--font-inter)] text-xs text-white/40">
              {liveCount} live · more on the way
            </p>
          </div>

          <div className="hub-games-grid grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {games.map((game, i) => (
              <div
                key={game.slug}
                className="hub-game-slot"
                style={{ animationDelay: `${80 + i * 70}ms` }}
              >
                <GameCard game={game} />
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
