"use client";

import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import type { DebtKind } from "@/db/dexie";
import { createDebt } from "@/services/debt.service";
import { invalidateArthaQueries } from "@/lib/query";
import { formatRupiah, parseRupiahInput } from "@/utils/currency";
import type { SheetMode } from "@/components/transactions/TransactionFormSheet";

const QUICK_CHIPS = [
  { label: "+50rb", value: 50_000 },
  { label: "+100rb", value: 100_000 },
  { label: "+500rb", value: 500_000 },
  { label: "+1jt", value: 1_000_000 },
];

interface DebtFormSheetProps {
  open: boolean;
  onClose: () => void;
  onSwitchMode: (mode: Exclude<SheetMode, null>) => void;
}

export function DebtFormSheet({ open, onClose, onSwitchMode }: DebtFormSheetProps) {
  const [kind, setKind] = useState<DebtKind>("PAYABLE");
  const [personName, setPersonName] = useState("");
  const [amount, setAmount] = useState(0);
  const [dueDate, setDueDate] = useState("");
  const [note, setNote] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    setKind("PAYABLE");
    setPersonName("");
    setAmount(0);
    setDueDate("");
    setNote("");
    setErrorMsg("");
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    if (!personName.trim()) {
      setErrorMsg("Nama pihak wajib diisi.");
      return;
    }
    if (amount <= 0) {
      setErrorMsg("Nominal harus lebih dari Rp 0.");
      return;
    }

    setSaving(true);
    try {
      await createDebt({
        kind,
        personName,
        totalAmount: amount,
        dueDate: dueDate || null,
        note,
      });
      await invalidateArthaQueries();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal menyimpan catatan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#140E0A]/50 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Catat Utang atau Piutang"
        data-testid="debt-sheet"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[94dvh] w-full max-w-[430px] flex-col overflow-hidden rounded-t-3xl bg-[#F7F3EC] shadow-[0_-12px_32px_rgba(31,25,21,0.22)]"
      >
        <header className="walnut-header flex items-center gap-2 px-4 py-3 text-[#FFFDF9]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel"
            className="flex min-h-11 min-w-11 -ml-2 items-center justify-center rounded-full text-[#FFFDF9] active:scale-95"
          >
            <ArrowLeft className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <h2 className="text-base font-bold tracking-[-0.01em] text-[#FFFDF9]">
            Catat Utang / Piutang
          </h2>
        </header>

        <form
          data-testid="debt-form"
          onSubmit={handleSubmit}
          className="safe-bottom flex-1 space-y-4 overflow-y-auto px-4 pt-4 pb-6"
        >
          <div className="grid grid-cols-4 gap-1 rounded-full border border-[#D4B886] bg-[#EFE8DC] p-1">
            {(
              [
                { id: "EXPENSE", label: "Pengeluaran" },
                { id: "INCOME", label: "Pemasukan" },
                { id: "TRANSFER", label: "Transfer" },
                { id: "DEBT", label: "Utang" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSwitchMode(tab.id)}
                className={`min-h-11 rounded-full text-xs font-bold transition-colors ${
                  tab.id === "DEBT"
                    ? "bg-[#3B2516] text-[#FFFDF9]"
                    : "text-[#574C43]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setKind("PAYABLE")}
              className={`min-h-11 rounded-xl border text-xs font-bold ${
                kind === "PAYABLE"
                  ? "border-[#8C6223] bg-[#8C6223] text-[#FFFDF9]"
                  : "border-[#E2D7C5] bg-[#FFFDF9] text-[#574C43]"
              }`}
            >
              Utang (Saya Pinjam)
            </button>
            <button
              type="button"
              onClick={() => setKind("RECEIVABLE")}
              className={`min-h-11 rounded-xl border text-xs font-bold ${
                kind === "RECEIVABLE"
                  ? "border-[#8C6223] bg-[#8C6223] text-[#FFFDF9]"
                  : "border-[#E2D7C5] bg-[#FFFDF9] text-[#574C43]"
              }`}
            >
              Piutang (Orang Pinjam)
            </button>
          </div>

          <div className="rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-4">
            <label
              htmlFor="debt-amount-input"
              className="block text-xs font-semibold text-[#574C43]"
            >
              Jumlah Uang
            </label>
            <p className="mt-1 text-[28px] font-bold tracking-[-0.02em] text-[#5A391E] tabular-nums">
              {formatRupiah(amount)}
            </p>
            <input
              id="debt-amount-input"
              type="text"
              inputMode="numeric"
              placeholder="Ketik nominal"
              value={amount > 0 ? amount.toLocaleString("id-ID") : ""}
              onChange={(e) => setAmount(parseRupiahInput(e.target.value))}
              className="mt-2 min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#F7F3EC] px-3 text-base font-semibold text-[#1F1915]"
            />
            <div className="mt-3 grid grid-cols-4 gap-2">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => setAmount((prev) => prev + chip.value)}
                  className="min-h-11 rounded-xl border border-[#C9A25D]/70 bg-[#FFFDF9] text-xs font-bold text-[#574C43] tabular-nums active:scale-95"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="debt-person-input"
              className="mb-1 block text-xs font-semibold text-[#574C43]"
            >
              {kind === "PAYABLE" ? "Pinjam dari siapa?" : "Siapa yang meminjam?"}
            </label>
            <input
              id="debt-person-input"
              type="text"
              placeholder="Contoh: Rangga Pratama"
              value={personName}
              onChange={(e) => setPersonName(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3 text-base font-medium text-[#1F1915]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="debt-due-input"
                className="mb-1 block text-xs font-semibold text-[#574C43]"
              >
                Jatuh Tempo
              </label>
              <input
                id="debt-due-input"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3 text-base font-medium text-[#1F1915]"
              />
            </div>
            <div>
              <label
                htmlFor="debt-note-input"
                className="mb-1 block text-xs font-semibold text-[#574C43]"
              >
                Catatan
              </label>
              <input
                id="debt-note-input"
                type="text"
                placeholder="Opsional"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3 text-base font-medium text-[#1F1915]"
              />
            </div>
          </div>

          {errorMsg ? (
            <p
              role="alert"
              className="rounded-xl bg-[#F8EAE8] px-3 py-2 text-xs font-semibold text-[#9E3329]"
            >
              {errorMsg}
            </p>
          ) : null}

          <button
            type="submit"
            data-testid="submit-debt-btn"
            disabled={saving}
            className="walnut-card min-h-12 w-full rounded-2xl text-sm font-bold text-[#FFFDF9] active:scale-[0.98] disabled:opacity-60"
          >
            {saving ? "Menyimpan..." : "Simpan Catatan"}
          </button>
        </form>
      </section>
    </div>
  );
}
