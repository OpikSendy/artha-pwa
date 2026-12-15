"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, AlertTriangle } from "lucide-react";
import { getBudgetStatuses, upsertBudget } from "@/services/budget.service";
import { arthaKeys, invalidateArthaQueries } from "@/lib/query";
import { formatRupiah, parseRupiahInput } from "@/utils/currency";
import { formatMonthYearLabel, toYearMonth } from "@/utils/date";
import { ArthaSelect } from "@/components/ui/ArthaSelect";
import { LaporanSubNav } from "@/components/navigation/LaporanSubNav";
import { BottomSheet } from "@/components/ui/BottomSheet";

const BUDGET_CATEGORIES = [
  "Makan",
  "Belanja",
  "Transport",
  "Tagihan",
  "Hiburan",
  "Kesehatan",
];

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

export function AnggaranView() {
  const monthOptions = buildRecentMonthOptions(6);
  const [selectedYm, setSelectedYm] = useState(monthOptions[0].value);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [category, setCategory] = useState(BUDGET_CATEGORIES[0]);
  const [limitAmount, setLimitAmount] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");

  const { data: budgets = [] } = useQuery({
    queryKey: arthaKeys.budgets(selectedYm),
    queryFn: () => getBudgetStatuses(selectedYm),
  });

  async function handleSaveBudget(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    if (limitAmount <= 0) {
      setErrorMsg("Masukkan batas anggaran lebih dari Rp 0.");
      return;
    }
    try {
      await upsertBudget({
        category,
        yearMonth: selectedYm,
        limitAmount,
      });
      await invalidateArthaQueries();
      setSheetOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal menyimpan anggaran.");
    }
  }

  return (
    <div className="space-y-5 pt-2">
      <LaporanSubNav active="/anggaran" />
      <header className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#1F1915]">
            Anggaran Bulanan
          </h1>
          <p className="text-xs font-medium text-[#574C43]">
            Batasi pengeluaran per kategori
          </p>
        </div>
        <ArthaSelect
          ariaLabel="Pilih bulan anggaran"
          testId="budget-month-select"
          variant="gold"
          value={selectedYm}
          onChange={setSelectedYm}
          options={monthOptions}
        />
      </header>

      <section data-testid="budget-list" className="space-y-3">
        {budgets.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#C9A25D] bg-[#FFFDF9] p-6 text-center">
            <p className="text-sm font-semibold text-[#1F1915]">
              Belum ada anggaran di {formatMonthYearLabel(selectedYm)}
            </p>
            <p className="mt-1 text-xs font-medium text-[#574C43]">
              Tetapkan batas maksimal untuk Makan, Belanja, atau Transport agar lebih terkontrol.
            </p>
          </div>
        ) : (
          budgets.map((item) => {
            const pctClamped = Math.min(100, item.usagePercent);
            const barClass = item.isExceeded
              ? "bg-[#9E3329]"
              : item.isWarning
                ? "bg-[#B88E46]"
                : "walnut-bar-fill";

            return (
              <article
                key={item.budget.id}
                data-testid="budget-card"
                onClick={() => {
                  setCategory(item.budget.category);
                  setLimitAmount(item.budget.limitAmount);
                  setErrorMsg("");
                  setSheetOpen(true);
                }}
                className="cursor-pointer rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-4 shadow-[0_2px_8px_rgba(31,25,21,0.03)] active:scale-[0.99]"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[#1F1915]">
                    {item.budget.category}
                  </h2>
                  {item.isExceeded ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F8EAE8] px-2.5 py-0.5 text-[11px] font-bold text-[#9E3329]">
                      <AlertTriangle className="size-3" strokeWidth={2} aria-hidden="true" />
                      Melebihi Batas
                    </span>
                  ) : item.isWarning ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F3EAD8] px-2.5 py-0.5 text-[11px] font-bold text-[#8C6223]">
                      Hampir Penuh ({item.usagePercent}%)
                    </span>
                  ) : (
                    <span className="text-xs font-bold text-[#574C43] tabular-nums">
                      {item.usagePercent}%
                    </span>
                  )}
                </div>

                <p className="mt-1.5 text-sm font-bold text-[#1F1915] tabular-nums">
                  {formatRupiah(item.spent)}{" "}
                  <span className="text-xs font-medium text-[#75685C]">
                    / {formatRupiah(item.budget.limitAmount)}
                  </span>
                </p>

                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#EFE8DC]">
                  <div
                    className={`h-full rounded-full transition-all ${barClass}`}
                    style={{ width: `${pctClamped}%` }}
                  />
                </div>

                <p className="mt-2 text-[11px] font-medium text-[#574C43] tabular-nums">
                  {item.remaining >= 0
                    ? `Sisa anggaran: ${formatRupiah(item.remaining)}`
                    : `Terlampaui: ${formatRupiah(Math.abs(item.remaining))}`}
                </p>
              </article>
            );
          })
        )}
      </section>

      <button
        type="button"
        data-testid="create-budget-btn"
        onClick={() => {
          setCategory(BUDGET_CATEGORIES[0]);
          setLimitAmount(0);
          setErrorMsg("");
          setSheetOpen(true);
        }}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-[#C9A25D] bg-[#F3EAD8]/60 text-sm font-bold text-[#574C43] active:scale-[0.98]"
      >
        <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
        Atur Anggaran Kategori
      </button>

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Atur Anggaran Bulanan"
        subtitle={formatMonthYearLabel(selectedYm)}
        testId="budget-form-sheet"
      >
        <form onSubmit={handleSaveBudget} className="space-y-4">
          <div>
            <p className="mb-1.5 text-xs font-semibold text-[#574C43]">Kategori</p>
            <div className="-mx-4 flex gap-2.5 overflow-x-auto px-4 py-2">
              {BUDGET_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-11 shrink-0 rounded-xl border px-3.5 text-xs font-semibold ${
                    category === cat
                      ? "border-[#8C6223] bg-[#8C6223] text-[#FFFDF9]"
                      : "border-[#E2D7C5] bg-[#FFFDF9] text-[#574C43]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="budget-limit-input"
              className="mb-1 block text-xs font-semibold text-[#574C43]"
            >
              Batas Maksimal Bulanan
            </label>
            <input
              id="budget-limit-input"
              data-testid="budget-limit-input"
              type="text"
              inputMode="numeric"
              placeholder="Contoh: 1500000"
              value={limitAmount > 0 ? limitAmount.toLocaleString("id-ID") : ""}
              onChange={(e) => setLimitAmount(parseRupiahInput(e.target.value))}
              className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3 text-base font-semibold text-[#1F1915]"
            />
          </div>

          {errorMsg ? (
            <p role="alert" className="rounded-xl bg-[#F8EAE8] px-3 py-2 text-xs font-semibold text-[#9E3329]">
              {errorMsg}
            </p>
          ) : null}

          <button
            type="submit"
            data-testid="save-budget-btn"
            className="walnut-card min-h-12 w-full rounded-2xl text-sm font-bold text-[#FFFDF9]"
          >
            Simpan Anggaran
          </button>
        </form>
      </BottomSheet>
    </div>
  );
}
