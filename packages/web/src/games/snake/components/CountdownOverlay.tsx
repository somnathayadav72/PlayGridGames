"use client";

type Props = {
  value: number | null;
};

export function CountdownOverlay({ value }: Props) {
  if (value === null || value <= 0) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
      <div className="font-[family-name:var(--font-space)] text-[88px] leading-none text-white/90 drop-shadow-[0_8px_32px_rgba(0,0,0,0.45)] sm:text-[120px]">
        {value}
      </div>
    </div>
  );
}
