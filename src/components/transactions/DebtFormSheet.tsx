"use client";

import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import type { DebtKind } from "@/db/dexie";
import { createDebt } from "@/services/debt.service";
import { formatRupiah, parseRupiahInput } from "@/utils/currency";
import { BottomSheet } from "@/components/ui/BottomSheet";

const QUICK_CHIPS = [
  { label: "+50rb", value: 50_000 },
  { label: "+100rb", value: 100_000 },
  { label: "+500rb", value: 500_000 },
  { label: "+1jt", value: 1_000_000 },
];

interface DebtFormSheetProps {
  open: boolean;
  onClose: () => void;
  onBack: () => void;
}

export function DebtFormSheet({ open, onClose, onBack }: DebtFormSheetProps) {
  const [kind, setKind] = useState<DebtKind>("PAYABLE");
  const [personName, setPersonName] = useState("");
  const [amount, setAmount] = useState(0);
  const [dueDate, setDueDate] = useState("");
  const [note, setNote] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setKind("PAYABLE");
    setPersonName("");
    setAmount(0);
    setDueDate("");
    setNote("");
    setErrorMsg("");
  }, [open]);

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
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal menyimpan catatan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Catat Utang / Piutang"
      subtitle="Pantau kewajiban bayar & dana yang dipinjamkan"
      testId="debt-sheet"
    >
      <form data-testid="debt-form" onSubmit={handleSubmit} className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-[#8C6223]"
        >
          <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />
          Ganti jenis catatan
        </button>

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

        <div className="rounded-2xl border border-[#E2D7C5] bg-[#F7F3EC] p-4">
          <label
            htmlFor="debt-amount-input"
            className="block text-xs font-semibold text-[#574C43]"
          >
            Nominal
          </label>
          <p className="mt-1 text-[28px] font-bold tracking-[-0.02em] text-[#1F1915] tabular-nums">
            {formatRupiah(amount)}
          </p>
          <input
            id="debt-amount-input"
            type="text"
            inputMode="numeric"
            placeholder="Ketik nominal"
            value={amount > 0 ? amount.toLocaleString("id-ID") : ""}
            onChange={(e) => setAmount(parseRupiahInput(e.target.value))}
            className="mt-2 min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3 text-base font-semibold text-[#1F1915] outline-none focus:border-[#8C6223]"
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
          <p role="alert" className="rounded-xl bg-[#F8EAE8] px-3 py-2 text-xs font-semibold text-[#9E3329]">
            {errorMsg}
          </p>
        ) : null}

        <button
          type="submit"
          data-testid="submit-debt-btn"
          disabled={saving}
          className="min-h-12 w-full rounded-2xl bg-[#2B1A0E] text-sm font-bold text-[#FFFDF9] transition-transform active:scale-[0.98] disabled:opacity-60"
        >
          {saving ? "Menyimpan..." : "Simpan Catatan"}
        </button>
      </form>
    </BottomSheet>
  );
}
