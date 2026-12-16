"use client";

import { navigateArtha } from "@/lib/navigation";
import { formatRupiah } from "@/utils/currency";

interface TabunganSubNavProps {
  activeTab: "kantong" | "dompet" | "kartu";
  walletBalance: number;
  savingsBalance: number;
}

export function TabunganSubNav({
  activeTab,
  walletBalance,
  savingsBalance,
}: TabunganSubNavProps) {
  const totalAllMoney = walletBalance + savingsBalance;

  const tabClass = (isActive: boolean) =>
    isActive
      ? "min-h-11 rounded-full bg-[#3B2516] px-2 text-[11px] font-bold text-[#FFFDF9] transition-colors"
      : "min-h-11 rounded-full px-2 text-[11px] font-bold text-[#574C43] transition-colors";

  return (
    <div className="space-y-3">
      <div
        data-testid="tabungan-context-strip"
        className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3.5 py-2.5 text-[11px]"
      >
        <span className="font-bold text-[#1F1915] tabular-nums">
          Total Uang: {formatRupiah(totalAllMoney)}
        </span>
        <span className="font-medium text-[#574C43] tabular-nums">
          Dompet {formatRupiah(walletBalance)} · Tabungan {formatRupiah(savingsBalance)}
        </span>
      </div>

      <nav
        aria-label="Sub-navigasi Tabungan"
        className="grid grid-cols-3 gap-1 rounded-full border border-[#E2D7C5] bg-[#EFE8DC] p-1"
      >
        <button
          type="button"
          data-testid="tabungan-subnav-kantong"
          onClick={() => navigateArtha("/kantong/")}
          className={tabClass(activeTab === "kantong")}
        >
          Kantong
        </button>
        <button
          type="button"
          data-testid="tabungan-subnav-dompet"
          onClick={() => navigateArtha("/dompet/")}
          className={tabClass(activeTab === "dompet")}
        >
          Dompet
        </button>
        <button
          type="button"
          data-testid="tabungan-subnav-kartu"
          onClick={() => navigateArtha("/kartu/")}
          className={tabClass(activeTab === "kartu")}
        >
          Kartu Saya
        </button>
      </nav>
    </div>
  );
}
