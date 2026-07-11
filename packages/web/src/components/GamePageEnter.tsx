"use client";

import type { ReactNode } from "react";

/** Soft enter animation when a game route mounts. */
export function GamePageEnter({ children }: { children: ReactNode }) {
  return <div className="game-page-enter">{children}</div>;
}
