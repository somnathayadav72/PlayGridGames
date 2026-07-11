import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ludo Arena",
  description:
    "Play Ludo Arena on Play Grid Games — offline vs computers or online with friends. Room codes, captures, race home.",
  alternates: { canonical: "/games/ludo" },
  openGraph: {
    title: "Ludo Arena | Play Grid Games",
    description:
      "Ludo online or vs AI offline. Roll, capture, and race home in your browser.",
    url: "/games/ludo",
  },
};

export default function LudoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
