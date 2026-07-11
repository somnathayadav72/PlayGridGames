import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Wave Dash",
  description:
    "Play Wave Dash on Play Grid Games — Geometry Dash–style wave mode. Hold to fly up, release to dive. Free in the browser on any device.",
  alternates: { canonical: "/games/wave-dash" },
  openGraph: {
    title: "Wave Dash | Play Grid Games",
    description:
      "Hold to rise, release to fall — 45° wave through neon geometry. Four levels, instant retries.",
    url: "/games/wave-dash",
  },
};

export default function WaveDashLayout({ children }: { children: React.ReactNode }) {
  return children;
}
