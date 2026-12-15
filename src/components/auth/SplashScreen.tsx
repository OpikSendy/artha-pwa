"use client";

import { useEffect, useState } from "react";

export function SplashScreen() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const durationMs = 850;
    const start = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / durationMs);
      // Ease-out curve for natural 0-100% fill
      const eased = 1 - Math.pow(1 - ratio, 2);
      setProgress(Math.round(eased * 100));
      if (ratio < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, []);

  return (
    <section
      data-testid="splash-screen"
      aria-label="Memuat ARTHA"
      className="relative mx-auto flex min-h-dvh max-w-[430px] flex-col items-center justify-between px-6 py-12 text-[#FFFDF9]"
      style={{
        backgroundImage:
          "repeating-linear-gradient(90deg, rgba(255,245,230,0.025) 0px, rgba(255,245,230,0.025) 1px, transparent 1px, transparent 6px), linear-gradient(180deg, #432A18 0%, #2B1A0E 50%, #1D1008 100%)",
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 rounded-[28px] border border-[#C9A25D]/60"
      />

      <div className="h-4" aria-hidden="true" />

      <div className="relative z-10 flex flex-col items-center text-center">
        <img
          src="/icons/artha-emblem.webp"
          alt="Logo ARTHA"
          width={112}
          height={112}
          className="size-28 rounded-[26px] shadow-[0_16px_36px_rgba(0,0,0,0.45)]"
        />
        <h1 className="font-brand mt-5 text-[32px] font-bold tracking-[0.08em] text-[#E7C37A]">
          ARTHA
        </h1>
        <p className="mt-1 text-xs font-medium tracking-wide text-[#DECBB3]">
          Kelola Keuangan Pribadi
        </p>
      </div>

      <div className="relative z-10 flex flex-col items-center gap-2.5 pb-2">
        <div className="flex w-48 items-center justify-between text-[11px] font-semibold text-[#DECBB3] tabular-nums">
          <span>Memuat data lokal</span>
          <span data-testid="splash-progress-text" className="text-[#E7C37A]">
            {progress}%
          </span>
        </div>
        <div className="h-1.5 w-48 overflow-hidden rounded-full border border-[#C9A25D]/35 bg-[#FFFDF9]/10">
          <div
            data-testid="splash-progress-bar"
            className="walnut-bar-fill h-full rounded-full transition-[width] duration-75 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </section>
  );
}
