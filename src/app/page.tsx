"use client";

import { useState } from "react";
import { Eye, EyeOff, ChevronLeft, ChevronRight, ShieldCheck } from "lucide-react";

export default function HomePage() {
  const [hidden, setHidden] = useState(false);

  return (
    <div className="space-y-5 pt-2">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-brand text-2xl font-bold tracking-[0.06em] text-[#8C6223]">
            ARTHA
          </h1>
          <p className="text-xs font-medium text-[#574C43]">
            Kelola Keuangan Pribadi
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2D7C5] bg-[#FFFDF9] px-3 py-1.5 text-xs font-semibold text-[#1E6B43]">
          <ShieldCheck className="size-4" strokeWidth={1.75} aria-hidden="true" />
          Siap Offline
        </span>
      </header>

      <section
        data-testid="hero-balance-card"
        className="walnut-card rounded-2xl p-5 text-[#FFFDF9]"
      >
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium text-[#DECBB3]">Total Sisa Uang</p>
          <button
            type="button"
            data-testid="privacy-toggle-btn"
            aria-label={hidden ? "Tampilkan nominal saldo" : "Sembunyikan nominal saldo"}
            onClick={() => setHidden((prev) => !prev)}
            className="flex min-h-11 min-w-11 -mr-2 -mt-2 items-center justify-center rounded-full text-[#DECBB3] active:scale-95"
          >
            {hidden ? (
              <EyeOff className="size-[18px]" strokeWidth={1.65} aria-hidden="true" />
            ) : (
              <Eye className="size-[18px]" strokeWidth={1.65} aria-hidden="true" />
            )}
          </button>
        </div>

        <p
          data-testid="hero-total-balance"
          className="mt-0.5 text-[28px] font-bold leading-tight tracking-[-0.02em] text-[#E7C37A] tabular-nums"
        >
          {hidden ? "Rp ••••••••" : "Rp 28.450.000"}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-4 border-t border-[#DECBB3]/20 pt-3.5">
          <div>
            <p className="text-[11px] font-medium text-[#DECBB3]">Total Pemasukan</p>
            <p className="mt-0.5 text-sm font-semibold text-[#FFFDF9] tabular-nums">
              {hidden ? "Rp ••••••" : "Rp 45.200.000"}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#DECBB3]">Total Pengeluaran</p>
            <p className="mt-0.5 text-sm font-semibold text-[#FFFDF9] tabular-nums">
              {hidden ? "Rp ••••••" : "Rp 16.750.000"}
            </p>
          </div>
        </div>
      </section>

      <section data-testid="monthly-cards-section" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold tracking-[-0.01em] text-[#1F1915]">
            Sisa Uang Tiap Bulan
          </h2>
          <div
            data-testid="year-stepper"
            className="inline-flex items-center rounded-lg border border-[#C9A25D] bg-[#FFFDF9]"
          >
            <button
              type="button"
              data-testid="year-prev-btn"
              aria-label="Tahun sebelumnya"
              className="flex min-h-11 min-w-11 items-center justify-center text-[#574C43]"
            >
              <ChevronLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <span className="px-1 text-xs font-bold text-[#1F1915] tabular-nums">
              2026
            </span>
            <button
              type="button"
              data-testid="year-next-btn"
              aria-label="Tahun berikutnya"
              className="flex min-h-11 min-w-11 items-center justify-center text-[#574C43]"
            >
              <ChevronRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>

        <article
          data-testid="monthly-card-2026-12"
          className="walnut-card rounded-2xl p-4 text-[#FFFDF9]"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#FFFDF9]">Desember 2026</h3>
            <span className="rounded-full bg-[#C9A25D]/25 px-2.5 py-0.5 text-[11px] font-semibold text-[#E7C37A]">
              Aktif
            </span>
          </div>
          <p className="mt-1.5 text-base font-bold text-[#E7C37A] tabular-nums">
            Sisa Uang: {hidden ? "Rp ••••••" : "Rp 5.820.000"}
          </p>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#FFFDF9]/15">
            <div className="walnut-bar-fill h-full w-[68%] rounded-full" />
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs text-[#DECBB3] tabular-nums">
            <span>Pemasukan {hidden ? "••••" : "Rp 8.500.000"}</span>
            <span>Pengeluaran {hidden ? "••••" : "Rp 2.680.000"}</span>
          </div>
        </article>
      </section>
    </div>
  );
}
