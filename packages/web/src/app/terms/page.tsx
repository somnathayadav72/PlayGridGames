import type { Metadata } from "next";
import Link from "next/link";
import { SitePage } from "@/components/SitePage";

export const metadata: Metadata = {
  title: "Terms of Use",
  description:
    "Terms of Use for Play Grid Games — rules for using the free multiplayer browser games hub.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <SitePage
      eyebrow="Legal"
      title="Terms of Use"
      lead="Last updated: July 11, 2026. By using Play Grid Games you agree to these terms."
    >
      <section className="site-doc-section">
        <h2>1. The service</h2>
        <p>
          Play Grid Games provides free browser-based multiplayer (and some offline) games as an
          entertainment service “as is”. Features may change, break, or be removed without notice.
        </p>
      </section>

      <section className="site-doc-section">
        <h2>2. Eligibility & fair use</h2>
        <p>You agree to:</p>
        <ul>
          <li>Use the service lawfully and respectfully toward other players</li>
          <li>Not cheat, harass, spam room codes, or attempt to disrupt servers or other users</li>
          <li>Not reverse-engineer or attack infrastructure beyond normal play</li>
          <li>Not use automated bots that overload the service</li>
        </ul>
        <p>We may throttle, kick, or block access if we detect abuse.</p>
      </section>

      <section className="site-doc-section">
        <h2>3. No account guarantee</h2>
        <p>
          Rooms and scores (especially multiplayer) are temporary. Offline solo scores stored on your
          device can be lost if you clear browser data. We do not guarantee permanent save data or
          uptime.
        </p>
      </section>

      <section className="site-doc-section">
        <h2>4. Free hosting limits</h2>
        <p>
          Parts of the multiplayer backend may run on free or limited hosting. The server can sleep when
          idle, restart, or drop in-progress matches. That is expected behavior, not a warranty of
          continuous service.
        </p>
      </section>

      <section className="site-doc-section">
        <h2>5. Intellectual property</h2>
        <p>
          The Play Grid Games name, site design, and original game implementations are protected by
          applicable IP laws. You may not copy the service wholesale or claim it as your own product.
          Game concepts inspired by classics (e.g. snake, ludo) are offered as original software
          implementations for entertainment.
        </p>
      </section>

      <section className="site-doc-section">
        <h2>6. Disclaimer of warranties</h2>
        <p>
          THE SERVICE IS PROVIDED “AS IS” AND “AS AVAILABLE” WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR
          IMPLIED, INCLUDING FITNESS FOR A PARTICULAR PURPOSE, MERCHANTABILITY, OR NON-INFRINGEMENT. We
          do not warrant that games will be uninterrupted, error-free, or free of harmful components
          introduced by third-party hosting.
        </p>
      </section>

      <section className="site-doc-section">
        <h2>7. Limitation of liability</h2>
        <p>
          To the fullest extent permitted by law, Play Grid Games and its operators are not liable for
          any indirect, incidental, special, consequential, or punitive damages, or any loss of data,
          profits, or goodwill arising from your use of the service.
        </p>
      </section>

      <section className="site-doc-section">
        <h2>8. Privacy</h2>
        <p>
          Your use is also governed by our <Link href="/privacy">Privacy Policy</Link>.
        </p>
      </section>

      <section className="site-doc-section">
        <h2>9. Changes</h2>
        <p>
          We may update these terms at any time. Continued use after changes means you accept the new
          terms. If you do not agree, stop using the service.
        </p>
      </section>

      <section className="site-doc-section">
        <h2>10. Contact</h2>
        <p>
          Questions about these terms: <Link href="/contact">Contact</Link>. Learn more on{" "}
          <Link href="/about">About</Link>.
        </p>
      </section>
    </SitePage>
  );
}
