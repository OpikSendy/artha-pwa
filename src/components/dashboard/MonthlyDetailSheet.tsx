"use client";

import { useQuery } from "@tanstack/react-query";
import { db, type Transaction } from "@/db/dexie";
import { arthaKeys } from "@/lib/query";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { formatRupiah } from "@/utils/currency";
import { formatMonthYearLabel } from "@/utils/date";
import { openArthaEditTx } from "@/components/navigation/AppShell";

interface MonthlyDetailSheetProps {
  yearMonth: string | null;
  hidden: boolean;
  onClose: () => void;
}

export function MonthlyDetailSheet({
  yearMonth,
  hidden,
  onClose,
}: MonthlyDetailSheetProps) {
  const { data: transactions = [] } = useQuery({
    queryKey: [...arthaKeys.transactions, "month", yearMonth],
    enabled: Boolean(yearMonth),
    queryFn: () =>
      yearMonth
        ? db.transactions
            .where("yearMonth")
            .equals(yearMonth)
            .reverse()
            .sortBy("occurredAt")
        : Promise.resolve([] as Transaction[]),
  });

  const { data: pockets = [] } = useQuery({
    queryKey: arthaKeys.pockets,
    queryFn: () => db.pockets.toArray(),
  });

  const pocketMap = new Map(pockets.map((p) => [p.id, p.name]));

  const expenseByCategory = new Map<string, number>();
  let totalIncome = 0;
  let totalExpense = 0;

  for (const tx of transactions) {
    if (tx.type === "INCOME") totalIncome += tx.amount;
    if (tx.type === "EXPENSE") {
      totalExpense += tx.amount;
      expenseByCategory.set(
        tx.category,
        (expenseByCategory.get(tx.category) ?? 0) + tx.amount
      );
    }
  }

  const categories = Array.from(expenseByCategory.entries()).sort(
    ([, a], [, b]) => b - a
  );

  return (
    <BottomSheet
      open={yearMonth !== null}
      onClose={onClose}
      title={yearMonth ? formatMonthYearLabel(yearMonth) : "Detail Bulan"}
      subtitle="Rincian pemasukan, pengeluaran & kategori"
      testId="monthly-detail-sheet"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-[#E2D7C5] bg-[#F7F3EC] p-3.5">
            <p className="text-[11px] font-semibold text-[#574C43]">Pemasukan</p>
            <p className="mt-1 text-base font-bold text-[#1E6B43] tabular-nums">
              {hidden ? "Rp ••••••" : formatRupiah(totalIncome)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E2D7C5] bg-[#F7F3EC] p-3.5">
            <p className="text-[11px] font-semibold text-[#574C43]">Pengeluaran</p>
            <p className="mt-1 text-base font-bold text-[#9E3329] tabular-nums">
              {hidden ? "Rp ••••••" : formatRupiah(totalExpense)}
            </p>
          </div>
        </div>

        {categories.length > 0 ? (
          <section className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#574C43]">
              Pengeluaran per Kategori
            </h3>
            <div className="space-y-2 rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-3.5">
              {categories.map(([cat, amt]) => {
                const pct =
                  totalExpense > 0 ? Math.round((amt / totalExpense) * 100) : 0;
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1F1915]">{cat}</span>
                      <span className="font-bold text-[#574C43] tabular-nums">
                        {hidden ? "Rp ••••" : formatRupiah(amt)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFE8DC]">
                      <div
                        className="h-full rounded-full bg-[#8C6223]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}

        <section className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#574C43]">
            Daftar Transaksi ({transactions.length})
          </h3>
          {transactions.length === 0 ? (
            <p className="rounded-2xl border border-[#E2D7C5] bg-[#F7F3EC] p-4 text-center text-xs font-medium text-[#574C43]">
              Belum ada transaksi di bulan ini.
            </p>
          ) : (
            <div className="divide-y divide-[#E2D7C5] rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9]">
              {transactions.map((tx) => {
                const isIncome = tx.type === "INCOME" || tx.type === "OPENING_BALANCE";
                const isTransfer = tx.type === "TRANSFER";
                const sign = isIncome ? "+" : isTransfer ? undefined : "-";
                const amountColor =
                  tx.type === "OPENING_BALANCE"
                    ? "text-[#8C6223]"
                    : isIncome
                      ? "text-[#1E6B43]"
                      : isTransfer
                        ? "text-[#8C6223]"
                        : "text-[#9E3329]";
                return (
                  <div
                    key={tx.id}
                    onClick={() => {
                      if (tx.type === "INCOME" || tx.type === "EXPENSE") {
                        onClose();
                        openArthaEditTx(tx);
                      }
                    }}
                    className="flex cursor-pointer items-center justify-between gap-3 px-3.5 py-3 active:bg-[#F7F3EC]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#1F1915]">
                        {tx.category}
                      </p>
                      <p className="truncate text-[11px] font-medium text-[#574C43]">
                        {pocketMap.get(tx.pocketId) ?? "Kantong"}
                        {tx.note ? ` · ${tx.note}` : ""}
                      </p>
                    </div>
                    <p
                      className={`shrink-0 text-sm font-bold tabular-nums ${amountColor}`}
                    >
                      {hidden ? "Rp ••••" : formatRupiah(tx.amount, { sign })}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </BottomSheet>
  );
}
