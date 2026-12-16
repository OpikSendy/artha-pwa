"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { QueryClientProvider } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import {
  IconNavAkun,
  IconNavBeranda,
  IconNavLaporan,
  IconNavTabungan,
} from "@/components/ui/ArthaIcons";
import { ensureInitialSeed } from "@/db/seed";
import type { Transaction, UserProfile } from "@/db/dexie";
import { getAuthState } from "@/services/auth.service";
import { invalidateArthaQueries, queryClient } from "@/lib/query";
import { navigateArtha, normalizeArthaPath } from "@/lib/navigation";
import {
  TransactionFormSheet,
  type SheetMode,
} from "@/components/transactions/TransactionFormSheet";
import { TransferFlowSheet } from "@/components/transactions/TransferFlowSheet";
import { DebtFormSheet } from "@/components/transactions/DebtFormSheet";
import { HomeView } from "@/components/views/HomeView";
import { BulananView } from "@/components/views/BulananView";
import { KantongView } from "@/components/views/KantongView";
import { DompetView } from "@/components/views/DompetView";
import { KartuView } from "@/components/views/KartuView";
import { RiwayatView } from "@/components/views/RiwayatView";
import { PengaturanView } from "@/components/views/PengaturanView";
import { AnggaranView } from "@/components/views/AnggaranView";
import { TagihanView } from "@/components/views/TagihanView";
import { LaporanView } from "@/components/views/LaporanView";
import { SplashScreen } from "@/components/auth/SplashScreen";
import { OnboardingView } from "@/components/auth/OnboardingView";
import { LoginView } from "@/components/auth/LoginView";
import { PinUnlockView } from "@/components/auth/PinUnlockView";
import { RegisterWizardView } from "@/components/auth/RegisterWizardView";

export interface SheetContextConfig {
  mode: Exclude<SheetMode, null>;
  showModeSwitcher?: boolean;
  allowedModes?: Exclude<SheetMode, null>[];
  lockedSourcePocketId?: string | null;
  lockedTargetPocketId?: string | null;
  transferKind?: "GENERAL" | "FILL_SAVINGS" | "WITHDRAW_SAVINGS" | "TOP_UP_WALLET";
  sheetTitle?: string;
}

export function openArthaSheet(mode: Exclude<SheetMode, null>) {
  window.dispatchEvent(
    new CustomEvent("artha:open-sheet", {
      detail: { mode, showModeSwitcher: false } satisfies SheetContextConfig,
    })
  );
}

export function openArthaContextSheet(config: SheetContextConfig) {
  window.dispatchEvent(new CustomEvent("artha:open-sheet", { detail: config }));
}

export function openArthaEditTx(tx: Transaction) {
  window.dispatchEvent(new CustomEvent("artha:open-sheet", { detail: { editTx: tx } }));
}

export function openArthaTransferTo(targetId: string, title?: string) {
  window.dispatchEvent(
    new CustomEvent("artha:open-sheet", {
      detail: {
        mode: "TRANSFER",
        showModeSwitcher: false,
        transferKind: "FILL_SAVINGS",
        lockedTargetPocketId: targetId,
        sheetTitle: title,
      } satisfies SheetContextConfig,
    })
  );
}

export function refreshArthaAuth() {
  window.dispatchEvent(new CustomEvent("artha:auth-changed"));
}

type GateStage = "splash" | "onboarding" | "login" | "pin" | "register" | "app";

export function AppShell({ children }: { children: ReactNode }) {
  const initialPathname = usePathname();
  const [currentRoute, setCurrentRoute] = useState(() =>
    normalizeArthaPath(initialPathname || "/")
  );
  const [riwayatFilter, setRiwayatFilter] = useState<string | undefined>(undefined);
  const [activeSheet, setActiveSheet] = useState<SheetMode>(null);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [sheetConfig, setSheetConfig] = useState<Omit<SheetContextConfig, "mode">>({
    showModeSwitcher: true,
  });

  const [gateStage, setGateStage] = useState<GateStage>("splash");
  const [profile, setProfile] = useState<UserProfile | null>(null);

  async function evaluateAuthGate(isBoot = false) {
    const startMs = Date.now();
    await ensureInitialSeed().catch(() => undefined);
    const state = await getAuthState();
    setProfile(state.profile);

    if (isBoot) {
      const elapsed = Date.now() - startMs;
      if (elapsed < 900) {
        await new Promise((r) => setTimeout(r, 900 - elapsed));
      }
    }

    if (!state.profile) {
      setGateStage(state.onboardingSeen ? "login" : "onboarding");
    } else if (!state.sessionUnlocked) {
      setGateStage(state.profile.pinHash ? "pin" : "login");
    } else {
      setGateStage("app");
    }
    await invalidateArthaQueries();
  }

  useEffect(() => {
    evaluateAuthGate(true).catch(() => setGateStage("onboarding"));

    const syncFromLocation = () => {
      setCurrentRoute(normalizeArthaPath(window.location.pathname));
      const params = new URLSearchParams(window.location.search);
      setRiwayatFilter(params.get("filter") ?? undefined);
    };

    const handleNavigate = (e: Event) => {
      const custom = e as CustomEvent<string>;
      const path = custom.detail || "/";
      setCurrentRoute(normalizeArthaPath(path));
      const queryPart = path.split("?")[1] ?? "";
      const params = new URLSearchParams(queryPart);
      setRiwayatFilter(params.get("filter") ?? undefined);
    };

    const handleOpenSheet = (e: Event) => {
      const custom = e as CustomEvent<
        Partial<SheetContextConfig> & { editTx?: Transaction; targetId?: string }
      >;
      const detail = custom.detail;
      if (detail?.editTx) {
        setEditingTx(detail.editTx);
        setSheetConfig({ showModeSwitcher: false });
        setActiveSheet(detail.editTx.type === "INCOME" ? "INCOME" : "EXPENSE");
      } else if (detail?.mode) {
        setEditingTx(null);
        setSheetConfig({
          showModeSwitcher: detail.showModeSwitcher ?? false,
          allowedModes: detail.allowedModes,
          lockedSourcePocketId: detail.lockedSourcePocketId ?? null,
          lockedTargetPocketId: detail.lockedTargetPocketId ?? detail.targetId ?? null,
          transferKind: detail.transferKind ?? "GENERAL",
          sheetTitle: detail.sheetTitle,
        });
        setActiveSheet(detail.mode);
      }
    };

    const handleAuthChanged = () => {
      evaluateAuthGate(false).catch(() => undefined);
    };

    syncFromLocation();
    window.addEventListener("popstate", syncFromLocation);
    window.addEventListener("artha:navigate", handleNavigate);
    window.addEventListener("artha:open-sheet", handleOpenSheet);
    window.addEventListener("artha:auth-changed", handleAuthChanged);

    return () => {
      window.removeEventListener("popstate", syncFromLocation);
      window.removeEventListener("artha:navigate", handleNavigate);
      window.removeEventListener("artha:open-sheet", handleOpenSheet);
      window.removeEventListener("artha:auth-changed", handleAuthChanged);
    };
  }, []);

  const isSheetOpen = activeSheet !== null;
  const isGroupActive = (routes: string[]) => routes.includes(currentRoute);

  const navClass = (active: boolean) =>
    `flex min-h-11 flex-col items-center justify-center gap-1 transition-colors ${
      active ? "text-[#8C6223] font-semibold" : "text-[#75685C] font-medium"
    }`;

  function renderView() {
    switch (currentRoute) {
      case "/bulanan":
        return <BulananView />;
      case "/kantong":
        return <KantongView />;
      case "/dompet":
        return <DompetView />;
      case "/kartu":
        return <KartuView />;
      case "/anggaran":
        return <AnggaranView />;
      case "/tagihan":
        return <TagihanView />;
      case "/laporan":
        return <LaporanView />;
      case "/riwayat":
        return <RiwayatView initialFilter={riwayatFilter} />;
      case "/pengaturan":
        return <PengaturanView />;
      case "/":
      default:
        return <HomeView />;
    }
  }

  return (
    <QueryClientProvider client={queryClient}>
      {gateStage === "splash" ? (
        <SplashScreen />
      ) : gateStage === "onboarding" ? (
        <OnboardingView
          onRegister={() => setGateStage("register")}
          onLogin={() => setGateStage("login")}
        />
      ) : gateStage === "pin" && profile ? (
        <PinUnlockView
          fullName={profile.fullName}
          onSuccess={() => {
            navigateArtha("/");
            evaluateAuthGate(false);
          }}
          onSwitchToPassword={() => setGateStage("login")}
        />
      ) : gateStage === "login" ? (
        <LoginView
          onGotoRegister={() => setGateStage("register")}
          onSuccess={() => {
            navigateArtha("/");
            evaluateAuthGate(false);
          }}
        />
      ) : gateStage === "register" ? (
        <RegisterWizardView
          onBackToLogin={() => setGateStage("login")}
          onSuccess={() => {
            navigateArtha("/");
            evaluateAuthGate(false);
          }}
        />
      ) : (
        <div className="mx-auto flex min-h-dvh max-w-[430px] flex-col" data-user-name={profile?.fullName ?? ""}>
          <main className="safe-top flex-1 px-4 pb-28">
            {renderView()}
            <div className="sr-only">{children}</div>
          </main>

          <nav
            aria-label="Navigasi utama"
            data-testid="bottom-nav"
            className="safe-bottom fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[430px] border-t border-[#E2D7C5] bg-[#FFFDF9]/95 backdrop-blur-sm shadow-[0_-4px_16px_rgba(31,25,21,0.05)]"
          >
            <div className="grid h-16 grid-cols-5 items-center px-2">
              <button
                type="button"
                data-testid="nav-beranda"
                onClick={() => navigateArtha("/")}
                className={navClass(isGroupActive(["/"]))}
              >
                <IconNavBeranda size={20} active={isGroupActive(["/"])} />
                <span className="text-[11px]">Beranda</span>
              </button>

              <button
                type="button"
                data-testid="nav-tabungan"
                onClick={() => navigateArtha("/kantong/")}
                className={navClass(isGroupActive(["/kantong", "/dompet", "/kartu"]))}
              >
                <IconNavTabungan size={20} active={isGroupActive(["/kantong", "/dompet"])} />
                <span className="text-[11px]">Tabungan</span>
              </button>

              <div className="flex items-center justify-center">
                <button
                  type="button"
                  data-testid="center-fab-btn"
                  aria-label={isSheetOpen ? "Tutup catat transaksi" : "Catat transaksi baru"}
                  aria-expanded={isSheetOpen}
                  onClick={() => {
                    setEditingTx(null);
                    setSheetConfig({
                      showModeSwitcher: true,
                      allowedModes: ["EXPENSE", "INCOME", "TRANSFER", "DEBT"],
                      transferKind: "GENERAL",
                    });
                    setActiveSheet((prev) => (prev ? null : "EXPENSE"));
                  }}
                  className="center-fab -mt-7 flex size-14 items-center justify-center rounded-full text-[#E7C37A] ring-4 ring-[#FFFDF9] transition-transform duration-150 active:scale-95"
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

              <button
                type="button"
                data-testid="nav-laporan"
                onClick={() => navigateArtha("/laporan/")}
                className={navClass(
                  isGroupActive(["/laporan", "/riwayat", "/bulanan", "/anggaran", "/tagihan"])
                )}
              >
                <IconNavLaporan
                  size={20}
                  active={isGroupActive(["/laporan", "/riwayat", "/bulanan", "/anggaran", "/tagihan"])}
                />
                <span className="text-[11px]">Laporan</span>
              </button>

              <button
                type="button"
                data-testid="nav-akun"
                onClick={() => navigateArtha("/pengaturan/")}
                className={navClass(isGroupActive(["/pengaturan"]))}
              >
                <IconNavAkun size={20} active={isGroupActive(["/pengaturan"])} />
                <span className="text-[11px]">Akun</span>
              </button>
            </div>
          </nav>

          <TransactionFormSheet
            mode={activeSheet === "EXPENSE" || activeSheet === "INCOME" ? activeSheet : null}
            editingTx={editingTx}
            showModeSwitcher={sheetConfig.showModeSwitcher}
            allowedModes={sheetConfig.allowedModes}
            lockedPocketId={sheetConfig.lockedSourcePocketId}
            sheetTitle={sheetConfig.sheetTitle}
            onClose={() => {
              setActiveSheet(null);
              setEditingTx(null);
              setSheetConfig({ showModeSwitcher: true });
            }}
            onSwitchMode={(next) => {
              setEditingTx(null);
              setActiveSheet(next);
            }}
          />

          <TransferFlowSheet
            open={activeSheet === "TRANSFER"}
            initialTargetId={sheetConfig.lockedTargetPocketId}
            lockedSourcePocketId={sheetConfig.lockedSourcePocketId}
            lockedTargetPocketId={sheetConfig.lockedTargetPocketId}
            transferKind={sheetConfig.transferKind}
            showModeSwitcher={sheetConfig.showModeSwitcher}
            sheetTitle={sheetConfig.sheetTitle}
            onClose={() => {
              setActiveSheet(null);
              setSheetConfig({ showModeSwitcher: true });
            }}
            onSwitchMode={(next) => {
              setSheetConfig({ showModeSwitcher: true, transferKind: "GENERAL" });
              setActiveSheet(next);
            }}
          />

          <DebtFormSheet
            open={activeSheet === "DEBT"}
            showModeSwitcher={sheetConfig.showModeSwitcher}
            sheetTitle={sheetConfig.sheetTitle}
            onClose={() => {
              setActiveSheet(null);
              setSheetConfig({ showModeSwitcher: true });
            }}
            onSwitchMode={(next) => setActiveSheet(next)}
          />
        </div>
      )}
    </QueryClientProvider>
  );
}
