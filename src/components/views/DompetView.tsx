"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Banknote, Smartphone, Plus } from "lucide-react";
import { IconDompet, IconTransfer } from "@/components/ui/ArthaIcons";
import { db } from "@/db/dexie";
import { createPocket } from "@/services/finance.service";
import { arthaKeys, invalidateArthaQueries } from "@/lib/query";
import { navigateArtha } from "@/lib/navigation";
import { formatRupiah } from "@/utils/currency";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { openArthaContextSheet } from "@/components/navigation/AppShell";

const WALLET_PRESETS = ["ShopeePay", "GoPay", "OVO", "DANA", "Bank BCA", "Mandiri"];

export function DompetView() {
  const { data: pockets = [] } = useQuery({
    queryKey: arthaKeys.pockets,
    queryFn: () => db.pockets.orderBy("sortOrder").toArray(),
  });

  const wallets = pockets.filter((p) => p.kind === "WALLET");
  const totalWalletBalance = wallets.reduce((acc, w) => acc + w.balance, 0);

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  async function handleCreateWallet(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    if (!name.trim()) {
      setErrorMsg("Nama dompet atau e-wallet wajib diisi.");
      return;
    }
    try {
      await createPocket({
        name,
        kind: "WALLET",
        icon: "smartphone",
      });
      await invalidateArthaQueries();
      setName("");
      setCreateOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal menambah dompet.");
    }
  }

  const totalSavingsBalance = pockets
    .filter((p) => p.kind === "SAVINGS")
    .reduce((acc, p) => acc + p.balance, 0);
  const totalAllMoney = totalWalletBalance + totalSavingsBalance;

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
          Dompet {formatRupiah(totalWalletBalance)} · Tabungan {formatRupiah(totalSavingsBalance)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-full border border-[#E2D7C5] bg-[#EFE8DC] p-1">
        <button
          type="button"
          onClick={() => navigateArtha("/kantong/")}
          className="min-h-11 rounded-full text-xs font-bold text-[#574C43]"
        >
          Kantong Tabungan
        </button>
        <button
          type="button"
          className="min-h-11 rounded-full bg-[#3B2516] text-xs font-bold text-[#FFFDF9]"
        >
          Dompet &amp; E-Wallet
        </button>
      </div>

      <header className="space-y-1">
        <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#1F1915]">
          Dompet &amp; E-Wallet
        </h1>
        <p className="text-xs font-medium text-[#574C43]">Total Dana Likuid Harian</p>
        <p
          data-testid="wallets-total-balance"
          className="text-[28px] font-bold tracking-[-0.02em] text-[#1F1915] tabular-nums"
        >
          {formatRupiah(totalWalletBalance)}
        </p>
      </header>

      <section data-testid="wallet-list" className="space-y-3">
        {wallets.map((w) => {
          return (
            <article
              key={w.id}
              data-testid="wallet-card"
              className="flex items-center justify-between gap-3 rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-4 shadow-[0_2px_8px_rgba(31,25,21,0.03)]"
            >
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#EFE8DC] text-[#574C43]">
                  {w.icon === "banknote" ? (
                    <Banknote className="size-5" strokeWidth={1.65} aria-hidden="true" />
                  ) : w.icon === "smartphone" ? (
                    <Smartphone className="size-5" strokeWidth={1.65} aria-hidden="true" />
                  ) : (
                    <IconDompet size={22} />
                  )}
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[#1F1915]">{w.name}</h2>
                  <p className="text-sm font-bold text-[#8C6223] tabular-nums">
                    {formatRupiah(w.balance)}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  data-testid="wallet-topup-btn"
                  onClick={() =>
                    openArthaContextSheet({
                      mode: "TRANSFER",
                      showModeSwitcher: false,
                      transferKind: "TOP_UP_WALLET",
                      lockedTargetPocketId: w.id,
                      sheetTitle: `Top Up · ${w.name}`,
                    })
                  }
                  className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-[#C9A25D]/80 bg-[#F3EAD8]/60 px-3 text-xs font-bold text-[#574C43]"
                >
                  <IconTransfer size={16} />
                  Top Up
                </button>
                <button
                  type="button"
                  data-testid="wallet-spend-btn"
                  onClick={() =>
                    openArthaContextSheet({
                      mode: "EXPENSE",
                      showModeSwitcher: false,
                      lockedSourcePocketId: w.id,
                      sheetTitle: `Pakai · ${w.name}`,
                    })
                  }
                  disabled={w.balance <= 0}
                  className="inline-flex min-h-11 items-center rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3 text-xs font-bold text-[#574C43] disabled:opacity-50"
                >
                  Pakai
                </button>
              </div>
            </article>
          );
        })}
      </section>

      <button
        type="button"
        data-testid="create-wallet-btn"
        onClick={() => {
          setName("");
          setErrorMsg("");
          setCreateOpen(true);
        }}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-[#C9A25D] bg-[#F3EAD8]/60 text-sm font-bold text-[#574C43] active:scale-[0.98]"
      >
        <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
        Tambah Dompet / E-Wallet
      </button>

      <BottomSheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tambah Dompet / E-Wallet"
        subtitle="Pantau saldo rekening, tunai, atau e-wallet"
        testId="create-wallet-sheet"
      >
        <form onSubmit={handleCreateWallet} className="space-y-4">
          <div>
            <p className="mb-1.5 text-xs font-semibold text-[#574C43]">
              Pilih Cepat
            </p>
            <div className="flex flex-wrap gap-2">
              {WALLET_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setName(preset)}
                  className={`min-h-11 rounded-xl border px-3.5 text-xs font-semibold ${
                    name === preset
                      ? "border-[#8C6223] bg-[#8C6223] text-[#FFFDF9]"
                      : "border-[#E2D7C5] bg-[#FFFDF9] text-[#574C43]"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="wallet-name-input"
              className="mb-1 block text-xs font-semibold text-[#574C43]"
            >
              Nama Dompet / E-Wallet
            </label>
            <input
              id="wallet-name-input"
              data-testid="wallet-name-input"
              type="text"
              placeholder="Contoh: ShopeePay"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3 text-base font-medium text-[#1F1915]"
            />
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
            data-testid="save-wallet-btn"
            className="walnut-card min-h-12 w-full rounded-2xl text-sm font-bold text-[#FFFDF9]"
          >
            Simpan Dompet
          </button>
        </form>
      </BottomSheet>
    </div>
  );
}
