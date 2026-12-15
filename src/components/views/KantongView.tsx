"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Wallet,
  Shield,
  Laptop,
  Plane,
  PiggyBank,
  Plus,
  Pencil,
} from "lucide-react";
import { IconTabungan, IconTransfer } from "@/components/ui/ArthaIcons";
import { db, type Pocket } from "@/db/dexie";
import { createPocket } from "@/services/finance.service";
import { arthaKeys, invalidateArthaQueries } from "@/lib/query";
import { navigateArtha } from "@/lib/navigation";
import { formatRupiah, parseRupiahInput } from "@/utils/currency";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { openArthaContextSheet } from "@/components/navigation/AppShell";

const ICON_OPTIONS = [
  { id: "piggy", label: "Target", Icon: PiggyBank },
  { id: "shield", label: "Darurat", Icon: Shield },
  { id: "laptop", label: "Gadget", Icon: Laptop },
  { id: "plane", label: "Liburan", Icon: Plane },
  { id: "wallet", label: "Umum", Icon: Wallet },
];

function PocketIcon({ iconId }: { iconId: string }) {
  if (iconId === "piggy") {
    return <IconTabungan size={22} />;
  }
  const found = ICON_OPTIONS.find((item) => item.id === iconId) ?? ICON_OPTIONS[0];
  const IconComp = found.Icon;
  return <IconComp className="size-5" strokeWidth={1.65} aria-hidden="true" />;
}

export function KantongView() {
  const { data: pockets = [] } = useQuery({
    queryKey: arthaKeys.pockets,
    queryFn: () => db.pockets.orderBy("sortOrder").toArray(),
  });

  const savingsPockets = pockets.filter((p) => p.kind === "SAVINGS");
  const totalSavings = savingsPockets.reduce((acc, p) => acc + p.balance, 0);

  const [formOpen, setFormOpen] = useState(false);
  const [editingPocket, setEditingPocket] = useState<Pocket | null>(null);
  const [pocketName, setPocketName] = useState("");
  const [pocketIcon, setPocketIcon] = useState("piggy");
  const [targetAmount, setTargetAmount] = useState(0);
  const [formError, setFormError] = useState("");

  function openCreate() {
    setEditingPocket(null);
    setPocketName("");
    setPocketIcon("piggy");
    setTargetAmount(0);
    setFormError("");
    setFormOpen(true);
  }

  function openEdit(pocket: Pocket) {
    setEditingPocket(pocket);
    setPocketName(pocket.name);
    setPocketIcon(pocket.icon);
    setTargetAmount(pocket.targetAmount ?? 0);
    setFormError("");
    setFormOpen(true);
  }

  async function handleSavePocket(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    if (!pocketName.trim()) {
      setFormError("Nama kantong wajib diisi.");
      return;
    }

    try {
      if (editingPocket) {
        await db.pockets.put({
          ...editingPocket,
          name: pocketName.trim(),
          icon: pocketIcon,
          targetAmount: targetAmount > 0 ? targetAmount : null,
        });
      } else {
        await createPocket({
          name: pocketName,
          kind: "SAVINGS",
          icon: pocketIcon,
          targetAmount: targetAmount > 0 ? targetAmount : null,
        });
      }
      await invalidateArthaQueries();
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Gagal menyimpan kantong.");
    }
  }

  const walletBalance = pockets
    .filter((p) => p.kind === "WALLET")
    .reduce((acc, p) => acc + p.balance, 0);
  const totalAllMoney = walletBalance + totalSavings;

  return (
    <div className="space-y-5 pt-2">
      <div
        data-testid="tabungan-context-strip"
        className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3.5 py-2.5 text-[11px]"
      >
        <span className="font-bold text-[#1F1915] tabular-nums">
          Total Uang: {formatRupiah(totalAllMoney)}
        </span>
        <span className="font-medium text-[#574C43] tabular-nums">
          Dompet {formatRupiah(walletBalance)} · Tabungan {formatRupiah(totalSavings)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-full border border-[#E2D7C5] bg-[#EFE8DC] p-1">
        <button
          type="button"
          className="min-h-11 rounded-full bg-[#3B2516] text-xs font-bold text-[#FFFDF9]"
        >
          Kantong Tabungan
        </button>
        <button
          type="button"
          onClick={() => navigateArtha("/dompet/")}
          className="min-h-11 rounded-full text-xs font-bold text-[#574C43]"
        >
          Dompet &amp; E-Wallet
        </button>
      </div>

      <header className="space-y-1">
        <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#1F1915]">
          Kantong Tabungan
        </h1>
        <p className="text-xs font-medium text-[#574C43]">Total Dana Tabungan Terpisah</p>
        <p
          data-testid="pockets-total-balance"
          className="text-[28px] font-bold tracking-[-0.02em] text-[#1F1915] tabular-nums"
        >
          {formatRupiah(totalSavings)}
        </p>
      </header>

      <section data-testid="pocket-list" className="space-y-3">
        {savingsPockets.map((pocket) => {
          const hasTarget = pocket.targetAmount !== null && pocket.targetAmount > 0;
          const pct = hasTarget
            ? Math.min(100, Math.round((pocket.balance / pocket.targetAmount!) * 100))
            : 0;

          return (
            <article
              key={pocket.id}
              data-testid="pocket-card"
              className="rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-4 shadow-[0_2px_8px_rgba(31,25,21,0.03)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#EFE8DC] text-[#574C43]">
                    <PocketIcon iconId={pocket.icon} />
                  </span>
                  <div>
                    <h2 className="text-sm font-bold text-[#1F1915]">{pocket.name}</h2>
                    <p className="mt-0.5 text-sm font-bold text-[#8C6223] tabular-nums">
                      {formatRupiah(pocket.balance)}
                      {hasTarget ? (
                        <span className="text-xs font-medium text-[#75685C]">
                          {" "}
                          / {formatRupiah(pocket.targetAmount!)}
                        </span>
                      ) : null}
                    </p>
                  </div>
                </div>
                {hasTarget ? (
                  <span className="text-xs font-bold text-[#574C43] tabular-nums">
                    {pct}%
                  </span>
                ) : null}
              </div>

              {hasTarget ? (
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#EFE8DC]">
                  <div
                    className="walnut-bar-fill h-full rounded-full transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              ) : null}

              <div className="mt-3 flex items-center gap-2 pt-1">
                <button
                  type="button"
                  data-testid="pocket-topup-btn"
                  onClick={() =>
                    openArthaContextSheet({
                      mode: "TRANSFER",
                      showModeSwitcher: false,
                      transferKind: "FILL_SAVINGS",
                      lockedTargetPocketId: pocket.id,
                      sheetTitle: `Isi Tabungan · ${pocket.name}`,
                    })
                  }
                  disabled={pockets.length < 2}
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#C9A25D]/70 bg-[#F3EAD8]/50 px-3 text-xs font-semibold text-[#574C43] disabled:opacity-50"
                >
                  <IconTransfer size={16} />
                  Isi Tabungan
                </button>
                <button
                  type="button"
                  data-testid="pocket-withdraw-btn"
                  onClick={() =>
                    openArthaContextSheet({
                      mode: "TRANSFER",
                      showModeSwitcher: false,
                      transferKind: "WITHDRAW_SAVINGS",
                      lockedSourcePocketId: pocket.id,
                      sheetTitle: `Tarik Dana · ${pocket.name}`,
                    })
                  }
                  disabled={pocket.balance <= 0 || pockets.length < 2}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3 text-xs font-semibold text-[#574C43] disabled:opacity-50"
                >
                  Tarik
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(pocket)}
                  aria-label={`Edit kantong ${pocket.name}`}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-2.5 text-xs font-semibold text-[#574C43]"
                >
                  <Pencil className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </section>

      <button
        type="button"
        data-testid="create-pocket-btn"
        onClick={openCreate}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-[#C9A25D] bg-[#F3EAD8]/60 text-sm font-bold text-[#574C43] transition-transform active:scale-[0.98]"
      >
        <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
        Buat Kantong Baru
      </button>

      <BottomSheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingPocket ? "Edit Kantong" : "Buat Kantong Baru"}
        subtitle="Pisahkan tabungan sesuai kebutuhan"
        testId="pocket-form-sheet"
      >
        <form onSubmit={handleSavePocket} className="space-y-4">
          <div>
            <label
              htmlFor="pocket-name-input"
              className="mb-1 block text-xs font-semibold text-[#574C43]"
            >
              Nama Kantong
            </label>
            <input
              id="pocket-name-input"
              data-testid="pocket-name-input"
              type="text"
              placeholder="Contoh: Beli Laptop, Liburan"
              value={pocketName}
              onChange={(e) => setPocketName(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3 text-base font-medium text-[#1F1915]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#574C43]">
              Ikon Kantong
            </label>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {ICON_OPTIONS.map(({ id, label, Icon }) => {
                const selected = id === pocketIcon;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPocketIcon(id)}
                    className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${
                      selected
                        ? "border-[#8C6223] bg-[#8C6223] text-[#FFFDF9]"
                        : "border-[#E2D7C5] bg-[#FFFDF9] text-[#574C43]"
                    }`}
                  >
                    <Icon className="size-4" strokeWidth={1.65} aria-hidden="true" />
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="pocket-target-input"
              className="mb-1 block text-xs font-semibold text-[#574C43]"
            >
              Target Nominal (Opsional)
            </label>
            <input
              id="pocket-target-input"
              data-testid="pocket-target-input"
              type="text"
              inputMode="numeric"
              placeholder="Kosongkan jika tanpa target"
              value={targetAmount > 0 ? targetAmount.toLocaleString("id-ID") : ""}
              onChange={(e) => setTargetAmount(parseRupiahInput(e.target.value))}
              className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3 text-base font-semibold text-[#1F1915]"
            />
          </div>

          {formError ? (
            <p role="alert" className="rounded-xl bg-[#F8EAE8] px-3 py-2 text-xs font-semibold text-[#9E3329]">
              {formError}
            </p>
          ) : null}

          <button
            type="submit"
            data-testid="save-pocket-btn"
            className="walnut-card min-h-12 w-full rounded-2xl text-sm font-bold text-[#FFFDF9]"
          >
            Simpan Kantong
          </button>
        </form>
      </BottomSheet>
    </div>
  );
}
