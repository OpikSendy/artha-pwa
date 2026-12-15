"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { db, type Debt } from "@/db/dexie";
import { settleDebt } from "@/services/debt.service";
import { arthaKeys, invalidateArthaQueries } from "@/lib/query";
import { formatRupiah, parseRupiahInput } from "@/utils/currency";
import { toDateKey } from "@/utils/date";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { openArthaContextSheet } from "@/components/navigation/AppShell";
import { LaporanSubNav } from "@/components/navigation/LaporanSubNav";

export function TagihanView() {
  const { data: debts = [] } = useQuery({
    queryKey: arthaKeys.debts,
    queryFn: async () => {
      const all = await db.debts.toArray();
      return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
  });

  const { data: pockets = [] } = useQuery({
    queryKey: arthaKeys.pockets,
    queryFn: () => db.pockets.orderBy("sortOrder").toArray(),
  });

  const [settlingDebt, setSettlingDebt] = useState<Debt | null>(null);
  const [settleAmount, setSettleAmount] = useState(0);
  const [settlePocketId, setSettlePocketId] = useState("");
  const [settleError, setSettleError] = useState("");

  const totalPayable = debts
    .filter((d) => d.kind === "PAYABLE" && d.status !== "PAID")
    .reduce((acc, d) => acc + d.remainingAmount, 0);
  const totalReceivable = debts
    .filter((d) => d.kind === "RECEIVABLE" && d.status !== "PAID")
    .reduce((acc, d) => acc + d.remainingAmount, 0);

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
    <div className="space-y-5 pt-2">
      <LaporanSubNav active="/tagihan" />
      <header>
        <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#1F1915]">
          Tagihan &amp; Utang
        </h1>
        <p className="text-xs font-medium text-[#574C43]">
          Pantau kewajiban bayar dan piutang aktif
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-3.5">
          <p className="text-[11px] font-semibold text-[#574C43]">Total Utang Saya</p>
          <p className="mt-1 text-base font-bold text-[#9E3329] tabular-nums">
            {formatRupiah(totalPayable)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-3.5">
          <p className="text-[11px] font-semibold text-[#574C43]">Total Piutang</p>
          <p className="mt-1 text-base font-bold text-[#1E6B43] tabular-nums">
            {formatRupiah(totalReceivable)}
          </p>
        </div>
      </div>

      <section data-testid="debt-list" className="space-y-3">
        {debts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#C9A25D] bg-[#FFFDF9] p-6 text-center">
            <p className="text-sm font-semibold text-[#1F1915]">
              Belum ada catatan utang atau piutang
            </p>
            <p className="mt-1 text-xs font-medium text-[#574C43]">
              Catat kewajiban atau pinjaman di bawah agar jatuh tempo selalu terpantau.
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
                className="rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-4 shadow-[0_2px_8px_rgba(31,25,21,0.03)]"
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
                    {debt.dueDate ? (
                      <p className="text-[11px] font-medium text-[#75685C] tabular-nums">
                        Jatuh tempo: {debt.dueDate}
                      </p>
                    ) : null}
                    {debt.note ? (
                      <p className="mt-0.5 text-xs font-medium text-[#574C43]">
                        {debt.note}
                      </p>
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
                      Cicil / Bayar
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })
        )}
      </section>

      <button
        type="button"
        data-testid="add-debt-btn"
        onClick={() =>
          openArthaContextSheet({
            mode: "DEBT",
            showModeSwitcher: false,
            sheetTitle: "Catat Utang / Piutang",
          })
        }
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-[#C9A25D] bg-[#F3EAD8]/60 text-sm font-bold text-[#574C43] active:scale-[0.98]"
      >
        <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
        Catat Utang / Piutang Baru
      </button>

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
              htmlFor="tagihan-settle-amount"
              className="mb-1 block text-xs font-semibold text-[#574C43]"
            >
              Nominal Pembayaran (Maks {formatRupiah(settlingDebt?.remainingAmount ?? 0)})
            </label>
            <input
              id="tagihan-settle-amount"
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
            <div className="-mx-4 flex gap-2.5 overflow-x-auto px-4 py-2">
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
