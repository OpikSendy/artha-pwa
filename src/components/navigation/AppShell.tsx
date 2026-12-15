"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  Home,
  Wallet,
  Plus,
  History,
  FolderArchive,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowLeftRight,
  Clock,
} from "lucide-react";
import { ensureInitialSeed } from "@/db/seed";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { TransactionFormSheet } from "@/components/transactions/TransactionFormSheet";
import { DebtFormSheet } from "@/components/transactions/DebtFormSheet";

type ActiveSheet =
  | null
  | "menu"
  | "EXPENSE"
  | "INCOME"
  | "TRANSFER"
  | "DEBT";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);

  useEffect(() => {
    ensureInitialSeed().catch(() => undefined);
  }, []);

  const isSheetOpen = activeSheet !== null;

  const navItemClass = (href: string) => {
    const normalized = pathname.endsWith("/") && pathname.length > 1 ? pathname.slice(0, -1) : pathname;
    const target = href.endsWith("/") && href.length > 1 ? href.slice(0, -1) : href;
    const active = normalized === target;
    return `flex min-h-11 flex-col items-center justify-center gap-1 transition-colors ${
      active ? "text-[#8C6223] font-semibold" : "text-[#75685C] font-medium"
    }`;
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-[430px] flex-col">
      <main className="safe-top flex-1 px-4 pb-28">{children}</main>

      <nav
        aria-label="Navigasi utama"
        data-testid="bottom-nav"
        className="safe-bottom fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[430px] border-t border-[#E2D7C5] bg-[#FFFDF9]/95 backdrop-blur-sm shadow-[0_-4px_16px_rgba(31,25,21,0.05)]"
      >
        <div className="grid h-16 grid-cols-5 items-center px-2">
          <a href="/" data-testid="nav-beranda" className={navItemClass("/")}>
            <Home className="size-[18px]" strokeWidth={1.65} aria-hidden="true" />
            <span className="text-[11px]">Beranda</span>
          </a>

          <a
            href="/kantong/"
            data-testid="nav-kantong"
            className={navItemClass("/kantong")}
          >
            <Wallet className="size-[18px]" strokeWidth={1.65} aria-hidden="true" />
            <span className="text-[11px]">Kantong</span>
          </a>

          <div className="flex items-center justify-center">
            <button
              type="button"
              data-testid="center-fab-btn"
              aria-label={isSheetOpen ? "Tutup menu catat cepat" : "Catat transaksi baru"}
              aria-expanded={isSheetOpen}
              onClick={() => setActiveSheet((prev) => (prev ? null : "menu"))}
              className="center-fab -mt-7 flex size-14 items-center justify-center rounded-full text-[#E7C37A] transition-transform duration-150 active:scale-95"
            >
              <Plus
                className={`size-6 transition-transform duration-200 ${
                  isSheetOpen ? "rotate-45" : "rotate-0"
                }`}
                strokeWidth={2.2}
                aria-hidden="true"
              />
            </button>
          </div>

          <a
            href="/riwayat/"
            data-testid="nav-riwayat"
            className={navItemClass("/riwayat")}
          >
            <History className="size-[18px]" strokeWidth={1.65} aria-hidden="true" />
            <span className="text-[11px]">Riwayat</span>
          </a>

          <a
            href="/pengaturan/"
            data-testid="nav-pengaturan"
            className={navItemClass("/pengaturan")}
          >
            <FolderArchive className="size-[18px]" strokeWidth={1.65} aria-hidden="true" />
            <span className="text-[11px]">Data</span>
          </a>
        </div>
      </nav>

      <BottomSheet
        open={activeSheet === "menu"}
        onClose={() => setActiveSheet(null)}
        title="Catat Cepat"
        subtitle="Pilih jenis pencatatan keuangan"
        testId="quick-action-sheet"
      >
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            data-testid="fab-action-expense"
            onClick={() => setActiveSheet("EXPENSE")}
            className="flex min-h-[82px] flex-col items-start justify-between rounded-2xl border border-[#E2D7C5] bg-[#F7F3EC] p-3.5 text-left transition-transform active:scale-[0.98]"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#F8EAE8] text-[#9E3329]">
              <ArrowUpRight className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-[#1F1915]">Pengeluaran</p>
              <p className="text-[11px] font-medium text-[#574C43]">Belanja, makan, tagihan</p>
            </div>
          </button>

          <button
            type="button"
            data-testid="fab-action-income"
            onClick={() => setActiveSheet("INCOME")}
            className="flex min-h-[82px] flex-col items-start justify-between rounded-2xl border border-[#E2D7C5] bg-[#F7F3EC] p-3.5 text-left transition-transform active:scale-[0.98]"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#E6F2EB] text-[#1E6B43]">
              <ArrowDownLeft className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-[#1F1915]">Pemasukan</p>
              <p className="text-[11px] font-medium text-[#574C43]">Gaji, bonus, proyek</p>
            </div>
          </button>

          <button
            type="button"
            data-testid="fab-action-transfer"
            onClick={() => setActiveSheet("TRANSFER")}
            className="flex min-h-[82px] flex-col items-start justify-between rounded-2xl border border-[#E2D7C5] bg-[#F7F3EC] p-3.5 text-left transition-transform active:scale-[0.98]"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#EFE8DC] text-[#8C6223]">
              <ArrowLeftRight className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-[#1F1915]">Pindah Kantong</p>
              <p className="text-[11px] font-medium text-[#574C43]">Pisahkan ke tabungan</p>
            </div>
          </button>

          <button
            type="button"
            data-testid="fab-action-debt"
            onClick={() => setActiveSheet("DEBT")}
            className="flex min-h-[82px] flex-col items-start justify-between rounded-2xl border border-[#E2D7C5] bg-[#F7F3EC] p-3.5 text-left transition-transform active:scale-[0.98]"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#EFE8DC] text-[#574C43]">
              <Clock className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-[#1F1915]">Utang / Piutang</p>
              <p className="text-[11px] font-medium text-[#574C43]">Catat pinjaman & tempo</p>
            </div>
          </button>
        </div>
      </BottomSheet>

      <TransactionFormSheet
        mode={
          activeSheet === "EXPENSE" ||
          activeSheet === "INCOME" ||
          activeSheet === "TRANSFER"
            ? activeSheet
            : null
        }
        onClose={() => setActiveSheet(null)}
        onBack={() => setActiveSheet("menu")}
      />

      <DebtFormSheet
        open={activeSheet === "DEBT"}
        onClose={() => setActiveSheet(null)}
        onBack={() => setActiveSheet("menu")}
      />
    </div>
  );
}
