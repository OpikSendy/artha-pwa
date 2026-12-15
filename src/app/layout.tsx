import type { Metadata, Viewport } from "next";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/700.css";
import "./globals.css";
import { ServiceWorkerRegister } from "@/components/pwa/ServiceWorkerRegister";
import { Home, Wallet, Plus, History, FolderArchive } from "lucide-react";

export const metadata: Metadata = {
  title: "ARTHA - Kelola Keuangan Pribadi",
  description: "Aplikasi pencatatan keuangan pribadi dan kantong tabungan offline.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "ARTHA",
    statusBarStyle: "default",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#F7F3EC",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full bg-[#F7F3EC] text-[#1F1915]">
        <ServiceWorkerRegister />
        <div className="mx-auto flex min-h-dvh max-w-[430px] flex-col">
          <main className="safe-top flex-1 px-4 pb-28">{children}</main>

          <nav
            aria-label="Navigasi utama"
            data-testid="bottom-nav"
            className="safe-bottom fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[430px] border-t border-[#E2D7C5] bg-[#FFFDF9]/95 backdrop-blur-sm shadow-[0_-4px_16px_rgba(31,25,21,0.05)]"
          >
            <div className="grid h-16 grid-cols-5 items-center px-2">
              <a
                href="#beranda"
                data-testid="nav-beranda"
                className="flex min-h-11 flex-col items-center justify-center gap-1 text-[#8C6223]"
              >
                <Home className="size-[18px]" strokeWidth={1.65} aria-hidden="true" />
                <span className="text-[11px] font-semibold">Beranda</span>
              </a>

              <a
                href="#kantong"
                data-testid="nav-kantong"
                className="flex min-h-11 flex-col items-center justify-center gap-1 text-[#75685C]"
              >
                <Wallet className="size-[18px]" strokeWidth={1.65} aria-hidden="true" />
                <span className="text-[11px] font-medium">Kantong</span>
              </a>

              <div className="flex items-center justify-center">
                <button
                  type="button"
                  data-testid="center-fab-btn"
                  aria-label="Catat transaksi baru"
                  className="center-fab -mt-7 flex size-14 items-center justify-center rounded-full text-[#E7C37A] transition-transform duration-150 active:scale-95"
                >
                  <Plus className="size-6" strokeWidth={2.2} aria-hidden="true" />
                </button>
              </div>

              <a
                href="#riwayat"
                data-testid="nav-riwayat"
                className="flex min-h-11 flex-col items-center justify-center gap-1 text-[#75685C]"
              >
                <History className="size-[18px]" strokeWidth={1.65} aria-hidden="true" />
                <span className="text-[11px] font-medium">Riwayat</span>
              </a>

              <a
                href="#pengaturan"
                data-testid="nav-pengaturan"
                className="flex min-h-11 flex-col items-center justify-center gap-1 text-[#75685C]"
              >
                <FolderArchive className="size-[18px]" strokeWidth={1.65} aria-hidden="true" />
                <span className="text-[11px] font-medium">Data</span>
              </a>
            </div>
          </nav>
        </div>
      </body>
    </html>
  );
}
