import Link from "next/link";

const playLinks = [
  { href: "/#games", label: "All games" },
  { href: "/games/snake", label: "Snake Arena" },
  { href: "/games/ludo", label: "Ludo Arena" },
] as const;

const siteLinks = [
  { href: "/about", label: "About" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/contact", label: "Contact" },
] as const;

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="mx-auto max-w-[1200px] px-4 pb-10 pt-8 safe-pb sm:px-8 sm:pb-12 sm:pt-10">
        <div className="site-footer-inner">
          <div className="site-footer-brand">
            <Link
              href="/"
              className="inline-flex items-center gap-2 font-[family-name:var(--font-space)] text-base tracking-tight text-white/90 hover:text-white"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icon.svg" alt="" width={22} height={22} className="h-[22px] w-[22px] rounded-md" />
              <span>
                Play <span className="text-[#FFE9A8]">Grid</span> Games
              </span>
            </Link>
            <p className="mt-2 max-w-xs font-[family-name:var(--font-inter)] text-[11px] leading-relaxed text-white/40 sm:text-xs">
              Free real-time multiplayer in your browser. Room codes, no install.
            </p>
          </div>

          <nav className="site-footer-nav" aria-label="Footer">
            <div className="site-footer-col">
              <p className="site-footer-heading">Play</p>
              {playLinks.map((l) => (
                <Link key={l.href} href={l.href}>
                  {l.label}
                </Link>
              ))}
            </div>
            <div className="site-footer-col">
              <p className="site-footer-heading">Site</p>
              {siteLinks.map((l) => (
                <Link key={l.href} href={l.href}>
                  {l.label}
                </Link>
              ))}
            </div>
          </nav>
        </div>

        <div className="site-footer-bottom">
          <p>© {year} Play Grid Games</p>
          <p className="site-footer-muted">Built for friends · play in the same tab-world</p>
        </div>
      </div>
    </footer>
  );
}
