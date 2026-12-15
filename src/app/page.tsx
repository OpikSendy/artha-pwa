"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  Wallet,
  Clock,
} from "lucide-react";
import { db } from "@/db/dexie";
import { getMonthlySummaries } from "@/services/finance.service";
import { formatRupiah } from "@/utils/currency";
import { formatMonthYearLabel, toYearMonth } from "@/utils/date";
import { MonthlyDetailSheet } from "@/components/dashboard/MonthlyDetailSheet";

export default function HomePage() {
  const [hidden, setHidden] = useState(false);
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);

  const pockets = useLiveQuery(() => db.pockets.toArray(), []) ?? [];
  const debts =
    useLiveQuery(() => db.debts.where("status").notEqual("PAID").toArray(), []) ??
    [];
  const monthlyCards =
    useLiveQuery(() => getMonthlySummaries(year), [year]) ?? [];

  const totalBalance = pockets.reduce((acc, p) => acc + p.balance, 0);
  const activePayables = debts
    .filter((d) => d.kind === "PAYABLE")
    .reduce((acc, d) => acc + d.remainingAmount, 0);
  const activeReceivables = debts
    .filter((d) => d.kind === "RECEIVABLE")
    .reduce((acc, d) => acc + d.remainingAmount, 0);

  const currentYm = toYearMonth(new Date());
  const currentMonthSummary = monthlyCards.find((m) => m.yearMonth === currentYm);
  const totalIncome = currentMonthSummary?.totalIncome ?? 0;
  const totalExpense = currentMonthSummary?.totalExpense ?? 0;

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
          {hidden ? "Rp ••••••••" : formatRupiah(totalBalance)}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-4 border-t border-[#DECBB3]/20 pt-3.5">
          <div>
            <p className="text-[11px] font-medium text-[#DECBB3]">Pemasukan Bulan Ini</p>
            <p className="mt-0.5 text-sm font-semibold text-[#FFFDF9] tabular-nums">
              {hidden ? "Rp ••••••" : formatRupiah(totalIncome)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#DECBB3]">Pengeluaran Bulan Ini</p>
            <p className="mt-0.5 text-sm font-semibold text-[#FFFDF9] tabular-nums">
              {hidden ? "Rp ••••••" : formatRupiah(totalExpense)}
            </p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3" aria-label="Ringkasan cepat">
        <a
          href="/kantong/"
          data-testid="companion-pockets-card"
          className="flex flex-col justify-between rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-3.5 transition-transform active:scale-[0.98]"
        >
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-xl bg-[#EFE8DC] text-[#574C43]">
              <Wallet className="size-4" strokeWidth={1.65} aria-hidden="true" />
            </span>
            <span className="text-xs font-bold text-[#1F1915]">Kantong Saya</span>
          </div>
          <div className="mt-2.5">
            <p className="text-sm font-bold text-[#1F1915] tabular-nums">
              {hidden ? "Rp ••••••" : formatRupiah(totalBalance)}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-[#574C43]">
              {pockets.length} pos aktif
            </p>
          </div>
        </a>

        <a
          href="/riwayat/?filter=DEBT"
          data-testid="companion-debts-card"
          className="flex flex-col justify-between rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-3.5 transition-transform active:scale-[0.98]"
        >
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-xl bg-[#EFE8DC] text-[#574C43]">
              <Clock className="size-4" strokeWidth={1.65} aria-hidden="true" />
            </span>
            <span className="text-xs font-bold text-[#1F1915]">Utang &amp; Piutang</span>
          </div>
          <div className="mt-2.5 space-y-0.5">
            <p className="text-[11px] font-semibold text-[#9E3329] tabular-nums">
              Utang: {hidden ? "••••" : formatRupiah(activePayables)}
            </p>
            <p className="text-[11px] font-semibold text-[#1E6B43] tabular-nums">
              Piutang: {hidden ? "••••" : formatRupiah(activeReceivables)}
            </p>
          </div>
        </a>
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
              onClick={() => setYear((y) => y - 1)}
              className="flex min-h-11 min-w-11 items-center justify-center text-[#574C43]"
            >
              <ChevronLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <span className="px-1 text-xs font-bold text-[#1F1915] tabular-nums">
              {year}
            </span>
            <button
              type="button"
              data-testid="year-next-btn"
              aria-label="Tahun berikutnya"
              onClick={() => setYear((y) => y + 1)}
              className="flex min-h-11 min-w-11 items-center justify-center text-[#574C43]"
            >
              <ChevronRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>

        {monthlyCards.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#C9A25D] bg-[#FFFDF9] p-5 text-center">
            <p className="text-sm font-semibold text-[#1F1915]">
              Belum ada catatan di tahun {year}
            </p>
            <p className="mt-1 text-xs font-medium text-[#574C43]">
              Tekan tombol + di tengah bawah untuk mencatat pemasukan atau pengeluaran pertama.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {monthlyCards.map((item) => (
              <article
                key={item.yearMonth}
                data-testid={`monthly-card-${item.yearMonth}`}
                onClick={() => setSelectedMonth(item.yearMonth)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedMonth(item.yearMonth);
                  }
                }}
                className="walnut-card cursor-pointer rounded-2xl p-4 text-[#FFFDF9] transition-transform active:scale-[0.99]"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#FFFDF9]">
                    {formatMonthYearLabel(item.yearMonth)}
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      item.badge === "Defisit"
                        ? "bg-[#9E3329]/45 text-[#FFDAD6]"
                        : "bg-[#C9A25D]/25 text-[#E7C37A]"
                    }`}
                  >
                    {item.badge}
                  </span>
                </div>
                <p className="mt-1.5 text-base font-bold text-[#E7C37A] tabular-nums">
                  Sisa Uang: {hidden ? "Rp ••••••" : formatRupiah(item.remaining)}
                </p>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#FFFDF9]/15">
                  <div
                    className="walnut-bar-fill h-full rounded-full transition-all"
                    style={{ width: `${item.ratio}%` }}
                  />
                </div>
                <div className="mt-2.5 flex items-center justify-between text-xs text-[#DECBB3] tabular-nums">
                  <span>
                    Pemasukan {hidden ? "••••" : formatRupiah(item.totalIncome)}
                  </span>
                  <span>
                    Pengeluaran {hidden ? "••••" : formatRupiah(item.totalExpense)}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <MonthlyDetailSheet
        yearMonth={selectedMonth}
        hidden={hidden}
        onClose={() => setSelectedMonth(null)}
      />
    </div>
  );
}
