import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Memory Flip",
  description:
    "Play Memory Flip on Play Grid Games — match pairs offline vs computer, pass-and-play, or online with room codes.",
  alternates: { canonical: "/games/memory" },
  openGraph: {
    title: "Memory Flip | Play Grid Games",
    description: "Flip, remember, match pairs. Free in the browser.",
    url: "/games/memory",
  },
};

export default function MemoryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
