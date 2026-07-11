import type { Metadata } from "next";
import Link from "next/link";
import { SitePage } from "@/components/SitePage";

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn about Play Grid Games — a free hub for real-time multiplayer browser games like Snake and Ludo.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <SitePage
      eyebrow="About"
      title="Play Grid Games"
      lead="One place for free, real-time multiplayer games in your browser — no downloads, no accounts required to jump in."
    >
      <section className="site-doc-section">
        <h2>What we are</h2>
        <p>
          Play Grid Games is a small hub of browser multiplayer titles. You open a game, create or join a
          room with a short code, and play with friends on phone or desktop.
        </p>
        <p>
          Right now you can play <Link href="/games/snake">Snake Arena</Link> (battle-royale snake, plus
          offline solo) and <Link href="/games/ludo">Ludo Arena</Link> (classic 2–4 player Ludo with house
          rules). More games are planned under the same room-code system.
        </p>
      </section>

      <section className="site-doc-section">
        <h2>How multiplayer works</h2>
        <p>
          Matches run through a realtime game server (WebSockets). The website is the client; rooms and
          game state live on the server for the duration of a session. When everyone leaves, that room is
          cleaned up.
        </p>
      </section>

      <section className="site-doc-section">
        <h2>What we care about</h2>
        <ul>
          <li>Playable in a normal browser — no app store</li>
          <li>Fast “create room → share code → play” flow</li>
          <li>Mobile-friendly controls where it matters</li>
          <li>Keeping the product free to try</li>
        </ul>
      </section>

      <section className="site-doc-section">
        <h2>Contact</h2>
        <p>
          Questions or feedback? See our <Link href="/contact">Contact</Link> page. Legal details are in{" "}
          <Link href="/privacy">Privacy</Link> and <Link href="/terms">Terms</Link>.
        </p>
      </section>
    </SitePage>
  );
}
