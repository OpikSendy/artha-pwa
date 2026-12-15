"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { db } from "@/db/dexie";
import { getCategoryReport } from "@/services/budget.service";
import { arthaKeys } from "@/lib/query";
import { navigateArtha } from "@/lib/navigation";
import { formatRupiah } from "@/utils/currency";
import { formatMonthYearLabel, toYearMonth } from "@/utils/date";
import { ArthaSelect } from "@/components/ui/ArthaSelect";
import { LaporanSubNav } from "@/components/navigation/LaporanSubNav";

function buildRecentMonthOptions(count = 6) {
  const now = new Date();
  const list: { value: string; label: string }[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const ym = toYearMonth(d);
    list.push({ value: ym, label: formatMonthYearLabel(ym) });
  }
  return list;
}

export function LaporanView() {
  const monthOptions = buildRecentMonthOptions(6);
  const [selectedYm, setSelectedYm] = useState(monthOptions[0].value);

  const { data: report } = useQuery({
    queryKey: arthaKeys.report(selectedYm),
    queryFn: () => getCategoryReport(selectedYm),
  });

  const { data: pockets = [] } = useQuery({
    queryKey: arthaKeys.pockets,
    queryFn: () => db.pockets.toArray(),
  });

  const { data: debts = [] } = useQuery({
    queryKey: arthaKeys.debts,
    queryFn: () => db.debts.where("status").notEqual("PAID").toArray(),
  });

  const totalCash = pockets.reduce((acc, p) => acc + p.balance, 0);
  const activeReceivables = debts
    .filter((d) => d.kind === "RECEIVABLE")
    .reduce((acc, d) => acc + d.remainingAmount, 0);
  const activePayables = debts
    .filter((d) => d.kind === "PAYABLE")
    .reduce((acc, d) => acc + d.remainingAmount, 0);
  const netWorth = totalCash + activeReceivables - activePayables;

  const totalIncome = report?.totalIncome ?? 0;
  const totalExpense = report?.totalExpense ?? 0;
  const savingsRate = report?.savingsRatePercent ?? 0;
  const categories = report?.categories ?? [];

  return (
    <div className="space-y-5 pt-2">
      <LaporanSubNav active="/laporan" />
      <header className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#1F1915]">
            Laporan Keuangan
          </h1>
          <p className="text-xs font-medium text-[#574C43]">
            Ringkasan rasio tabungan &amp; kategori
          </p>
        </div>
        <ArthaSelect
          ariaLabel="Pilih bulan laporan"
          testId="report-month-select"
          variant="gold"
          value={selectedYm}
          onChange={setSelectedYm}
          options={monthOptions}
        />
      </header>

      <section className="walnut-card rounded-2xl p-5 text-[#FFFDF9]">
        <p className="text-xs font-medium text-[#DECBB3]">
          Rasio Tabungan ({formatMonthYearLabel(selectedYm)})
        </p>
        <p
          data-testid="report-savings-rate"
          className="mt-1 text-[28px] font-bold text-[#E7C37A] tabular-nums"
        >
          {savingsRate}%
        </p>
        <div className="mt-4 grid grid-cols-2 gap-4 border-t border-[#DECBB3]/20 pt-3.5">
          <div>
            <p className="text-[11px] font-medium text-[#DECBB3]">Pemasukan</p>
            <p className="mt-0.5 text-sm font-bold text-[#FFFDF9] tabular-nums">
              {formatRupiah(totalIncome)}
            </p>
          </div>
          <div className="border-l border-[#DECBB3]/20 pl-4">
            <p className="text-[11px] font-medium text-[#DECBB3]">Pengeluaran</p>
            <p className="mt-0.5 text-sm font-bold text-[#FFFDF9] tabular-nums">
              {formatRupiah(totalExpense)}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[#C9A25D]/70 bg-[#FFFDF9] p-4 shadow-sm">
        <p className="text-[11px] font-semibold text-[#574C43]">
          Kekayaan Bersih (Net Worth)
        </p>
        <p
          data-testid="report-net-worth"
          className="mt-1 text-xl font-bold text-[#1F1915] tabular-nums"
        >
          {formatRupiah(netWorth)}
        </p>
        <p className="mt-1 text-[11px] font-medium text-[#75685C] tabular-nums">
          Total Uang {formatRupiah(totalCash)} + Piutang {formatRupiah(activeReceivables)} - Utang{" "}
          {formatRupiah(activePayables)}
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-sm font-bold text-[#1F1915]">Komposisi Pengeluaran</h2>
        {categories.length === 0 ? (
          <div className="rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-5 text-center text-xs font-medium text-[#574C43]">
            Belum ada pengeluaran tercatat di {formatMonthYearLabel(selectedYm)}.
          </div>
        ) : (
          <div className="space-y-3 rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-4">
            {categories.map((cat) => (
              <div key={cat.category} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#1F1915]">{cat.category}</span>
                  <span className="font-semibold text-[#574C43] tabular-nums">
                    {formatRupiah(cat.amount)} ({cat.percent}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFE8DC]">
                  <div
                    className="walnut-bar-fill h-full rounded-full"
                    style={{ width: `${cat.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-2.5">
        <button
          type="button"
          onClick={() => navigateArtha("/riwayat/")}
          className="flex min-h-14 items-center justify-between rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] px-4 text-left active:scale-[0.99]"
        >
          <span className="text-sm font-bold text-[#1F1915]">
            Buka Riwayat Transaksi Penuh
          </span>
          <ChevronRight className="size-4 text-[#8C6223]" strokeWidth={2} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => navigateArtha("/bulanan/")}
          className="flex min-h-14 items-center justify-between rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] px-4 text-left active:scale-[0.99]"
        >
          <span className="text-sm font-bold text-[#1F1915]">
            Buka Sisa Uang Tiap Bulan
          </span>
          <ChevronRight className="size-4 text-[#8C6223]" strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
