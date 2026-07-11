import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Arena Pong",
  description:
    "Play Arena Pong on Play Grid Games — offline vs computer or 2-player online with room codes. First to 7, free in the browser.",
  alternates: { canonical: "/games/pong" },
  openGraph: {
    title: "Arena Pong | Play Grid Games",
    description:
      "Pong online with friends or offline vs the computer. First to 7.",
    url: "/games/pong",
  },
};

export default function PongLayout({ children }: { children: React.ReactNode }) {
  return children;
}
