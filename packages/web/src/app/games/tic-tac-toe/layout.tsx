import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Grid Tac Toe",
  description:
    "Play Grid Tac Toe on Play Grid Games — offline vs computer or 2-player online. Three in a line, free in the browser.",
  alternates: { canonical: "/games/tic-tac-toe" },
  openGraph: {
    title: "Grid Tac Toe | Play Grid Games",
    description: "Classic tic-tac-toe online or vs AI. Room codes, rematch, no install.",
    url: "/games/tic-tac-toe",
  },
};

export default function TttLayout({ children }: { children: React.ReactNode }) {
  return children;
}
