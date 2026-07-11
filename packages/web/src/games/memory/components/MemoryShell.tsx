"use client";

import type { ReactNode } from "react";

type Props = {
  onExit: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
};

/** Shared chrome for in-game memory sessions (matches other game shells). */
export function MemoryShell({ onExit, title, subtitle, children, footer }: Props) {
  return (
    <div className="flex min-h-dvh flex-col overflow-y-auto safe-pb">
      <header className="mx-auto flex w-full max-w-lg items-center gap-2 px-3 py-3 safe-pt sm:px-4">
        <button
          type="button"
          onClick={onExit}
          className="shrink-0 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] text-white/80 hover:bg-white/16"
        >
          ← Menu
        </button>
        <div className="min-w-0 flex-1 rounded-xl bg-white/[0.07] px-3 py-1.5 backdrop-blur-md">
          <p className="truncate font-[family-name:var(--font-space)] text-sm text-white">{title}</p>
          {subtitle ? (
            <p className="truncate font-[family-name:var(--font-inter)] text-[11px] text-white/50">
              {subtitle}
            </p>
          ) : null}
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col px-3 pb-4 sm:px-4">{children}</main>
      {footer}
    </div>
  );
}
