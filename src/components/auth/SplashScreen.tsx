"use client";

export function SplashScreen() {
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

      <div className="relative z-10 flex flex-col items-center gap-3 pb-2">
        <div className="h-1.5 w-44 overflow-hidden rounded-full border border-[#C9A25D]/35 bg-[#FFFDF9]/10">
          <div className="walnut-bar-fill h-full w-2/3 animate-pulse rounded-full" />
        </div>
        <p className="text-[10px] font-medium tracking-widest text-[#DECBB3]/80 uppercase">
          Offline Personal Wealth
        </p>
      </div>
    </section>
  );
}
