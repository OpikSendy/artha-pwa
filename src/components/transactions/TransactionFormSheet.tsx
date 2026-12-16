"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Utensils,
  ShoppingCart,
  Bus,
  ReceiptText,
  Gamepad2,
  HeartPulse,
  Banknote,
  Gift,
  Store,
  Briefcase,
  TrendingUp,
  Wallet,
  Calendar,
  Pencil,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { db, type Transaction } from "@/db/dexie";
import {
  deleteTransaction,
  recordTransaction,
  updateTransaction,
} from "@/services/finance.service";
import { arthaKeys, invalidateArthaQueries } from "@/lib/query";
import { formatRupiah, parseRupiahInput } from "@/utils/currency";
import { toDateKey } from "@/utils/date";

export type SheetMode = "EXPENSE" | "INCOME" | "TRANSFER" | "DEBT" | null;

const QUICK_CHIPS = [
  { label: "+20rb", value: 20_000 },
  { label: "+50rb", value: 50_000 },
  { label: "+100rb", value: 100_000 },
  { label: "+500rb", value: 500_000 },
];

const EXPENSE_CATEGORIES: { id: string; label: string; Icon: LucideIcon }[] = [
  { id: "Makan", label: "Makan", Icon: Utensils },
  { id: "Belanja", label: "Belanja", Icon: ShoppingCart },
  { id: "Transport", label: "Transport", Icon: Bus },
  { id: "Tagihan", label: "Tagihan", Icon: ReceiptText },
  { id: "Hiburan", label: "Hiburan", Icon: Gamepad2 },
  { id: "Kesehatan", label: "Kesehatan", Icon: HeartPulse },
];

const INCOME_CATEGORIES: { id: string; label: string; Icon: LucideIcon }[] = [
  { id: "Gaji", label: "Gaji", Icon: Banknote },
  { id: "Bonus", label: "Bonus", Icon: Gift },
  { id: "Usaha", label: "Usaha", Icon: Store },
  { id: "Proyek", label: "Proyek", Icon: Briefcase },
  { id: "Bagi Hasil", label: "Bagi Hasil", Icon: TrendingUp },
  { id: "Lainnya", label: "Lainnya", Icon: Wallet },
];

interface TransactionFormSheetProps {
  mode: "EXPENSE" | "INCOME" | null;
  editingTx?: Transaction | null;
  showModeSwitcher?: boolean;
  allowedModes?: Exclude<SheetMode, null>[];
  lockedPocketId?: string | null;
  sheetTitle?: string;
  onClose: () => void;
  onSwitchMode: (mode: Exclude<SheetMode, null>) => void;
}

export function TransactionFormSheet({
  mode,
  editingTx,
  showModeSwitcher = true,
  allowedModes = ["EXPENSE", "INCOME", "TRANSFER", "DEBT"],
  lockedPocketId = null,
  sheetTitle,
  onClose,
  onSwitchMode,
}: TransactionFormSheetProps) {
  const { data: pockets = [] } = useQuery({
    queryKey: arthaKeys.pockets,
    queryFn: () => db.pockets.orderBy("sortOrder").toArray(),
  });

  const todayKey = toDateKey(new Date());
  const [amount, setAmount] = useState(0);
  const [pocketId, setPocketId] = useState("");
  const [category, setCategory] = useState("Makan");
  const [dateStr, setDateStr] = useState(() => todayKey);
  const [note, setNote] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const open = mode !== null;

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (!mode) return;
    setErrorMsg("");
    if (editingTx) {
      setAmount(editingTx.amount);
      setPocketId(editingTx.pocketId);
      setCategory(editingTx.category);
      setDateStr(toDateKey(editingTx.occurredAt));
      setNote(editingTx.note);
    } else {
      setAmount(0);
      setNote("");
      setDateStr(toDateKey(new Date()));
      setCategory(mode === "INCOME" ? "Gaji" : "Makan");
    }
  }, [mode, editingTx]);

  useEffect(() => {
    if (!pockets.length) return;
    if (lockedPocketId && pockets.some((p) => p.id === lockedPocketId)) {
      setPocketId(lockedPocketId);
      return;
    }
    if (!pocketId || !pockets.some((p) => p.id === pocketId)) {
      const preferred =
        pockets.find((p) => p.isDefault) ??
        pockets.find((p) => p.kind === "WALLET") ??
        pockets[0];
      setPocketId(preferred.id);
    }
  }, [pockets, pocketId, lockedPocketId]);

  if (!open || !mode) return null;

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
      const payload = {
        type: mode,
        amount,
        category,
        note,
        pocketId,
        targetPocketId: null,
        occurredAt: `${dateStr}T12:00:00.000Z`,
      };
      if (editingTx) {
        await updateTransaction(editingTx.id, payload);
      } else {
        await recordTransaction(payload);
      }
      await invalidateArthaQueries();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal menyimpan transaksi.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!editingTx) return;
    setSaving(true);
    try {
      await deleteTransaction(editingTx.id);
      await invalidateArthaQueries();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal menghapus transaksi.");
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
        aria-label={editingTx ? "Edit Transaksi" : "Catat Transaksi"}
        data-testid="transaction-sheet"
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
            {editingTx ? "Edit Transaksi" : sheetTitle || "Catat Transaksi"}
          </h2>
        </header>

        <form
          data-testid="transaction-form"
          onSubmit={handleSubmit}
          className="safe-bottom flex-1 space-y-4 overflow-y-auto px-4 pt-4 pb-6"
        >
          {!editingTx && showModeSwitcher ? (
            <div
              data-testid="mode-switcher"
              className={`grid gap-1 rounded-full border border-[#D4B886] bg-[#EFE8DC] p-1 ${
                allowedModes.length === 2 ? "grid-cols-2" : "grid-cols-4"
              }`}
            >
              {(
                [
                  { id: "EXPENSE", label: "Pengeluaran", testId: "mode-tab-expense" },
                  { id: "INCOME", label: "Pemasukan", testId: "mode-tab-income" },
                  { id: "TRANSFER", label: "Transfer", testId: "mode-tab-transfer" },
                  { id: "DEBT", label: "Utang", testId: "mode-tab-debt" },
                ] as const
              )
                .filter((tab) => allowedModes.includes(tab.id))
                .map((tab) => {
                  const active = tab.id === mode;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      data-testid={tab.testId}
                      onClick={() => onSwitchMode(tab.id)}
                      className={`min-h-11 rounded-full text-xs font-bold transition-colors ${
                        active
                          ? "bg-[#3B2516] text-[#FFFDF9]"
                          : "text-[#574C43]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
            </div>
          ) : null}

          <div className="rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-4 shadow-[0_2px_8px_rgba(31,25,21,0.03)]">
            <label
              htmlFor="tx-amount-input"
              className="block text-xs font-semibold text-[#574C43]"
            >
              Jumlah Uang
            </label>
            <p className="mt-1 text-[28px] font-bold tracking-[-0.02em] text-[#5A391E] tabular-nums">
              {formatRupiah(amount)}
            </p>
            <input
              id="tx-amount-input"
              data-testid="amount-input"
              type="text"
              inputMode="numeric"
              placeholder="Ketik nominal (mis. 150000)"
              value={amount > 0 ? amount.toLocaleString("id-ID") : ""}
              onChange={(e) => setAmount(parseRupiahInput(e.target.value))}
              className="mt-2 min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#F7F3EC] px-3 text-base font-semibold text-[#1F1915] outline-none focus:border-[#8C6223]"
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

          <div className="grid grid-cols-3 gap-3 py-1">
            {categories.map(({ id, label, Icon }) => {
              const selected = category === id;
              return (
                <button
                  key={id}
                  type="button"
                  data-testid={`category-medallion-${id.toLowerCase().replace(/\s+/g, "-")}`}
                  onClick={() => setCategory(id)}
                  className="flex flex-col items-center gap-1.5 active:scale-95"
                >
                  <span
                    className={`flex size-[52px] items-center justify-center rounded-full transition-all ${
                      selected
                        ? "medallion-active text-[#FFFDF9]"
                        : "medallion-idle text-[#5A391E]"
                    }`}
                  >
                    <Icon className="size-[22px]" strokeWidth={1.65} aria-hidden="true" />
                  </span>
                  <span
                    className={`text-xs ${
                      selected ? "font-bold text-[#1F1915]" : "font-medium text-[#574C43]"
                    }`}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#574C43]">
              {mode === "INCOME" ? "Masuk ke Dompet / Kantong" : "Ambil dari Dompet / Kantong"}
            </label>
            {lockedPocketId ? (
              <div
                data-testid="locked-pocket-card"
                className="flex items-center justify-between rounded-xl border border-[#C9A25D] bg-[#FFFDF9] px-3.5 py-3"
              >
                <span className="text-sm font-bold text-[#1F1915]">
                  {pockets.find((p) => p.id === lockedPocketId)?.name ?? "Dompet"}
                </span>
                <span className="text-xs font-semibold text-[#5A391E] tabular-nums">
                  Saldo {formatRupiah(pockets.find((p) => p.id === lockedPocketId)?.balance ?? 0)}
                </span>
              </div>
            ) : (
              <div data-testid="pocket-select" className="-mx-4 flex gap-2.5 overflow-x-auto px-4 py-2">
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
                      {p.name} ({formatRupiah(p.balance)})
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <label
                htmlFor="tx-date-input"
                className="mb-1 block text-xs font-semibold text-[#574C43]"
              >
                Tanggal &amp; Bulan
              </label>
              <div className="relative flex items-center">
                <input
                  id="tx-date-input"
                  data-testid="tx-date-input"
                  type="date"
                  max={todayKey}
                  value={dateStr}
                  onChange={(e) => {
                    const next = e.target.value;
                    setDateStr(next > todayKey ? todayKey : next);
                  }}
                  className="artha-date-input min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3 pr-10 text-base font-medium text-[#1F1915]"
                />
                <Calendar
                  className="pointer-events-none absolute right-3 size-4 text-[#75685C]"
                  strokeWidth={1.65}
                  aria-hidden="true"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="tx-note-input"
                className="mb-1 block text-xs font-semibold text-[#574C43]"
              >
                Catatan / Keterangan
              </label>
              <div className="relative flex items-center">
                <input
                  id="tx-note-input"
                  type="text"
                  placeholder="Contoh: Makan siang bersama"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3 pr-10 text-base font-medium text-[#1F1915]"
                />
                <Pencil
                  className="pointer-events-none absolute right-3 size-4 text-[#75685C]"
                  strokeWidth={1.65}
                  aria-hidden="true"
                />
              </div>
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

          <div className="space-y-2 pt-1">
            <button
              type="submit"
              data-testid="submit-tx-btn"
              disabled={saving}
              className="walnut-card min-h-12 w-full rounded-2xl text-sm font-bold text-[#FFFDF9] transition-transform active:scale-[0.98] disabled:opacity-60"
            >
              {saving
                ? "Menyimpan..."
                : editingTx
                  ? "Simpan Perubahan"
                  : "Simpan Transaksi"}
            </button>

            {editingTx ? (
              <button
                type="button"
                data-testid="delete-tx-btn"
                onClick={handleDelete}
                disabled={saving}
                className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-2xl border border-[#9E3329]/30 bg-[#F8EAE8] text-xs font-bold text-[#9E3329]"
              >
                <Trash2 className="size-4" strokeWidth={1.75} aria-hidden="true" />
                Hapus Transaksi
              </button>
            ) : null}
          </div>
        </form>
      </section>
    </div>
  );
}
