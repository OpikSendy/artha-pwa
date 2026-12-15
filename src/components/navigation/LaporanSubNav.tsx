"use client";

import { navigateArtha } from "@/lib/navigation";

export type LaporanRoute =
  | "/laporan"
  | "/bulanan"
  | "/anggaran"
  | "/tagihan"
  | "/riwayat";

const SUB_TABS: { route: LaporanRoute; label: string; href: string }[] = [
  { route: "/laporan", label: "Ringkasan", href: "/laporan/" },
  { route: "/bulanan", label: "Bulanan", href: "/bulanan/" },
  { route: "/anggaran", label: "Anggaran", href: "/anggaran/" },
  { route: "/tagihan", label: "Tagihan", href: "/tagihan/" },
  { route: "/riwayat", label: "Riwayat", href: "/riwayat/" },
];

export function LaporanSubNav({ active }: { active: LaporanRoute }) {
  return (
    <nav
      aria-label="Sub navigasi laporan"
      data-testid="laporan-subnav-bar"
      className="-mx-4 flex gap-2 overflow-x-auto px-4 py-2"
    >
      {SUB_TABS.map((tab) => {
        const isActive = tab.route === active;
        return (
          <button
            key={tab.route}
            type="button"
            data-testid={`laporan-tab-${tab.route.slice(1)}`}
            onClick={() => navigateArtha(tab.href)}
            className={`min-h-11 shrink-0 rounded-full border px-4 text-xs font-bold transition-colors ${
              isActive
                ? "border-[#3B2516] bg-[#3B2516] text-[#FFFDF9]"
                : "border-[#E2D7C5] bg-[#FFFDF9] text-[#574C43]"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}
