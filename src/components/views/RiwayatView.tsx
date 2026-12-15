"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Clock,
  Trash2,
} from "lucide-react";
import { db, type Debt, type Transaction } from "@/db/dexie";
import { deleteTransaction } from "@/services/finance.service";
import { settleDebt } from "@/services/debt.service";
import { arthaKeys, invalidateArthaQueries } from "@/lib/query";
import { formatRupiah, parseRupiahInput } from "@/utils/currency";
import { formatDateGroupLabel, formatMonthYearLabel, toDateKey } from "@/utils/date";
import { ArthaSelect } from "@/components/ui/ArthaSelect";
import { LaporanSubNav } from "@/components/navigation/LaporanSubNav";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { openArthaEditTx } from "@/components/navigation/AppShell";

type FilterType = "ALL" | "INCOME" | "EXPENSE" | "TRANSFER" | "DEBT";

const FILTERS: { id: FilterType; label: string }[] = [
  { id: "ALL", label: "Semua" },
  { id: "INCOME", label: "Pemasukan" },
  { id: "EXPENSE", label: "Pengeluaran" },
  { id: "TRANSFER", label: "Transfer" },
  { id: "DEBT", label: "Utang / Piutang" },
];

const PAGE_SIZE = 40;

export function RiwayatView({ initialFilter }: { initialFilter?: string }) {
  const [filter, setFilter] = useState<FilterType>(
    initialFilter === "DEBT" ? "DEBT" : "ALL"
  );
  const [monthFilter, setMonthFilter] = useState<string>("ALL");
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [settlingDebt, setSettlingDebt] = useState<Debt | null>(null);
  const [settleAmount, setSettleAmount] = useState(0);
  const [settlePocketId, setSettlePocketId] = useState("");
  const [settleError, setSettleError] = useState("");

  const { data: transactions = [] } = useQuery({
    queryKey: arthaKeys.transactions,
    queryFn: () => db.transactions.orderBy("occurredAt").reverse().toArray(),
  });

  const { data: pockets = [] } = useQuery({
    queryKey: arthaKeys.pockets,
    queryFn: () => db.pockets.orderBy("sortOrder").toArray(),
  });

  const { data: debts = [] } = useQuery({
    queryKey: arthaKeys.debts,
    queryFn: async () => {
      const all = await db.debts.toArray();
      return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
  });

  const pocketMap = new Map(pockets.map((p) => [p.id, p.name]));

  const availableMonths = Array.from(
    new Set(transactions.map((tx) => tx.yearMonth))
  ).sort((a, b) => b.localeCompare(a));

  const monthOptions = [
    { value: "ALL", label: "Semua Bulan" },
    ...availableMonths.map((ym) => ({
      value: ym,
      label: formatMonthYearLabel(ym),
    })),
  ];

  const filteredTransactions = transactions.filter((tx) => {
    if (monthFilter !== "ALL" && tx.yearMonth !== monthFilter) return false;
    if (filter === "ALL") return true;
    if (filter === "DEBT") return tx.type === "DEBT_PAYMENT";
    return tx.type === filter;
  });

  const totalIncome = filteredTransactions
    .filter((tx) => tx.type === "INCOME")
    .reduce((acc, tx) => acc + tx.amount, 0);
  const totalExpense = filteredTransactions
    .filter((tx) => tx.type === "EXPENSE")
    .reduce((acc, tx) => acc + tx.amount, 0);

  const visibleTransactions = filteredTransactions.slice(0, visibleCount);
  const hasMore = filteredTransactions.length > visibleCount;

  const grouped = new Map<string, Transaction[]>();
  for (const tx of visibleTransactions) {
    const dayKey = toDateKey(tx.occurredAt);
    const arr = grouped.get(dayKey) ?? [];
    arr.push(tx);
    grouped.set(dayKey, arr);
  }

  function openSettle(debt: Debt) {
    setSettlingDebt(debt);
    setSettleAmount(debt.remainingAmount);
    setSettlePocketId(pockets[0]?.id ?? "");
    setSettleError("");
  }

  async function handleSettleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!settlingDebt) return;
    setSettleError("");

    if (settleAmount <= 0) {
      setSettleError("Masukkan nominal lebih dari Rp 0.");
      return;
    }

    try {
      await settleDebt({
        debtId: settlingDebt.id,
        amount: settleAmount,
        pocketId: settlePocketId,
        occurredAt: `${toDateKey(new Date())}T12:00:00.000Z`,
      });
      await invalidateArthaQueries();
      setSettlingDebt(null);
    } catch (err) {
      setSettleError(
        err instanceof Error ? err.message : "Gagal mencatat pembayaran."
      );
    }
  }

  return (
    <div className="space-y-4 pt-2">
      <LaporanSubNav active="/riwayat" />
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#1F1915]">
          Riwayat Transaksi
        </h1>
        {filter !== "DEBT" ? (
          <ArthaSelect
            ariaLabel="Filter bulan riwayat"
            testId="month-filter-select"
            variant="ivory"
            value={monthFilter}
            onChange={(val) => {
              setMonthFilter(val);
              setVisibleCount(PAGE_SIZE);
            }}
            options={monthOptions}
          />
        ) : null}
      </header>

      <div
        className="-mx-4 flex gap-2.5 overflow-x-auto px-4 py-2"
        role="tablist"
        aria-label="Filter riwayat"
      >
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={`filter-chip-${f.id.toLowerCase()}`}
              onClick={() => {
                setFilter(f.id);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`min-h-11 shrink-0 rounded-full border px-4 text-xs font-semibold transition-colors ${
                active
                  ? "border-[#8C6223] bg-[#8C6223] text-[#FFFDF9]"
                  : "border-[#E2D7C5] bg-[#FFFDF9] text-[#574C43]"
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {filter !== "DEBT" ? (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-3.5">
            <p className="text-[11px] font-semibold text-[#574C43]">Total Pemasukan</p>
            <p className="mt-1 text-base font-bold text-[#1E6B43] tabular-nums">
              {formatRupiah(totalIncome)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-3.5">
            <p className="text-[11px] font-semibold text-[#574C43]">Total Pengeluaran</p>
            <p className="mt-1 text-base font-bold text-[#9E3329] tabular-nums">
              {formatRupiah(totalExpense)}
            </p>
          </div>
        </div>
      ) : null}

      {filter === "DEBT" ? (
        <section data-testid="debt-list" className="space-y-3">
          {debts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#C9A25D] bg-[#FFFDF9] p-5 text-center">
              <p className="text-sm font-semibold text-[#1F1915]">
                Belum ada catatan utang atau piutang
              </p>
              <p className="mt-1 text-xs font-medium text-[#574C43]">
                Tekan tombol + di tengah bawah lalu pilih tab Utang.
              </p>
            </div>
          ) : (
            debts.map((debt) => {
              const isPayable = debt.kind === "PAYABLE";
              const isPaid = debt.status === "PAID";
              return (
                <article
                  key={debt.id}
                  data-testid="debt-card"
                  className="rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          isPayable
                            ? "bg-[#F8EAE8] text-[#9E3329]"
                            : "bg-[#E6F2EB] text-[#1E6B43]"
                        }`}
                      >
                        {isPayable ? "Utang Saya" : "Piutang"}
                      </span>
                      <h2 className="mt-1.5 text-sm font-bold text-[#1F1915]">
                        {debt.personName}
                      </h2>
                      {debt.note ? (
                        <p className="text-xs font-medium text-[#574C43]">{debt.note}</p>
                      ) : null}
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        isPaid
                          ? "bg-[#E6F2EB] text-[#1E6B43]"
                          : "bg-[#F3EAD8] text-[#8C6223]"
                      }`}
                    >
                      {isPaid ? "Lunas" : debt.status === "PARTIAL" ? "Dicicil" : "Aktif"}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#E2D7C5] pt-3">
                    <div>
                      <p className="text-[11px] font-medium text-[#75685C]">
                        Sisa dari {formatRupiah(debt.totalAmount)}
                      </p>
                      <p className="text-sm font-bold text-[#1F1915] tabular-nums">
                        {formatRupiah(debt.remainingAmount)}
                      </p>
                    </div>
                    {!isPaid ? (
                      <button
                        type="button"
                        data-testid="settle-debt-btn"
                        onClick={() => openSettle(debt)}
                        className="min-h-11 rounded-xl bg-[#2B1A0E] px-4 text-xs font-bold text-[#FFFDF9]"
                      >
                        Cicil / Lunasi
                      </button>
                    ) : null}
                  </div>
                </article>
              );
            })
          )}
        </section>
      ) : grouped.size === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#C9A25D] bg-[#FFFDF9] p-5 text-center">
          <p className="text-sm font-semibold text-[#1F1915]">
            Belum ada riwayat transaksi
          </p>
          <p className="mt-1 text-xs font-medium text-[#574C43]">
            Catat pemasukan atau pengeluaran lewat tombol + di tengah bawah.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {Array.from(grouped.entries()).map(([dayKey, items]) => (
            <section key={dayKey} className="space-y-2">
              <h2 className="text-xs font-bold text-[#574C43]">
                <time dateTime={dayKey}>{formatDateGroupLabel(dayKey)}</time>
              </h2>
              <div className="divide-y divide-[#E2D7C5] rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9]">
                {items.map((tx) => {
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
                      data-testid="transaction-item"
                      className="flex items-center justify-between gap-2.5 px-3.5 py-3"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (tx.type === "INCOME" || tx.type === "EXPENSE") {
                            openArthaEditTx(tx);
                          }
                        }}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#EFE8DC] text-[#574C43]">
                          {isIncome ? (
                            <ArrowDownLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />
                          ) : isTransfer ? (
                            <ArrowLeftRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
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
                          <p className="truncate text-[11px] font-medium text-[#75685C]">
                            {pocketMap.get(tx.pocketId) ?? "Kantong"}
                            {tx.targetPocketId
                              ? ` -> ${pocketMap.get(tx.targetPocketId) ?? "Tujuan"}`
                              : ""}
                            {tx.note ? ` · ${tx.note}` : ""}
                          </p>
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-1">
                        <p className={`text-sm font-bold tabular-nums ${amountColor}`}>
                          {formatRupiah(tx.amount, { sign })}
                        </p>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteTransaction(tx.id);
                            await invalidateArthaQueries();
                          }}
                          aria-label={`Hapus transaksi ${tx.category}`}
                          className="flex min-h-11 min-w-11 -mr-2 items-center justify-center rounded-full text-[#75685C] active:text-[#9E3329]"
                        >
                          <Trash2 className="size-4" strokeWidth={1.65} aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}

          {hasMore ? (
            <button
              type="button"
              data-testid="load-more-tx-btn"
              onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
              className="min-h-12 w-full rounded-2xl border border-[#C9A25D] bg-[#FFFDF9] text-xs font-bold text-[#574C43] active:scale-[0.98]"
            >
              Muat Lebih Banyak ({filteredTransactions.length - visibleCount} lagi)
            </button>
          ) : null}
        </div>
      )}

      <BottomSheet
        open={settlingDebt !== null}
        onClose={() => setSettlingDebt(null)}
        title={settlingDebt ? `Bayar ${settlingDebt.personName}` : "Pelunasan"}
        subtitle="Catat cicilan atau pelunasan penuh"
        testId="settle-debt-sheet"
      >
        <form onSubmit={handleSettleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="settle-amount-input"
              className="mb-1 block text-xs font-semibold text-[#574C43]"
            >
              Nominal Pembayaran (Maks {formatRupiah(settlingDebt?.remainingAmount ?? 0)})
            </label>
            <input
              id="settle-amount-input"
              type="text"
              inputMode="numeric"
              value={settleAmount > 0 ? settleAmount.toLocaleString("id-ID") : ""}
              onChange={(e) => setSettleAmount(parseRupiahInput(e.target.value))}
              className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3 text-base font-semibold text-[#1F1915]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#574C43]">
              {settlingDebt?.kind === "PAYABLE"
                ? "Bayar dari Dompet / Kantong"
                : "Simpan Dana ke Dompet / Kantong"}
            </label>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {pockets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSettlePocketId(p.id)}
                  className={`min-h-11 shrink-0 rounded-xl border px-3.5 text-xs font-semibold ${
                    settlePocketId === p.id
                      ? "border-[#8C6223] bg-[#8C6223] text-[#FFFDF9]"
                      : "border-[#E2D7C5] bg-[#FFFDF9] text-[#574C43]"
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          {settleError ? (
            <p role="alert" className="rounded-xl bg-[#F8EAE8] px-3 py-2 text-xs font-semibold text-[#9E3329]">
              {settleError}
            </p>
          ) : null}

          <button
            type="submit"
            data-testid="confirm-settle-btn"
            className="walnut-card min-h-12 w-full rounded-2xl text-sm font-bold text-[#FFFDF9]"
          >
            Simpan Pembayaran
          </button>
        </form>
      </BottomSheet>
    </div>
  );
}
