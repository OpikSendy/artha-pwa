"use client";

import { useState } from "react";
import {
  TrendingUp,
  Utensils,
  ShoppingCart,
  Bus,
  Plus,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { db } from "@/db/dexie";

interface OnboardingViewProps {
  onRegister: () => void;
  onLogin: () => void;
}

const SLIDES = [
  {
    title: "Pantau Sisa Uang Tiap Bulan",
    description:
      "Lihat sisa saldo, pemasukan, dan pengeluaran bulanan dalam satu tampilan rapi.",
  },
  {
    title: "Catat Transaksi Lebih Cepat",
    description:
      "Cukup sekali sentuh untuk mencatat pengeluaran dan pemasukan harianmu.",
  },
  {
    title: "Atur Target Tabunganmu",
    description:
      "Wujudkan rencana keuanganmu dengan kantong tabungan yang terukur.",
  },
];

export function OnboardingView({ onRegister, onLogin }: OnboardingViewProps) {
  const [step, setStep] = useState(0);

  async function markSeenAndGo(target: "login" | "register") {
    await db.settings.put({ key: "onboardingSeen", value: "true" }).catch(() => undefined);
    if (target === "register") onRegister();
    else onLogin();
  }

  return (
    <main
      data-testid="onboarding-view"
      className="safe-top safe-bottom mx-auto flex min-h-dvh max-w-[430px] flex-col justify-between bg-[#F7F3EC] px-6 py-5"
    >
      <header className="flex min-h-11 items-center justify-end">
        {step < 2 ? (
          <button
            type="button"
            data-testid="onboarding-skip-btn"
            onClick={() => markSeenAndGo("login")}
            className="min-h-11 px-3 text-xs font-bold text-[#8C6223] active:scale-95"
          >
            Lewati
          </button>
        ) : null}
      </header>

      <div className="flex flex-1 flex-col items-center justify-center py-4">
        <div className="mb-8 flex h-[240px] w-full items-center justify-center">
          {step === 0 ? (
            <div className="relative flex w-64 flex-col gap-2.5">
              <div className="walnut-card -rotate-1 rounded-2xl p-3.5 text-[#FFFDF9]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold">Desember</span>
                  <TrendingUp className="size-4 text-[#E7C37A]" strokeWidth={2} aria-hidden="true" />
                </div>
                <p className="mt-1 text-base font-bold text-[#E7C37A] tabular-nums">
                  Rp 6.750.000
                </p>
                <div className="mt-2 h-1.5 w-full rounded-full bg-[#FFFDF9]/15">
                  <div className="walnut-bar-fill h-full w-3/4 rounded-full" />
                </div>
              </div>

              <div className="ml-4 rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-3 shadow-sm">
                <p className="text-[10px] font-semibold text-[#75685C]">November</p>
                <p className="text-sm font-bold text-[#1F1915] tabular-nums">
                  Rp 5.200.000
                </p>
              </div>

              <div className="mr-4 rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-3 shadow-sm">
                <p className="text-[10px] font-semibold text-[#75685C]">Oktober</p>
                <p className="text-sm font-bold text-[#1F1915] tabular-nums">
                  Rp 5.550.000
                </p>
              </div>
            </div>
          ) : step === 1 ? (
            <div className="relative flex h-56 w-64 items-center justify-center">
              <div className="h-52 w-36 rounded-[28px] border-2 border-[#3B2618] bg-[#FFFDF9] p-3 shadow-[0_12px_28px_rgba(33,19,10,0.12)]">
                <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#E2D7C5]" />
                <div className="space-y-2">
                  <div className="h-8 rounded-xl bg-[#EFE8DC]" />
                  <div className="h-14 rounded-xl bg-[#F7F3EC] border border-[#E2D7C5]" />
                </div>
              </div>

              <div className="walnut-card absolute -left-2 top-8 flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold text-[#FFFDF9]">
                <Utensils className="size-3.5 text-[#E7C37A]" strokeWidth={2} aria-hidden="true" />
                Makan
              </div>
              <div className="walnut-card absolute -left-4 top-20 flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold text-[#FFFDF9]">
                <ShoppingCart className="size-3.5 text-[#E7C37A]" strokeWidth={2} aria-hidden="true" />
                Belanja
              </div>
              <div className="walnut-card absolute -left-1 top-32 flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold text-[#FFFDF9]">
                <Bus className="size-3.5 text-[#E7C37A]" strokeWidth={2} aria-hidden="true" />
                Transport
              </div>

              <div className="center-fab absolute bottom-3 right-5 flex size-14 items-center justify-center rounded-full text-[#E7C37A]">
                <Plus className="size-6" strokeWidth={2.4} aria-hidden="true" />
              </div>
            </div>
          ) : (
            <div className="relative flex h-56 w-64 items-center justify-center">
              <div className="walnut-card flex size-36 flex-col items-center justify-center rounded-3xl p-4 text-center">
                <ShieldCheck className="size-10 text-[#E7C37A]" strokeWidth={1.65} aria-hidden="true" />
                <p className="mt-2 text-xs font-bold text-[#FFFDF9]">Dana Darurat</p>
                <p className="text-[11px] font-semibold text-[#E7C37A] tabular-nums">
                  Rp 10.000.000
                </p>
              </div>

              <div className="absolute -bottom-1 -left-1 flex items-center gap-2 rounded-2xl border border-[#C9A25D] bg-[#FFFDF9] px-3 py-2 shadow-md">
                <Wallet className="size-4 text-[#8C6223]" strokeWidth={1.75} aria-hidden="true" />
                <span className="text-xs font-bold text-[#1F1915]">Dompet Terpisah</span>
              </div>

              <div className="absolute -top-1 right-1 flex items-center gap-1 rounded-full border border-[#C9A25D] bg-[#F3EAD8] px-3 py-1 text-xs font-bold text-[#8C6223] shadow-sm">
                <TrendingUp className="size-3.5" strokeWidth={2} aria-hidden="true" />
                Tercapai 85%
              </div>
            </div>
          )}
        </div>

        <h1 className="text-center text-[22px] font-bold leading-snug tracking-[-0.02em] text-[#1F1915]">
          {SLIDES[step].title}
        </h1>
        <p className="mt-2.5 max-w-[300px] text-center text-sm font-medium leading-relaxed text-[#574C43]">
          {SLIDES[step].description}
        </p>
      </div>

      <footer className="space-y-5 pb-2">
        <div className="flex items-center justify-center gap-1" aria-label="Progres slide">
          {SLIDES.map((_, idx) => {
            const active = idx === step;
            return (
              <button
                key={idx}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setStep(idx)}
                className="flex min-h-11 min-w-11 items-center justify-center"
              >
                <span
                  className={`block h-2 rounded-full transition-all ${
                    active ? "w-6 bg-[#C9A25D]" : "w-2 bg-[#DECBB3]"
                  }`}
                />
              </button>
            );
          })}
        </div>

        {step < 2 ? (
          <button
            type="button"
            data-testid="onboarding-next-btn"
            onClick={() => setStep((s) => Math.min(2, s + 1))}
            className="walnut-card min-h-12 w-full rounded-2xl text-sm font-bold text-[#FFFDF9] active:scale-[0.98]"
          >
            Lanjut
          </button>
        ) : (
          <div className="space-y-2.5">
            <button
              type="button"
              data-testid="onboarding-register-btn"
              onClick={() => markSeenAndGo("register")}
              className="walnut-card min-h-12 w-full rounded-2xl text-sm font-bold text-[#FFFDF9] active:scale-[0.98]"
            >
              Daftar Sekarang
            </button>
            <button
              type="button"
              data-testid="onboarding-login-btn"
              onClick={() => markSeenAndGo("login")}
              className="min-h-12 w-full rounded-2xl border border-[#C9A25D] bg-[#FFFDF9] text-sm font-bold text-[#1F1915] active:scale-[0.98]"
            >
              Masuk
            </button>
          </div>
        )}
      </footer>
    </main>
  );
}
