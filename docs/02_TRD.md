# 02 — Technical Requirement Document (TRD): ARTHA (v1.1)

## 1. Tech Stack (Tetap Ringan & 100% Offline)
- **Framework**: **Next.js 16** (`output: "export"`, `trailingSlash: true`, App Router, React 19)
- **Runtime & Package Manager**: **Bun**
- **Language**: **TypeScript** (strict)
- **Styling**: **Tailwind CSS v4** + `lucide-react` + local fonts (`@fontsource/plus-jakarta-sans`, `@fontsource/cormorant-garamond`)
- **Local Database**: **IndexedDB** via **Dexie.js v4** (skema `version(2)` dengan migrasi otomatis dari `version(1)`)
- **Offline Engine**: Auto-generated Service Worker (`scripts/generate-sw.ts` -> `out/sw.js`)

---

## 2. System Architecture (v1.1)

```mermaid
flowchart TB
    User["Pengguna (iPhone X - iOS 16 Standalone PWA)"]
    Nav["5-Slot Bottom Dock + 8-Menu Quick Hub"]
    UI["Next.js 16 Static Routes + Catat Transaksi v1.1"]
    SW["Service Worker (Precache 100% Routes & Fonts)"]
    Services["Finance, Debt, Budget, Report & Backup Services"]
    DB[("IndexedDB Dexie v2: pockets, transactions, debts, budgets, settings")]
    Files["iOS Files App (.json v1/v2 & .csv)"]

    User --> Nav --> UI
    UI <--> SW
    UI <--> Services
    Services <--> DB
    Services <--> Files
```

---

## 3. Strategi Migrasi Data v1 -> v2 (Zero Data Loss)
Pengguna yang sudah memiliki data pada Dexie `version(1)` tidak boleh kehilangan data saat aplikasi diperbarui ke v1.1:
- Pada `ArthaLocalDB`, `this.version(2).stores(...)` menambahkan index `kind` pada tabel `pockets` dan tabel baru `budgets`.
- Fungsi `.upgrade(tx => ...)` otomatis mengisi `kind: "SAVINGS"` atau `"WALLET"` pada data `pockets` lama (`pocket-operasional` -> `"WALLET"`, lainnya -> `"SAVINGS"`), serta menambahkan dompet default opsional hanya saat database baru pertama kali dibuat.

---

## 4. Navigasi & Routing Statis (v1.1)
Untuk menjamin 0 error 404 pada static export & Service Worker offline, seluruh perpindahan halaman antar route memakai anchor `<a href="/route/">` (dengan `trailingSlash: true`):

| Route | Nama Halaman | Fungsi Utama |
| :--- | :--- | :--- |
| `/` | **Beranda** | Hero Saldo, 8-Menu Quick Hub, Preview 2 Kartu Bulanan, Riwayat Terakhir |
| `/bulanan/` | **Sisa Uang Tiap Bulan** | Dropdown tahun `2026 ▾`, Featured Walnut (Bulan Aktif), Kartu Terang (Bulan Lalu) |
| `/kantong/` | **Tabungan & Kantong** | Switcher `Tabungan` / `Dompet`, target progres, buat/edit kantong |
| `/dompet/` | **Dompet & E-Wallet** | Saldo Rekening, Tunai, ShopeePay, GoPay, OVO, DANA + Top Up |
| `/anggaran/` | **Anggaran** | Batas pengeluaran bulanan per kategori & alert > 85% |
| `/tagihan/` | **Tagihan & Utang** | Utang, Piutang, dan cicilan/pelunasan |
| `/laporan/` | **Laporan** | Komposisi pengeluaran per kategori, Savings Rate %, akses ke Riwayat |
| `/riwayat/` | **Riwayat Transaksi** | Filter tipe & bulan (`Desember ▾`), Edit & Hapus transaksi |
| `/pengaturan/` | **Akun & Data** | Cadangan `.json` (v1/v2), Ekspor `.csv`, panduan Add to Home Screen |

---

## 5. Folder Structure Specification (v1.1)

```text
artha-pwa/
├── DESIGN.md
├── docs/
├── public/
├── scripts/generate-sw.ts
└── src/
    ├── app/
    │   ├── layout.tsx
    │   ├── page.tsx                  # Beranda v1.1
    │   ├── bulanan/page.tsx          # Halaman penuh Sisa Uang Tiap Bulan
    │   ├── kantong/page.tsx          # Kantong Tabungan
    │   ├── dompet/page.tsx           # Dompet & E-Wallet
    │   ├── anggaran/page.tsx         # Anggaran per Kategori
    │   ├── tagihan/page.tsx          # Tagihan & Utang/Piutang
    │   ├── laporan/page.tsx          # Ringkasan Laporan & Rasio
    │   ├── riwayat/page.tsx          # Riwayat Transaksi + Filter Bulan + Edit
    │   └── pengaturan/page.tsx       # Akun, Backup & Restore
    ├── components/
    │   ├── ui/                       # BottomSheet
    │   ├── navigation/               # AppShell (5-slot Dock + Center FAB)
    │   ├── dashboard/                # QuickHubGrid, MonthlyPreviewRow, MonthlyDetailSheet
    │   ├── transactions/             # TransactionFormSheet v1.1 (Medali Emas 3x2 + Edit), TransferFlowSheet, DebtFormSheet
    │   └── pockets/                  # PocketCard, WalletTopUpCard
    ├── db/
    │   ├── dexie.ts                  # Dexie v2 schema & upgrade hook
    │   └── seed.ts                   # Default pockets & wallets seed
    ├── services/
    │   ├── finance.service.ts        # CRUD, updateTransaction, Transfer, MonthlySummary
    │   ├── debt.service.ts           # Utang/Piutang & Cicilan
    │   ├── budget.service.ts         # Anggaran kategori & status pemakaian
    │   └── backup.service.ts         # Export/Restore JSON (v1 & v2) & CSV
    └── utils/
        ├── currency.ts
        └── date.ts
```
