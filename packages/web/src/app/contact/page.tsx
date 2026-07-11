import type { Metadata } from "next";
import Link from "next/link";
import { SitePage } from "@/components/SitePage";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact Play Grid Games — feedback, issues, and questions about the multiplayer hub.",
  alternates: { canonical: "/contact" },
};

/** Update this when you have a public email or social. */
const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "";

export default function ContactPage() {
  return (
    <SitePage
      eyebrow="Support"
      title="Contact"
      lead="Feedback, bug reports, or partnership ideas — we read messages when we can."
    >
      <section className="site-doc-section">
        <h2>How to reach us</h2>
        {CONTACT_EMAIL ? (
          <p>
            Email:{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="site-doc-link">
              {CONTACT_EMAIL}
            </a>
          </p>
        ) : (
          <p>
            Public email is not configured yet. If you found this project on GitHub, open an issue on the{" "}
            <a
              href="https://github.com/somnathayadav72/PlayGridGames"
              target="_blank"
              rel="noopener noreferrer"
              className="site-doc-link"
            >
              PlayGridGames repository
            </a>
            .
          </p>
        )}
        <p>
          For fastest multiplayer bug reports, include: which game, room code (if any), device/browser,
          and what you expected vs what happened.
        </p>
      </section>

      <section className="site-doc-section">
        <h2>Common questions</h2>
        <ul>
          <li>
            <strong>Can’t connect?</strong> Online play can take a few seconds to wake up after idle —
            wait a moment and try again.
          </li>
          <li>
            <strong>Lost solo high score?</strong> Scores live in your browser storage only; clearing
            site data wipes them.
          </li>
          <li>
            <strong>Privacy / legal</strong> — see <Link href="/privacy">Privacy</Link> and{" "}
            <Link href="/terms">Terms</Link>.
          </li>
        </ul>
      </section>

      <section className="site-doc-section">
        <h2>About the project</h2>
        <p>
          Read the short story on <Link href="/about">About</Link>, or jump back to the{" "}
          <Link href="/">game hub</Link>.
        </p>
      </section>
    </SitePage>
  );
}
