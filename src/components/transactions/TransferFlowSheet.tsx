"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Wallet, PiggyBank, CheckCircle2 } from "lucide-react";
import { db } from "@/db/dexie";
import { recordTransaction } from "@/services/finance.service";
import { arthaKeys, invalidateArthaQueries } from "@/lib/query";
import { formatRupiah, parseRupiahInput } from "@/utils/currency";
import { toDateKey } from "@/utils/date";
import type { SheetMode } from "@/components/transactions/TransactionFormSheet";

const QUICK_CHIPS = [
  { label: "+50rb", value: 50_000 },
  { label: "+100rb", value: 100_000 },
  { label: "+500rb", value: 500_000 },
  { label: "+1jt", value: 1_000_000 },
];

interface TransferFlowSheetProps {
  open: boolean;
  initialTargetId?: string | null;
  lockedSourcePocketId?: string | null;
  lockedTargetPocketId?: string | null;
  transferKind?: "GENERAL" | "FILL_SAVINGS" | "WITHDRAW_SAVINGS" | "TOP_UP_WALLET";
  showModeSwitcher?: boolean;
  sheetTitle?: string;
  onClose: () => void;
  onSwitchMode: (mode: Exclude<SheetMode, null>) => void;
}

export function TransferFlowSheet({
  open,
  initialTargetId,
  lockedSourcePocketId = null,
  lockedTargetPocketId = null,
  transferKind = "GENERAL",
  showModeSwitcher = true,
  sheetTitle,
  onClose,
  onSwitchMode,
}: TransferFlowSheetProps) {
  const { data: pockets = [] } = useQuery({
    queryKey: arthaKeys.pockets,
    queryFn: () => db.pockets.orderBy("sortOrder").toArray(),
  });

  const [sourceId, setSourceId] = useState("");
  const [targetId, setTargetId] = useState("");
  const [topUpSourceMode, setTopUpSourceMode] = useState<"TRANSFER" | "INCOME">("TRANSFER");
  const [amount, setAmount] = useState(0);
  const [note, setNote] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const effectiveLockedTarget = lockedTargetPocketId ?? initialTargetId ?? null;

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    setAmount(0);
    setNote("");
    setErrorMsg("");
    setTopUpSourceMode("TRANSFER");
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (!pockets.length) return;
    if (lockedSourcePocketId && pockets.some((p) => p.id === lockedSourcePocketId)) {
      setSourceId(lockedSourcePocketId);
      const defaultWallet =
        pockets.find((p) => p.id !== lockedSourcePocketId && p.kind === "WALLET") ??
        pockets.find((p) => p.id !== lockedSourcePocketId);
      if (defaultWallet) {
        setTargetId(defaultWallet.id);
      }
      return;
    }

    const desiredTarget =
      effectiveLockedTarget && pockets.some((p) => p.id === effectiveLockedTarget)
        ? effectiveLockedTarget
        : "";
    const defaultSource =
      pockets.find((p) => p.id !== desiredTarget && p.kind === "WALLET")?.id ??
      pockets.find((p) => p.id !== desiredTarget)?.id ??
      pockets[0].id;

    if (!sourceId || !pockets.some((p) => p.id === sourceId) || sourceId === desiredTarget) {
      setSourceId(defaultSource);
    }
    if (desiredTarget) {
      setTargetId(desiredTarget);
    } else if (!targetId || targetId === sourceId) {
      const other = pockets.find((p) => p.id !== (sourceId || defaultSource));
      if (other) setTargetId(other.id);
    }
  }, [pockets, effectiveLockedTarget, lockedSourcePocketId, sourceId, targetId]);

  if (!open) return null;

  const wallets = pockets.filter((p) => p.kind === "WALLET");
  const savings = pockets.filter((p) => p.kind === "SAVINGS");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    if (amount <= 0) {
      setErrorMsg("Masukkan nominal lebih dari Rp 0.");
      return;
    }

    setSaving(true);
    try {
      const targetName = pockets.find((p) => p.id === targetId)?.name ?? "Tujuan";
      if (transferKind === "TOP_UP_WALLET" && topUpSourceMode === "INCOME") {
        if (!targetId) {
          setErrorMsg("Dompet tujuan tidak ditemukan.");
          setSaving(false);
          return;
        }
        await recordTransaction({
          type: "INCOME",
          amount,
          category: "Top Up",
          note: note || `Top up ${targetName}`,
          pocketId: targetId,
          targetPocketId: null,
          occurredAt: `${toDateKey(new Date())}T12:00:00.000Z`,
        });
      } else {
        if (!sourceId || !targetId) {
          setErrorMsg("Minimal harus ada 2 dompet/kantong untuk transfer.");
          setSaving(false);
          return;
        }
        const categoryLabel =
          transferKind === "FILL_SAVINGS"
            ? `Nabung ke ${targetName}`
            : transferKind === "WITHDRAW_SAVINGS"
              ? `Tarik ke ${targetName}`
              : `Transfer ke ${targetName}`;
        await recordTransaction({
          type: "TRANSFER",
          amount,
          category: categoryLabel,
          note,
          pocketId: sourceId,
          targetPocketId: targetId,
          occurredAt: `${toDateKey(new Date())}T12:00:00.000Z`,
        });
      }
      await invalidateArthaQueries();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal memindahkan dana.");
    } finally {
      setSaving(false);
    }
  }

  const lockedSourcePocket = lockedSourcePocketId
    ? pockets.find((p) => p.id === lockedSourcePocketId) ?? null
    : null;
  const lockedTargetPocket = effectiveLockedTarget
    ? pockets.find((p) => p.id === effectiveLockedTarget) ?? null
    : null;
  const submitLabel =
    transferKind === "FILL_SAVINGS"
      ? "Simpan ke Tabungan"
      : transferKind === "WITHDRAW_SAVINGS"
        ? "Tarik ke Dompet"
        : transferKind === "TOP_UP_WALLET"
          ? "Tambah Saldo Sekarang"
          : "Kirim Dana Sekarang";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#140E0A]/50 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Transfer dan Top Up"
        data-testid="transfer-sheet"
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
            {sheetTitle || "Transfer & Top Up Dompet"}
          </h2>
        </header>

        <form
          onSubmit={handleSubmit}
          className="safe-bottom flex-1 space-y-4 overflow-y-auto px-4 pt-4 pb-6"
        >
          {showModeSwitcher ? (
            <div
              data-testid="mode-switcher"
              className="grid grid-cols-4 gap-1 rounded-full border border-[#D4B886] bg-[#EFE8DC] p-1"
            >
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
                    tab.id === "TRANSFER"
                      ? "bg-[#3B2516] text-[#FFFDF9]"
                      : "text-[#574C43]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          ) : null}

          {transferKind === "TOP_UP_WALLET" ? (
            <div
              data-testid="topup-source-toggle"
              className="grid grid-cols-2 gap-1 rounded-full border border-[#D4B886] bg-[#EFE8DC] p-1"
            >
              <button
                type="button"
                data-testid="topup-mode-transfer"
                onClick={() => setTopUpSourceMode("TRANSFER")}
                className={`min-h-11 rounded-full text-xs font-bold transition-colors ${
                  topUpSourceMode === "TRANSFER"
                    ? "bg-[#3B2516] text-[#FFFDF9]"
                    : "text-[#574C43]"
                }`}
              >
                Pindah dari Dompet Lain
              </button>
              <button
                type="button"
                data-testid="topup-mode-income"
                onClick={() => setTopUpSourceMode("INCOME")}
                className={`min-h-11 rounded-full text-xs font-bold transition-colors ${
                  topUpSourceMode === "INCOME"
                    ? "bg-[#3B2516] text-[#FFFDF9]"
                    : "text-[#574C43]"
                }`}
              >
                Pemasukan Baru
              </button>
            </div>
          ) : null}

          {!(transferKind === "TOP_UP_WALLET" && topUpSourceMode === "INCOME") ? (
            <div>
              <p className="mb-1.5 text-xs font-bold text-[#574C43]">
                1. Sumber Dana Asal
              </p>
              {lockedSourcePocket ? (
                <div
                  data-testid="locked-source-card"
                  className="flex items-center justify-between rounded-xl border border-[#C9A25D] bg-[#FFFDF9] px-3.5 py-3"
                >
                  <span className="text-sm font-bold text-[#1F1915]">
                    {lockedSourcePocket.name}
                  </span>
                  <span className="text-xs font-semibold text-[#5A391E] tabular-nums">
                    Saldo {formatRupiah(lockedSourcePocket.balance)}
                  </span>
                </div>
              ) : (
                <div className="-mx-4 flex gap-2.5 overflow-x-auto px-4 py-2">
                  {pockets
                    .filter((p) => p.id !== effectiveLockedTarget)
                    .map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setSourceId(p.id);
                          if (targetId === p.id) {
                            const next = pockets.find((item) => item.id !== p.id);
                            if (next) setTargetId(next.id);
                          }
                        }}
                        className={`min-h-11 shrink-0 rounded-xl border px-3.5 text-xs font-semibold ${
                          sourceId === p.id
                            ? "border-[#8C6223] bg-[#8C6223] text-[#FFFDF9]"
                            : "border-[#E2D7C5] bg-[#FFFDF9] text-[#574C43]"
                        }`}
                      >
                        {p.name} ({formatRupiah(p.balance)})
                      </button>
                    ))}
                </div>
              )}
            </div>
          ) : null}

          <div className="space-y-2.5">
            <p className="text-xs font-bold text-[#574C43]">
              {transferKind === "TOP_UP_WALLET" && topUpSourceMode === "INCOME"
                ? "1. Dompet Tujuan Top Up"
                : "2. Dompet / Tabungan Tujuan"}
            </p>

            {lockedTargetPocket ? (
              <div
                data-testid="locked-target-card"
                className="flex items-center justify-between rounded-xl border border-[#C9A25D] bg-[#F3EAD8]/70 px-3.5 py-3"
              >
                <span className="text-sm font-bold text-[#1F1915]">
                  {lockedTargetPocket.name}
                </span>
                <span className="text-xs font-semibold text-[#5A391E] tabular-nums">
                  Saldo {formatRupiah(lockedTargetPocket.balance)}
                </span>
              </div>
            ) : (
              (transferKind === "WITHDRAW_SAVINGS"
                ? [{ title: "Dompet & E-Wallet", items: wallets, Icon: Wallet }]
                : [
                    { title: "Dompet & E-Wallet", items: wallets, Icon: Wallet },
                    { title: "Kantong Tabungan", items: savings, Icon: PiggyBank },
                  ]
              ).map((group) =>
                group.items.filter((i) => i.id !== sourceId).length > 0 ? (
                  <div key={group.title} className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-[#75685C]">
                      {group.title}
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {group.items
                        .filter((item) => item.id !== sourceId)
                        .map((item) => {
                          const selected = targetId === item.id;
                          const GroupIcon = group.Icon;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              data-testid={`transfer-target-${item.id}`}
                              onClick={() => setTargetId(item.id)}
                              className={`relative flex min-h-[68px] flex-col items-start justify-between rounded-2xl border p-3 text-left transition-all ${
                                selected
                                  ? "border-[#8C6223] bg-[#F3EAD8]/70 ring-1 ring-[#8C6223]"
                                  : "border-[#E2D7C5] bg-[#FFFDF9]"
                              }`}
                            >
                              <div className="flex w-full items-center justify-between">
                                <GroupIcon
                                  className="size-4 text-[#8C6223]"
                                  strokeWidth={1.75}
                                  aria-hidden="true"
                                />
                                {selected ? (
                                  <CheckCircle2
                                    className="size-4 text-[#8C6223]"
                                    strokeWidth={2}
                                    aria-hidden="true"
                                  />
                                ) : null}
                              </div>
                              <div>
                                <p className="text-xs font-bold text-[#1F1915]">
                                  {item.name}
                                </p>
                                <p className="text-[11px] font-semibold text-[#574C43] tabular-nums">
                                  {formatRupiah(item.balance)}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                    </div>
                  </div>
                ) : null
              )
            )}
          </div>

          <div className="rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-4">
            <label
              htmlFor="transfer-amount-input"
              className="block text-xs font-semibold text-[#574C43]"
            >
              3. Nominal Transfer
            </label>
            <p className="mt-1 text-[26px] font-bold tracking-[-0.02em] text-[#5A391E] tabular-nums">
              {formatRupiah(amount)}
            </p>
            <input
              id="transfer-amount-input"
              data-testid="transfer-amount-input"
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
            data-testid="submit-transfer-btn"
            disabled={saving}
            className="walnut-card min-h-12 w-full rounded-2xl text-sm font-bold text-[#FFFDF9] active:scale-[0.98] disabled:opacity-60"
          >
            {saving ? "Memindahkan..." : submitLabel}
          </button>
        </form>
      </section>
    </div>
  );
}
