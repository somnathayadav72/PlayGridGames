import type { ReactNode } from "react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";

type Props = {
  eyebrow?: string;
  title: string;
  lead?: string;
  children: ReactNode;
};

/** Shared shell for About / Privacy / Terms style pages */
export function SitePage({ eyebrow, title, lead, children }: Props) {
  return (
    <div className="hub-page">
      <Navbar variant="hub" />
      <main className="mx-auto max-w-[720px] px-4 pb-12 pt-2 sm:px-8 sm:pb-16 sm:pt-6">
        <article className="site-doc rounded-2xl border border-white/10 bg-white/[0.04] p-5 shadow-[0_8px_24px_rgba(0,0,0,0.25)] sm:p-8">
          {eyebrow && <p className="label mb-2 sm:mb-3">{eyebrow}</p>}
          <h1 className="font-[family-name:var(--font-space)] text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            {title}
          </h1>
          {lead && (
            <p className="mt-3 font-[family-name:var(--font-inter)] text-sm leading-relaxed text-white/60 sm:text-base">
              {lead}
            </p>
          )}
          <div className="site-doc-body mt-8 font-[family-name:var(--font-inter)] text-sm leading-relaxed text-white/70 sm:text-[0.95rem]">
            {children}
          </div>
        </article>
      </main>
      <Footer />
    </div>
  );
}
