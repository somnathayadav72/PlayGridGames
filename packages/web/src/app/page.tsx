import { Footer } from "@/components/Footer";
import { GameCard } from "@/components/GameCard";
import { Navbar } from "@/components/Navbar";
import { games } from "@/lib/games-registry";

export default function HubPage() {
  const liveCount = games.filter((g) => g.status === "live").length;

  return (
    <div className="hub-page safe-pt">
      <Navbar variant="hub" />

      <main className="mx-auto max-w-[1200px] px-4 pb-12 pt-4 sm:px-8 sm:pb-20 sm:pt-10">
        <section className="relative mb-8 text-center sm:mb-16">
          <div className="hub-ember" aria-hidden />
          <p className="label mb-2 sm:mb-3">Multiplayer browser games</p>
          <h1 className="hub-hero-title font-[family-name:var(--font-space)] text-[2.35rem] font-semibold leading-[1.05] tracking-tight sm:text-6xl md:text-7xl">
            Game Arena
          </h1>
          <p className="mx-auto mt-3 max-w-xl px-1 font-[family-name:var(--font-inter)] text-sm leading-relaxed text-white/60 sm:mt-4 sm:text-lg">
            Real-time browser games. Grab a friend.
          </p>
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {games.map((game) => (
              <GameCard key={game.slug} game={game} />
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
