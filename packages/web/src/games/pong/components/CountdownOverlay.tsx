"use client";

type Props = { value: number | null };

export function CountdownOverlay({ value }: Props) {
  if (value === null || value <= 0) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
      <div className="font-[family-name:var(--font-space)] text-7xl font-semibold text-[#FFE9A8] drop-shadow-[0_8px_32px_rgba(0,0,0,0.5)] sm:text-8xl">
        {value}
      </div>
    </div>
  );
}
