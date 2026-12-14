# 02 — Technical Requirement Document (TRD): ARTHA

## 1. Tech Stack & Rationale
Dipilih khusus untuk memenuhi constraint **iPhone X (iOS 16.x.x)**, **No Developer Mode**, dan **100% Offline Local-First**:

| Layer | Teknologi | Alasan Teknis |
| :--- | :--- | :--- |
| **Framework** | **Next.js 16** (`output: 'export'`, App Router, React 19) | Menghasilkan static bundle yang cepat, modern, dan dapat di-host gratis (Vercel / Cloudflare Pages / GitHub Pages) tanpa backend server. |
| **Runtime & Package Manager** | **Bun** | Instalasi dependensi dan build pipeline jauh lebih cepat. |
| **Language** | **TypeScript** (strict mode) | Mencegah bug kalkulasi finansial dan skema transaksi. |
| **Styling** | **Tailwind CSS** + `lucide-react` | Ringan, konsisten, mendukung utility `tabular-nums` dan CSS `env(safe-area-inset-*)`. |
| **Local Database** | **IndexedDB** via **Dexie.js** | Penyimpanan terstruktur di browser/PWA iOS dengan kapasitas besar, mendukung indexing query per bulan (`yearMonth`) dan migrasi skema versi. |
| **Offline Engine** | **Service Worker** (`@serwist/next` atau `workbox-precaching` pada static export) | Melakukan precache seluruh aset HTML, JS, CSS, font, dan ikon agar aplikasi berjalan penuh tanpa internet. |

---

## 2. System Architecture (Local-First PWA)
Aplikasi tidak bergantung pada REST API maupun database cloud. Seluruh alur baca/tulis terjadi secara lokal di perangkat iPhone X:

```mermaid
flowchart TB
    User["Pengguna (iPhone X - iOS 16 Standalone PWA)"]
    UI["Next.js 16 Static UI + Center FAB"]
    SW["Service Worker (Offline Asset Cache)"]
    Service["Local Finance Service Layer (TypeScript)"]
    DB[("IndexedDB via Dexie.js")]
    Files["iOS Files App (Export/Import .json & .csv)"]

    User -->|"Tap & Input"| UI
    UI <-->|"Precached Assets"| SW
    UI <-->|"CRUD & Aggregations"| Service
    Service <-->|"Transactions & Pockets"| DB
    Service <-->|"Manual Backup / Restore"| Files
```

---

## 3. Strategi PWA Khusus iOS 16 (iPhone X)

### A. Standalone & Safe Area Configuration
1. **Meta Tags wajib di `layout.tsx`**:
   - `apple-mobile-web-app-capable: "yes"` -> Menghilangkan address bar Safari saat dibuka dari Home Screen.
   - `apple-mobile-web-app-status-bar-style: "default"` atau `"black-translucent"`.
   - `viewport: "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"` -> Mencegah auto-zoom Safari saat tap input nominal dan membuka area hingga ke tepi notch.
2. **CSS Safe Area Insets**:
   - Header atas: `padding-top: env(safe-area-inset-top)` agar tidak tertutup notch iPhone X.
   - Bottom Navigation + Center FAB: `padding-bottom: env(safe-area-inset-bottom)` agar tidak bertabrakan dengan Home Indicator bar.

### B. Mitigasi Risiko Storage Eviction di Safari/iOS 16
Pada iOS/WebKit, jika storage HP kritis atau PWA tidak dibuka dalam waktu sangat lama, sistem berpotensi membersihkan cache/IndexedDB.
- **Mitigasi 1**: Memanggil `navigator.storage?.persist?.()` saat inisialisasi jika didukung WebKit.
- **Mitigasi 2 (Wajib)**: Menyediakan fitur **1-Tap Backup (`.json`)** di menu Pengaturan & Quick Action yang memicu *Share Sheet / Download* ke aplikasi **Files** (iCloud Drive / On My iPhone), serta indikator pengingat tanggal backup terakhir.

---

## 4. Navigasi & Arsitektur UI (Bottom Bar + Center FAB)

```text
+-------------------------------------------------------+
|  [Beranda]   [Kantong]   ( + FAB )   [Riwayat]  [Data] |
+-------------------------------------------------------+
```

- **Center FAB (`+`)**: Posisi menonjol di tengah dengan gradasi *Dark Walnut & Gold Ring*, selalu dapat diakses satu tangan (thumb-zone iPhone X).
- **Quick Action Sheet (Saat FAB ditekan)**:
  - `Pengeluaran` (ikon panah keluar merah/terakota)
  - `Pemasukan` (ikon panah masuk hijau zamrud)
  - `Pindah Kantong` (ikon transfer dua arah emas)
  - `Utang / Piutang` (ikon catatan waktu/tagihan)

---

## 5. Folder Structure Specification (`artha-pwa/`)
Menggunakan pendekatan *Feature-First* yang bersih dan mudah dirawat:

```text
artha-pwa/
├── public/
│   ├── manifest.webmanifest
│   ├── icons/                  # icon-192.png, icon-512.png, apple-touch-icon.png
│   └── sw.js                   # Generated Service Worker
├── src/
│   ├── app/
│   │   ├── layout.tsx          # Root layout, viewport-fit=cover, BottomNav + FAB
│   │   ├── page.tsx            # Tab 1: Beranda (Hero Card + Card Tiap Bulan)
│   │   ├── kantong/page.tsx    # Tab 2: Kantong Tabungan & Target
│   │   ├── riwayat/page.tsx    # Tab 3: Riwayat Transaksi & Filter
│   │   └── pengaturan/page.tsx # Tab 4: Backup/Restore JSON, CSV, PIN Lock
│   ├── components/
│   │   ├── ui/                 # BottomSheet, Card, ProgressBar, NumericKeypad
│   │   ├── navigation/         # BottomNav, CenterFab, QuickActionSheet
│   │   ├── dashboard/          # HeroBalanceCard, MonthlyCardList, MonthlyDetailSheet
│   │   ├── pockets/            # PocketCard, CreatePocketSheet, TransferPocketSheet
│   │   └── transactions/       # TransactionFormSheet, DebtFormSheet, TransactionList
│   ├── db/
│   │   ├── dexie.ts            # Skema Dexie.js & definisi tabel IndexedDB
│   │   └── seed.ts             # Default kantong awal (Dana Darurat, Operasional)
│   ├── services/
│   │   ├── finance.service.ts  # Kalkulasi saldo, agregasi bulanan, mutasi kantong
│   │   ├── debt.service.ts     # Logika utang/piutang & pelunasan
│   │   └── backup.service.ts   # Export/Import JSON & Export CSV
│   └── utils/
│       ├── currency.ts         # Format Rupiah & parser input angka
│       └── date.ts             # Helper yearMonth (YYYY-MM) & label tanggal lokal
├── next.config.ts              # output: 'export', images: { unoptimized: true }
└── package.json
```

---

## 6. Deployment Strategy
1. Jalankan `bun run build` untuk menghasilkan folder statis `out/`.
2. Deploy sekali ke **Vercel** / **Cloudflare Pages** / **GitHub Pages** (HTTPS wajib agar Service Worker aktif di iOS Safari).
3. Buka URL di Safari iPhone X -> **Share** -> **Add to Home Screen**.
4. Setelah dibuka sekali, aplikasi siap dipakai **selamanya secara offline**.
