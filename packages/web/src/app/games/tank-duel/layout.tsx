import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tank Duel",
  description:
    "Play Tank Duel on Play Grid Games — top-down tank skirmish with destructible cover. Offline vs computer or 2-player online.",
  alternates: { canonical: "/games/tank-duel" },
  openGraph: {
    title: "Tank Duel | Play Grid Games",
    description: "Tread lightly. Fire often. Free in the browser.",
    url: "/games/tank-duel",
  },
};

export default function TankDuelLayout({ children }: { children: React.ReactNode }) {
  return children;
}
