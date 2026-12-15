"use client";

import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft } from "lucide-react";
import { db } from "@/db/dexie";
import { recordTransaction } from "@/services/finance.service";
import { formatRupiah, parseRupiahInput } from "@/utils/currency";
import { toDateKey } from "@/utils/date";
import { BottomSheet } from "@/components/ui/BottomSheet";

export type TransactionFormMode = "EXPENSE" | "INCOME" | "TRANSFER" | null;

const QUICK_CHIPS = [
  { label: "+20rb", value: 20_000 },
  { label: "+50rb", value: 50_000 },
  { label: "+100rb", value: 100_000 },
  { label: "+500rb", value: 500_000 },
];

const EXPENSE_CATEGORIES = ["Makan & Minum", "Transport", "Belanja", "Tagihan", "Lainnya"];
const INCOME_CATEGORIES = ["Gaji", "Bonus", "Usaha", "Lainnya"];

interface TransactionFormSheetProps {
  mode: TransactionFormMode;
  onClose: () => void;
  onBack: () => void;
}

export function TransactionFormSheet({
  mode,
  onClose,
  onBack,
}: TransactionFormSheetProps) {
  const pockets = useLiveQuery(() => db.pockets.orderBy("sortOrder").toArray(), []) ?? [];

  const [amount, setAmount] = useState(0);
  const [pocketId, setPocketId] = useState("");
  const [targetPocketId, setTargetPocketId] = useState("");
  const [category, setCategory] = useState("Makan & Minum");
  const [dateStr, setDateStr] = useState(() => toDateKey(new Date()));
  const [note, setNote] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!mode) return;
    setAmount(0);
    setNote("");
    setErrorMsg("");
    setDateStr(toDateKey(new Date()));
    if (mode === "EXPENSE") setCategory(EXPENSE_CATEGORIES[0]);
    if (mode === "INCOME") setCategory(INCOME_CATEGORIES[0]);
    if (mode === "TRANSFER") setCategory("Pindah Kantong");
  }, [mode]);

  useEffect(() => {
    if (!pockets.length) return;
    if (!pocketId || !pockets.some((p) => p.id === pocketId)) {
      setPocketId(pockets[0].id);
    }
    if (pockets.length > 1 && (!targetPocketId || targetPocketId === pocketId)) {
      const other = pockets.find((p) => p.id !== (pocketId || pockets[0].id));
      if (other) setTargetPocketId(other.id);
    }
  }, [pockets, pocketId, targetPocketId]);

  const title =
    mode === "EXPENSE"
      ? "Catat Pengeluaran"
      : mode === "INCOME"
        ? "Catat Pemasukan"
        : "Pindah Kantong";

  const categories = mode === "INCOME" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!mode) return;
    setErrorMsg("");

    if (amount <= 0) {
      setErrorMsg("Masukkan nominal lebih dari Rp 0.");
      return;
    }

    setSaving(true);
    try {
      await recordTransaction({
        type: mode,
        amount,
        category,
        note,
        pocketId,
        targetPocketId: mode === "TRANSFER" ? targetPocketId : null,
        occurredAt: `${dateStr}T12:00:00.000Z`,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal menyimpan transaksi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <BottomSheet
      open={mode !== null}
      onClose={onClose}
      title={title}
      subtitle="Data tersimpan langsung di HP secara offline"
      testId="transaction-sheet"
    >
      <form data-testid="transaction-form" onSubmit={handleSubmit} className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-[#8C6223]"
        >
          <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />
          Ganti jenis catatan
        </button>

        <div className="rounded-2xl border border-[#E2D7C5] bg-[#F7F3EC] p-4">
          <label
            htmlFor="tx-amount-input"
            className="block text-xs font-semibold text-[#574C43]"
          >
            Nominal
          </label>
          <p className="mt-1 text-[28px] font-bold tracking-[-0.02em] text-[#1F1915] tabular-nums">
            {formatRupiah(amount)}
          </p>
          <input
            id="tx-amount-input"
            data-testid="amount-input"
            type="text"
            inputMode="numeric"
            placeholder="Ketik nominal (mis. 50000)"
            value={amount > 0 ? amount.toLocaleString("id-ID") : ""}
            onChange={(e) => setAmount(parseRupiahInput(e.target.value))}
            className="mt-2 min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3 text-base font-semibold text-[#1F1915] outline-none focus:border-[#8C6223]"
          />

          <div className="mt-3 grid grid-cols-4 gap-2">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                data-testid={`quick-chip-${chip.value}`}
                onClick={() => setAmount((prev) => prev + chip.value)}
                className="min-h-11 rounded-xl border border-[#C9A25D]/70 bg-[#FFFDF9] text-xs font-bold text-[#574C43] tabular-nums active:scale-95"
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#574C43]">
            {mode === "TRANSFER" ? "Dari Kantong" : mode === "INCOME" ? "Masuk ke Kantong" : "Ambil dari Kantong"}
          </label>
          <div data-testid="pocket-select" className="flex gap-2 overflow-x-auto pb-1">
            {pockets.map((p) => {
              const selected = p.id === pocketId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPocketId(p.id)}
                  className={`min-h-11 shrink-0 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                    selected
                      ? "border-[#8C6223] bg-[#8C6223] text-[#FFFDF9]"
                      : "border-[#E2D7C5] bg-[#FFFDF9] text-[#574C43]"
                  }`}
                >
                  {p.name}
                </button>
              );
            })}
          </div>
        </div>

        {mode === "TRANSFER" ? (
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#574C43]">
              Ke Kantong Tujuan
            </label>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {pockets
                .filter((p) => p.id !== pocketId)
                .map((p) => {
                  const selected = p.id === targetPocketId;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setTargetPocketId(p.id)}
                      className={`min-h-11 shrink-0 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                        selected
                          ? "border-[#8C6223] bg-[#8C6223] text-[#FFFDF9]"
                          : "border-[#E2D7C5] bg-[#FFFDF9] text-[#574C43]"
                      }`}
                    >
                      {p.name}
                    </button>
                  );
                })}
            </div>
          </div>
        ) : (
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#574C43]">
              Kategori
            </label>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const selected = cat === category;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`min-h-11 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                      selected
                        ? "border-[#8C6223] bg-[#F3EAD8] text-[#8C6223]"
                        : "border-[#E2D7C5] bg-[#FFFDF9] text-[#574C43]"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="tx-date-input"
              className="mb-1 block text-xs font-semibold text-[#574C43]"
            >
              Tanggal
            </label>
            <input
              id="tx-date-input"
              type="date"
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3 text-base font-medium text-[#1F1915]"
            />
          </div>
          <div>
            <label
              htmlFor="tx-note-input"
              className="mb-1 block text-xs font-semibold text-[#574C43]"
            >
              Catatan
            </label>
            <input
              id="tx-note-input"
              type="text"
              placeholder="Opsional"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3 text-base font-medium text-[#1F1915]"
            />
          </div>
        </div>

        {errorMsg ? (
          <p role="alert" className="rounded-xl bg-[#F8EAE8] px-3 py-2 text-xs font-semibold text-[#9E3329]">
            {errorMsg}
          </p>
        ) : null}

        <button
          type="submit"
          data-testid="submit-tx-btn"
          disabled={saving}
          className="min-h-12 w-full rounded-2xl bg-[#2B1A0E] text-sm font-bold text-[#FFFDF9] transition-transform active:scale-[0.98] disabled:opacity-60"
        >
          {saving ? "Menyimpan..." : "Simpan Catatan"}
        </button>
      </form>
    </BottomSheet>
  );
}
