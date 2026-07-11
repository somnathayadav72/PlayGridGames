import type { Metadata } from "next";
import Link from "next/link";
import { SitePage } from "@/components/SitePage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Privacy Policy for Play Grid Games — what we store, what stays on your device, and how multiplayer rooms work.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <SitePage
      eyebrow="Legal"
      title="Privacy Policy"
      lead="Last updated: July 11, 2026. This explains what information Play Grid Games uses when you visit or play."
    >
      <section className="site-doc-section">
        <h2>1. Overview</h2>
        <p>
          Play Grid Games (“we”, “our”, “the service”) provides free browser multiplayer games. We aim to
          collect as little personal data as practical. We do not require an account to play.
        </p>
      </section>

      <section className="site-doc-section">
        <h2>2. Information on your device</h2>
        <p>Some settings stay only in your browser (local storage), for example:</p>
        <ul>
          <li>Display name preferences for a game session</li>
          <li>Control settings (e.g. turn sensitivity)</li>
          <li>Solo / offline high scores for practice modes</li>
          <li>Session helpers so Ludo can reconnect after a refresh</li>
        </ul>
        <p>
          This data is not sent to us as a permanent profile. Clearing site data in your browser removes
          it.
        </p>
      </section>

      <section className="site-doc-section">
        <h2>3. Multiplayer sessions</h2>
        <p>
          When you create or join a room, the game server holds temporary session data needed to run the
          match — for example a room code, player display names, connection status, and live game state.
          That data exists so everyone in the room can play together.
        </p>
        <p>
          Rooms are short-lived. When players leave or the room is destroyed, that match data is removed
          from the server’s memory. We do not operate a public global leaderboard of personal profiles
          today.
        </p>
      </section>

      <section className="site-doc-section">
        <h2>4. Technical & hosting data</h2>
        <p>
          Like most websites, our hosts (for example the web host and the multiplayer server host) may
          automatically process technical logs: IP address, browser type, timestamps, and similar
          connection metadata. That is used for security, reliability, and abuse prevention—not for
          selling ads about you.
        </p>
        <p>
          If we use analytics or error reporting in the future, we will update this policy and, where
          required, ask for consent.
        </p>
      </section>

      <section className="site-doc-section">
        <h2>5. Cookies</h2>
        <p>
          We do not use advertising cookies. The site may use essential storage (including local storage
          or similar) for settings and reconnect features described above. Hosting platforms may set their
          own strictly necessary cookies.
        </p>
      </section>

      <section className="site-doc-section">
        <h2>6. Children</h2>
        <p>
          The service is a general-audience game hub. If you are a parent or guardian and believe a child
          has provided personal information inappropriately, contact us (see below) and we will help as
          best we can within the limits of ephemeral room data.
        </p>
      </section>

      <section className="site-doc-section">
        <h2>7. Your choices</h2>
        <ul>
          <li>Use a display name that is not your real name</li>
          <li>Clear site data / local storage anytime in browser settings</li>
          <li>Leave rooms and close the tab when you are done</li>
        </ul>
      </section>

      <section className="site-doc-section">
        <h2>8. Changes</h2>
        <p>
          We may update this policy as the product changes. The “Last updated” date at the top will
          change when we do. Continued use of the site after updates means you accept the revised policy.
        </p>
      </section>

      <section className="site-doc-section">
        <h2>9. Contact</h2>
        <p>
          Privacy questions: see <Link href="/contact">Contact</Link>. Also read our{" "}
          <Link href="/terms">Terms of Use</Link>.
        </p>
      </section>
    </SitePage>
  );
}
