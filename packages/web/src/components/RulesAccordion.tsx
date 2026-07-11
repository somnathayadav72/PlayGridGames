"use client";

import { useId, useState } from "react";

type Props = {
  /** Header label, e.g. "How to play" */
  title?: string;
  items: string[];
  /** Start expanded (default closed to save space) */
  defaultOpen?: boolean;
  className?: string;
};

export function RulesAccordion({
  title = "Rules & tips",
  items,
  defaultOpen = false,
  className = "",
}: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  if (items.length === 0) return null;

  return (
    <div className={`mt-5 overflow-hidden rounded-2xl bg-white/8 ${className}`.trim()}>
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-white/5 active:bg-white/8"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
      >
        <span className="font-[family-name:var(--font-space)] text-sm tracking-wide text-white/85">
          {title}
        </span>
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white/70"
          aria-hidden
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 14 14"
            fill="none"
            className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          >
            <path
              d="M3 5l4 4 4-4"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </button>

      <div
        id={panelId}
        role="region"
        hidden={!open}
        className={open ? "border-t border-white/10 px-4 pb-3.5 pt-2.5" : undefined}
      >
        {open && (
          <ul className="space-y-2 font-[family-name:var(--font-inter)] text-xs leading-relaxed text-white/50">
            {items.map((item) => (
              <li key={item} className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-white/35" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
