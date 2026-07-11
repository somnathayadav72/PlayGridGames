import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Snake Arena",
  description:
    "Play Snake Arena on Play Grid Games — free multiplayer battle-royale snake in the browser. Shrink the arena, eat, survive. Solo offline or up to 4 players online.",
  alternates: { canonical: "/games/snake" },
  openGraph: {
    title: "Snake Arena | Play Grid Games",
    description:
      "Up to 4-player real-time snake. Arena shrinks over time — last snake alive wins. Free in your browser.",
    url: "/games/snake",
  },
};

export default function SnakeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
