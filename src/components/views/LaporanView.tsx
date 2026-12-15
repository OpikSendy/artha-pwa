"use client";

import { navigateArtha } from "@/lib/navigation";
import { ChevronRight } from "lucide-react";

export function LaporanView() {
  return (
    <div className="space-y-4 pt-2">
      <header>
        <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#1F1915]">
          Laporan Keuangan
        </h1>
        <p className="text-xs font-medium text-[#574C43]">
          Ringkasan kategori &amp; Savings Rate (Milestone 6D)
        </p>
      </header>

      <div className="grid gap-3">
        <button
          type="button"
          onClick={() => navigateArtha("/riwayat/")}
          className="flex min-h-14 items-center justify-between rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] px-4 text-left"
        >
          <span className="text-sm font-bold text-[#1F1915]">Buka Riwayat Transaksi</span>
          <ChevronRight className="size-4 text-[#8C6223]" strokeWidth={2} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => navigateArtha("/bulanan/")}
          className="flex min-h-14 items-center justify-between rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] px-4 text-left"
        >
          <span className="text-sm font-bold text-[#1F1915]">Buka Sisa Uang Tiap Bulan</span>
          <ChevronRight className="size-4 text-[#8C6223]" strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
