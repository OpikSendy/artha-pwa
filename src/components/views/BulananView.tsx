"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { getMonthlySummaries } from "@/services/finance.service";
import { arthaKeys } from "@/lib/query";
import { navigateArtha } from "@/lib/navigation";
import { formatRupiah } from "@/utils/currency";
import { formatMonthYearLabel, toYearMonth } from "@/utils/date";
import { MonthlyDetailSheet } from "@/components/dashboard/MonthlyDetailSheet";
import { ArthaSelect } from "@/components/ui/ArthaSelect";
import { LaporanSubNav } from "@/components/navigation/LaporanSubNav";

export function BulananView() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);

  const { data: monthlyCards = [] } = useQuery({
    queryKey: arthaKeys.monthly(year),
    queryFn: () => getMonthlySummaries(year),
  });

  const activeYm = toYearMonth(new Date());
  const yearOptions = [currentYear + 1, currentYear, currentYear - 1, currentYear - 2];

  return (
    <div className="space-y-4 pt-2">
      <LaporanSubNav active="/bulanan" />
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigateArtha("/")}
            aria-label="Kembali ke Beranda"
            className="flex min-h-11 min-w-11 -ml-2 items-center justify-center rounded-full text-[#1F1915]"
          >
            <ArrowLeft className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <h1 className="text-[20px] font-bold tracking-[-0.02em] text-[#1F1915]">
            Sisa Uang Tiap Bulan
          </h1>
        </div>

        <ArthaSelect
          ariaLabel="Pilih tahun"
          testId="year-pill-select"
          variant="gold"
          value={String(year)}
          onChange={(val) => setYear(Number(val))}
          options={yearOptions.map((y) => ({ value: String(y), label: String(y) }))}
        />
      </header>

      <section data-testid="monthly-page-list" className="space-y-3">
        {monthlyCards.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#C9A25D] bg-[#FFFDF9] p-6 text-center">
            <p className="text-sm font-semibold text-[#1F1915]">
              Belum ada catatan di tahun {year}
            </p>
            <p className="mt-1 text-xs font-medium text-[#574C43]">
              Catat pemasukan atau pengeluaran lewat tombol + di tengah bawah.
            </p>
          </div>
        ) : (
          monthlyCards.map((item, idx) => {
            const isFeatured = item.yearMonth === activeYm || idx === 0;
            return (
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
                className={
                  isFeatured
                    ? "walnut-card cursor-pointer rounded-2xl p-[18px] text-[#FFFDF9] transition-transform active:scale-[0.99]"
                    : "cursor-pointer rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-[18px] text-[#1F1915] shadow-[0_2px_10px_rgba(31,25,21,0.04)] transition-transform active:scale-[0.99]"
                }
              >
                <div className="flex items-center justify-between">
                  <h2
                    className={`text-sm font-bold ${
                      isFeatured ? "text-[#FFFDF9]" : "text-[#1F1915]"
                    }`}
                  >
                    {formatMonthYearLabel(item.yearMonth)}
                  </h2>
                  {item.badge === "Defisit" ? (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        isFeatured
                          ? "bg-[#9E3329]/45 text-[#FFDAD6]"
                          : "bg-[#F8EAE8] text-[#9E3329]"
                      }`}
                    >
                      Defisit
                    </span>
                  ) : null}
                </div>

                <div className="mt-1 flex items-center justify-between">
                  <p
                    className={`text-2xl font-bold tracking-[-0.02em] tabular-nums ${
                      isFeatured ? "text-[#E7C37A]" : "text-[#1F1915]"
                    }`}
                  >
                    {formatRupiah(item.remaining)}
                  </p>
                  <ChevronRight
                    className={`size-5 ${
                      isFeatured ? "text-[#DECBB3]" : "text-[#75685C]"
                    }`}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </div>

                {isFeatured ? (
                  <p className="mt-0.5 text-[11px] font-medium text-[#DECBB3]">
                    Sisa Uang Bulan Ini
                  </p>
                ) : null}

                <p
                  className={`mt-2 text-[11px] font-medium tabular-nums ${
                    isFeatured ? "text-[#DECBB3]" : "text-[#75685C]"
                  }`}
                >
                  {item.openingBalance > 0
                    ? `Saldo Awal ${formatRupiah(item.openingBalance)} · Masuk ${formatRupiah(item.totalIncome)} · Keluar ${formatRupiah(item.totalExpense)}`
                    : `Pemasukan ${formatRupiah(item.totalIncome)} · Pengeluaran ${formatRupiah(item.totalExpense)}`}
                </p>

                <div
                  className={`mt-2.5 h-2 w-full overflow-hidden rounded-full ${
                    isFeatured ? "bg-[#FFFDF9]/15" : "bg-[#EFE8DC]"
                  }`}
                >
                  <div
                    className="walnut-bar-fill h-full rounded-full transition-all"
                    style={{ width: `${item.ratio}%` }}
                  />
                </div>
              </article>
            );
          })
        )}
      </section>

      <MonthlyDetailSheet
        yearMonth={selectedMonth}
        hidden={false}
        onClose={() => setSelectedMonth(null)}
      />
    </div>
  );
}
