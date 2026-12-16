"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Eye,
  EyeOff,
  TrendingUp,
  ArrowDown,
  ChevronRight,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
} from "lucide-react";
import {
  IconAnggaran,
  IconBulanan,
  IconCatat,
  IconDompet,
  IconLaporan,
  IconTabungan,
  IconTagihan,
  IconTransfer,
} from "@/components/ui/ArthaIcons";
import { db } from "@/db/dexie";
import {
  getAllocationBreakdown,
  getMonthlySummaries,
} from "@/services/finance.service";
import { arthaKeys } from "@/lib/query";
import { navigateArtha } from "@/lib/navigation";
import { formatRupiah } from "@/utils/currency";
import { formatMonthYearLabel, toDateKey } from "@/utils/date";
import { MonthlyDetailSheet } from "@/components/dashboard/MonthlyDetailSheet";
import { openArthaContextSheet, openArthaEditTx } from "@/components/navigation/AppShell";

export function HomeView() {
  const [hidden, setHidden] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const currentYear = new Date().getFullYear();

  const { data: profile } = useQuery({
    queryKey: [...arthaKeys.authState, "profile"],
    queryFn: async () => (await db.profiles.toCollection().first()) ?? null,
  });

  const { data: pockets = [] } = useQuery({
    queryKey: arthaKeys.pockets,
    queryFn: () => db.pockets.orderBy("sortOrder").toArray(),
  });

  const { data: allocation } = useQuery({
    queryKey: [...arthaKeys.pockets, "allocation"],
    queryFn: () => getAllocationBreakdown(),
  });

  const { data: monthlyCards = [] } = useQuery({
    queryKey: arthaKeys.monthly(currentYear),
    queryFn: () => getMonthlySummaries(currentYear),
  });

  const { data: allTransactions = [] } = useQuery({
    queryKey: [...arthaKeys.transactions, "recent"],
    queryFn: () => db.transactions.orderBy("occurredAt").reverse().limit(4).toArray(),
  });

  const walletBalance = pockets
    .filter((p) => p.kind === "WALLET")
    .reduce((acc, p) => acc + p.balance, 0);
  const savingsBalance = pockets
    .filter((p) => p.kind === "SAVINGS")
    .reduce((acc, p) => acc + p.balance, 0);
  const totalBalance = walletBalance + savingsBalance;
  const totalIncome = monthlyCards.reduce((acc, m) => acc + m.totalIncome, 0);
  const totalExpense = monthlyCards.reduce((acc, m) => acc + m.totalExpense, 0);
  const previewMonths = monthlyCards.slice(0, 2);

  return (
    <div className="space-y-5 pt-2">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-brand text-2xl font-bold tracking-[0.06em] text-[#8C6223]">
            ARTHA
          </h1>
          <p className="text-xs font-medium text-[#574C43]">
            {profile?.fullName
              ? `Halo, ${profile.fullName.split(" ")[0]} · Kelola Keuangan Pribadi`
              : "Kelola Keuangan Pribadi"}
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
        <p className="mt-1 text-[11px] font-medium text-[#DECBB3] tabular-nums">
          Dompet {hidden ? "••••" : formatRupiah(walletBalance)} · Tabungan{" "}
          {hidden ? "••••" : formatRupiah(savingsBalance)}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-4 border-t border-[#DECBB3]/20 pt-3.5">
          <div>
            <p className="text-[11px] font-medium text-[#DECBB3]">Total Pemasukan</p>
            <p className="mt-0.5 flex items-center gap-1 text-sm font-semibold text-[#FFFDF9] tabular-nums">
              {hidden ? "Rp ••••••" : formatRupiah(totalIncome)}
              <TrendingUp className="size-3.5 text-[#7AD49B]" strokeWidth={2} aria-hidden="true" />
            </p>
          </div>
          <div className="border-l border-[#DECBB3]/20 pl-4">
            <p className="text-[11px] font-medium text-[#DECBB3]">Total Pengeluaran</p>
            <p className="mt-0.5 flex items-center gap-1 text-sm font-semibold text-[#FFFDF9] tabular-nums">
              {hidden ? "Rp ••••••" : formatRupiah(totalExpense)}
              <ArrowDown className="size-3.5 text-[#F29B8E]" strokeWidth={2} aria-hidden="true" />
            </p>
          </div>
        </div>
      </section>

      <section
        data-testid="quick-hub-grid"
        aria-label="Menu cepat"
        className="grid grid-cols-4 gap-2.5"
      >
        <button
          type="button"
          data-testid="hub-catat"
          onClick={() =>
            openArthaContextSheet({
              mode: "EXPENSE",
              showModeSwitcher: true,
              allowedModes: ["EXPENSE", "INCOME"],
              sheetTitle: "Catat Arus Kas",
            })
          }
          className="flex min-h-[74px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] px-1 py-2.5 transition-transform active:scale-95"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-[#F4ECE0]">
            <IconCatat size={22} />
          </span>
          <span className="text-[11px] font-semibold text-[#1F1915]">Catat</span>
        </button>

        <button
          type="button"
          data-testid="hub-bulanan"
          onClick={() => navigateArtha("/bulanan/")}
          className="flex min-h-[74px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] px-1 py-2.5 transition-transform active:scale-95"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-[#F4ECE0]">
            <IconBulanan size={22} />
          </span>
          <span className="text-[11px] font-semibold text-[#1F1915]">Bulanan</span>
        </button>

        <button
          type="button"
          data-testid="hub-tabungan"
          onClick={() => navigateArtha("/kantong/")}
          className="flex min-h-[74px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] px-1 py-2.5 transition-transform active:scale-95"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-[#F4ECE0]">
            <IconTabungan size={22} />
          </span>
          <span className="text-[11px] font-semibold text-[#1F1915]">Tabungan</span>
        </button>

        <button
          type="button"
          data-testid="hub-anggaran"
          onClick={() => navigateArtha("/anggaran/")}
          className="flex min-h-[74px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] px-1 py-2.5 transition-transform active:scale-95"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-[#F4ECE0]">
            <IconAnggaran size={22} />
          </span>
          <span className="text-[11px] font-semibold text-[#1F1915]">Anggaran</span>
        </button>

        <button
          type="button"
          data-testid="hub-transfer"
          onClick={() =>
            openArthaContextSheet({
              mode: "TRANSFER",
              showModeSwitcher: false,
              transferKind: "GENERAL",
              sheetTitle: "Transfer Antar Kantong",
            })
          }
          className="flex min-h-[74px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] px-1 py-2.5 transition-transform active:scale-95"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-[#F4ECE0]">
            <IconTransfer size={22} />
          </span>
          <span className="text-[11px] font-semibold text-[#1F1915]">Transfer</span>
        </button>

        <button
          type="button"
          data-testid="hub-tagihan"
          onClick={() => navigateArtha("/tagihan/")}
          className="flex min-h-[74px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] px-1 py-2.5 transition-transform active:scale-95"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-[#F4ECE0]">
            <IconTagihan size={22} />
          </span>
          <span className="text-[11px] font-semibold text-[#1F1915]">Tagihan</span>
        </button>

        <button
          type="button"
          data-testid="hub-laporan"
          onClick={() => navigateArtha("/laporan/")}
          className="flex min-h-[74px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] px-1 py-2.5 transition-transform active:scale-95"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-[#F4ECE0]">
            <IconLaporan size={22} />
          </span>
          <span className="text-[11px] font-semibold text-[#1F1915]">Laporan</span>
        </button>

        <button
          type="button"
          data-testid="hub-dompet"
          onClick={() => navigateArtha("/dompet/")}
          className="flex min-h-[74px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] px-1 py-2.5 transition-transform active:scale-95"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-[#F4ECE0]">
            <IconDompet size={22} />
          </span>
          <span className="text-[11px] font-semibold text-[#1F1915]">Dompet</span>
        </button>
      </section>

      {allocation && allocation.items.length > 0 ? (
        <section
          data-testid="home-allocation-section"
          className="space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold tracking-[-0.01em] text-[#1F1915]">
              Sebaran Uang Saat Ini
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="home-kartu-shortcut"
                onClick={() => navigateArtha("/kartu/")}
                className="inline-flex min-h-11 items-center gap-0.5 text-xs font-semibold text-[#5A391E]"
              >
                Kartu Saya
                <ChevronRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => navigateArtha("/dompet/")}
                className="inline-flex min-h-11 items-center gap-0.5 text-xs font-semibold text-[#8C6223]"
              >
                Atur Dompet
                <ChevronRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="divide-y divide-[#E2D7C5] rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9]">
            {allocation.items.map((item) => {
              const isWallet = item.kind === "WALLET";
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`allocation-item-${item.id}`}
                  onClick={() => navigateArtha(isWallet ? "/dompet/" : "/kantong/")}
                  className="flex w-full flex-col gap-1.5 px-3.5 py-3 text-left transition-colors active:bg-[#F7F3EC]"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="truncate text-xs font-bold text-[#1F1915]">
                        {item.name}
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          isWallet
                            ? "bg-[#EFE8DC] text-[#574C43]"
                            : "bg-[#F3EAD8] text-[#8C6223]"
                        }`}
                      >
                        {isWallet ? "Dompet" : "Tabungan"}
                      </span>
                    </div>
                    <span className="shrink-0 text-xs font-bold text-[#1F1915] tabular-nums">
                      {hidden ? "Rp ••••••" : formatRupiah(item.balance)}
                    </span>
                  </div>
                  <div className="flex w-full items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EFE8DC]">
                      <div
                        className="walnut-bar-fill h-full rounded-full transition-all"
                        style={{ width: `${item.sharePercent}%` }}
                      />
                    </div>
                    <span className="w-8 text-right text-[10px] font-semibold text-[#75685C] tabular-nums">
                      {item.sharePercent}%
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      <section data-testid="monthly-preview-row" className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold tracking-[-0.01em] text-[#1F1915]">
            Sisa Uang Tiap Bulan
          </h2>
          <button
            type="button"
            onClick={() => navigateArtha("/bulanan/")}
            className="inline-flex min-h-11 items-center gap-0.5 text-xs font-semibold text-[#8C6223]"
          >
            Lihat Semua
            <ChevronRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {previewMonths.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#C9A25D] bg-[#FFFDF9] p-4 text-center">
            <p className="text-xs font-semibold text-[#1F1915]">
              Belum ada catatan bulan ini
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-[#574C43]">
              Ketuk Catat atau tombol + di tengah untuk mulai mencatat.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {previewMonths.map((item, idx) => {
              const isFeatured = idx === 0;
              return (
                <article
                  key={item.yearMonth}
                  data-testid={`monthly-preview-${item.yearMonth}`}
                  onClick={() => setSelectedMonth(item.yearMonth)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedMonth(item.yearMonth);
                    }
                  }}
                  className={
                    isFeatured
                      ? "walnut-card cursor-pointer rounded-2xl p-3.5 text-[#FFFDF9] transition-transform active:scale-[0.98]"
                      : "cursor-pointer rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-3.5 text-[#1F1915] shadow-[0_2px_8px_rgba(31,25,21,0.03)] transition-transform active:scale-[0.98]"
                  }
                >
                  <p
                    className={`text-xs font-bold ${
                      isFeatured ? "text-[#FFFDF9]" : "text-[#1F1915]"
                    }`}
                  >
                    {formatMonthYearLabel(item.yearMonth)}
                  </p>
                  <p
                    className={`mt-1 text-sm font-bold tabular-nums ${
                      isFeatured ? "text-[#E7C37A]" : "text-[#5A391E]"
                    }`}
                  >
                    {hidden ? "Rp ••••••" : formatRupiah(item.remaining)}
                  </p>
                  <p
                    className={`mt-0.5 truncate text-[10px] font-medium tabular-nums ${
                      isFeatured ? "text-[#DECBB3]" : "text-[#75685C]"
                    }`}
                  >
                    {hidden
                      ? "••••••••"
                      : item.openingBalance > 0 && item.totalIncome === 0
                        ? `Awal ${formatRupiah(item.openingBalance)} · Keluar ${formatRupiah(item.totalExpense)}`
                        : `Dana ${formatRupiah(item.availableFunds)} · Keluar ${formatRupiah(item.totalExpense)}`}
                  </p>
                  <div
                    className={`mt-2.5 h-1.5 w-full overflow-hidden rounded-full ${
                      isFeatured ? "bg-[#FFFDF9]/15" : "bg-[#EFE8DC]"
                    }`}
                  >
                    <div
                      className="walnut-bar-fill h-full rounded-full"
                      style={{ width: `${item.ratio}%` }}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section data-testid="recent-transactions-section" className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold tracking-[-0.01em] text-[#1F1915]">
            Riwayat Terakhir
          </h2>
          <button
            type="button"
            onClick={() => navigateArtha("/riwayat/")}
            className="inline-flex min-h-11 items-center gap-0.5 text-xs font-semibold text-[#8C6223]"
          >
            Lihat Semua
            <ChevronRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {allTransactions.length === 0 ? (
          <div className="rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-4 text-center text-xs font-medium text-[#574C43]">
            Belum ada riwayat transaksi terbaru.
          </div>
        ) : (
          <div className="divide-y divide-[#E2D7C5] rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9]">
            {allTransactions.map((tx) => {
              const isIncome =
                tx.type === "INCOME" ||
                tx.type === "OPENING_BALANCE" ||
                (tx.type === "DEBT_ORIGIN" && tx.category === "Pinjaman Diterima");
              const isTransfer = tx.type === "TRANSFER";
              const isDebt = tx.type === "DEBT_PAYMENT" || tx.type === "DEBT_ORIGIN";
              const sign = isIncome ? "+" : isTransfer ? undefined : "-";
              const amountColor = isIncome
                ? "text-[#1E6B43]"
                : isTransfer
                  ? "text-[#8C6223]"
                  : "text-[#9E3329]";

              return (
                <article
                  key={tx.id}
                  onClick={() => {
                    if (tx.type === "INCOME" || tx.type === "EXPENSE") {
                      openArthaEditTx(tx);
                    }
                  }}
                  className="flex cursor-pointer items-center justify-between gap-3 px-3.5 py-3 active:bg-[#F7F3EC]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#EFE8DC] text-[#574C43]">
                      {isIncome ? (
                        <ArrowDownLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />
                      ) : isTransfer ? (
                        <IconTransfer size={16} />
                      ) : isDebt ? (
                        <Clock className="size-4" strokeWidth={1.75} aria-hidden="true" />
                      ) : (
                        <ArrowUpRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#1F1915]">
                        {tx.category}
                      </p>
                      <time
                        dateTime={toDateKey(tx.occurredAt)}
                        className="block text-[11px] font-medium text-[#75685C] tabular-nums"
                      >
                        {toDateKey(tx.occurredAt)}
                      </time>
                    </div>
                  </div>
                  <p className={`shrink-0 text-sm font-bold tabular-nums ${amountColor}`}>
                    {hidden ? "Rp ••••" : formatRupiah(tx.amount, { sign })}
                  </p>
                </article>
              );
            })}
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
