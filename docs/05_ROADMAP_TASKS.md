# 05 — Development Roadmap & Execution Checklist: ARTHA

Dokumen ini menjadi panduan eksekusi bertahap (*milestone-by-milestone*) untuk membangun **ARTHA PWA** hingga siap di-install ke Home Screen iPhone X (iOS 16.x.x).

---

## Milestone 1: Project Scaffolding & PWA Offline Shell
- [x] Inisialisasi proyek **Next.js 16** (App Router, TypeScript, Tailwind CSS) menggunakan **Bun**.
- [x] Konfigurasi `next.config.ts` dengan `output: 'export'` dan `images: { unoptimized: true }`.
- [x] Buat `public/manifest.webmanifest` (nama: `ARTHA`, `display: "standalone"`, `theme_color: "#F7F3EC"`, `background_color: "#F7F3EC"`, ikon 192px, 512px, dan `apple-touch-icon.png`).
- [x] Konfigurasi meta tag iOS 16 di `src/app/layout.tsx` (`apple-mobile-web-app-capable`, `viewport-fit=cover`, safe area padding).
- [x] Setup **Service Worker** untuk precache seluruh static asset agar aplikasi terbuka 100% tanpa internet.

## Milestone 2: Local Database & Core Services
- [x] Instal `dexie` dan `dexie-react-hooks`.
- [x] Implementasi `src/db/dexie.ts` (tabel `pockets`, `transactions`, `debts`, `settings`).
- [x] Implementasi `src/db/seed.ts` (kantong awal default saat pertama kali dibuka: *Operasional Harian* & *Dana Darurat*).
- [x] Implementasi `finance.service.ts`, `debt.service.ts`, dan `backup.service.ts` dengan transaksi atomik.
- [x] Buat unit test dengan `bun test` untuk memastikan akurasi saldo, transfer antar kantong, agregasi bulanan, dan restore backup.

## Milestone 3: Design System, Bottom Nav & Center FAB
- [x] Terapkan tema warna **Warm Ivory (`#F7F3EC`) + Dark Walnut (`#3B2618`–`#24160E`) + Warm Gold (`#C9A25D`)** dan font dengan `tabular-nums`.
- [x] Bangun `BottomNav` (4 tab: `Beranda`, `Kantong`, `Riwayat`, `Pengaturan`) dengan **Center FAB (`+`)** di tengah yang menonjol.
- [x] Bangun **Quick Action Sheet** saat Center FAB ditekan:
  - Pengeluaran
  - Pemasukan
  - Pindah Kantong
  - Utang / Piutang
- [x] Bangun **Bottom Sheet Input Nominal** dengan format Rupiah otomatis dan tombol chip cepat (`+50rb`, `+100rb`, `+500rb`).

## Milestone 4: Core Pages (Beranda, Kantong, Riwayat, Pengaturan)
- [x] **Beranda (`/`)**:
  - Hero Card *Dark Walnut* dengan Total Sisa Uang, Total Masuk/Keluar, dan **ikon mata (Privacy Toggle)**.
  - Ringkasan Kantong & Utang/Piutang.
  - **Sisa Uang Tiap Bulan** dengan selector tahun (`< 2026 >`), card per bulan, progress bar, dan *Monthly Detail Sheet* saat card di-tap.
- [x] **Kantong (`/kantong`)**:
  - Total Dana di Kantong, daftar kartu kantong dengan progress bar target, modal buat/edit kantong baru, dan aksi isi/pindah saldo.
- [x] **Riwayat (`/riwayat`)**:
  - Filter chip (`Semua`, `Pemasukan`, `Pengeluaran`, `Pindah Kantong`, `Utang/Piutang`), pengelompokan tanggal harian, serta Hapus transaksi.
  - Sub-view daftar **Utang & Piutang** aktif dengan tombol **Cicil / Lunasi**.
- [x] **Pengaturan (`/pengaturan`)**:
  - Export Backup (`.json`), Restore Backup (`.json`), dan Export CSV.

## Milestone 5: Verification & Deploy ke iPhone X (Ditunda hingga v1.1 selesai)
- [x] Jalankan `bun run build` dan verifikasi static output `out/` tanpa error.
- [x] Uji UI pada viewport **iPhone X (375x812)** via headless browser + verifikasi visual screenshot.
- [x] Uji simulasi **Offline Mode** di DevTools (Service Worker aktif + IndexedDB persisten).
- [ ] Deploy ke Vercel / Cloudflare Pages, lalu buka di Safari iPhone X -> **Add to Home Screen**.

---

## Milestone 6 (v1.1 Upgrade): Database v2, Services & UI/UX Flow

### 6A — Dexie v2 Migration, Edit Transaction & Budget/Report Services
- [x] Upgrade `src/db/dexie.ts` ke `version(2)` (`pockets.kind`: `WALLET` | `SAVINGS`, tabel `budgets`, serta `.upgrade()` otomatis tanpa menghapus data v1).
- [x] Perbarui `src/db/seed.ts` dengan dompet & kantong awal (`Rekening Utama`, `Tunai`, `Dana Darurat`).
- [x] Tambahkan `updateTransaction()` di `finance.service.ts`, buat `budget.service.ts`, dan perbarui `backup.service.ts` ke `schemaVersion: 2` (kompatibel restore v1 & v2).
- [x] Tambah unit test `bun test` untuk edit transaksi, anggaran, dan restore v1->v2.

### 6B — Beranda v1.1, Quick Hub `2x4` & Halaman Bulanan (`/bulanan/`)
- [x] Perbarui `AppShell.tsx` dengan 5-slot Bottom Dock v1.1 (`Beranda`, `Tabungan`, `Center FAB +`, `Laporan`, `Akun`).
- [x] Upgrade Beranda (`/`): Hero Card v1.1 (indikator tren masuk/keluar), **8-Menu Quick Hub (`2x4`)**, **Preview 2 Kartu Bulanan**, dan **Riwayat Terakhir**.
- [x] Bangun `/bulanan/` (`Sisa Uang Tiap Bulan`) dengan Gold Pill `2026 ▾`, kartu Dark Walnut untuk Bulan Aktif, dan kartu Warm Ivory terang untuk bulan-bulan historis.

### 6C — Catat Transaksi v1.1 (Medali Emas 3x2 + Edit) & Alur Dompet/Transfer 3 Langkah
- [x] Upgrade `TransactionFormSheet` ke desain v1.1: Walnut Header, Segmented Switcher (`Pengeluaran`, `Pemasukan`, `Transfer`, `Utang`), kotak putih `Jumlah Uang`, dan Grid `3x2` Medali Kategori Champagne-Gold, plus mode Edit Transaksi.
- [x] Bangun `/dompet/` (Sumber Dana & E-Wallet) dan alur `Transfer / Top Up` 3 langkah bergaya SeaBank.
- [x] Terapkan global No-Scrollbar CSS, `@tanstack/react-query`, serta navigasi SPA No-Reload di `AppShell`.

### 6D — Anggaran, Tagihan, Laporan, Filter Bulan Riwayat & Verifikasi v1.1
- [x] Bangun `/anggaran/` (batas kategori + peringatan >= 85%), `/tagihan/` (utang/piutang/tagihan), dan `/laporan/` (ringkasan kategori & Savings Rate %).
- [x] Perbarui `/riwayat/` dengan **Filter Bulan (`Semua Bulan` / `Desember 2026`)** dan tap item untuk Edit/Hapus.
- [x] Bangun `<ArthaSelect />` custom dropdown dan perbesar padding/gap bar chip horizontal.
- [x] Verifikasi `bun test`, `bun run build`, serta uji end-to-end Playwright seluruh layar v1.1 pada viewport iPhone X (`375x812`).

---

## Milestone 7 (v1.2 Upgrade): Logo Resmi, Splash, Onboarding & Local Auth + Google GIS

### 7A — Optimasi Logo, Dexie v3 & Auth Service + Unit Test
- [x] Proses `public/icons/artha-logo.jpeg` menjadi `artha-emblem.png` (`< 40 KB`) dan perbarui `apple-touch-icon.png`, `icon-192.png`, `icon-512.png` full-bleed tanpa pinggiran putih.
- [x] Upgrade `src/db/dexie.ts` ke `version(3)` dengan tabel `profiles` (`cycleStartDay`, `monthlyTargetRemaining`, `passwordHash`, `pinHash`, `recoveryCode`, `authProvider`).
- [x] Implementasi `src/services/auth.service.ts` (PBKDF2 Web Crypto, `registerLocalAccount`, `loginWithPassword`, `loginWithPin`, `loginWithGoogleProfile`, `resetPasswordWithRecovery`, `lockSession`) serta perbarui `backup.service.ts` ke `schemaVersion: 3` (kompatibel v1/v2/v3).
- [x] Tambah unit test `bun test` untuk hashing PBKDF2, pendaftaran + saldo awal, login sandi/PIN, reset sandi, dan restore v3.

### 7B — Splash Screen & 3-Slide Interactive Onboarding
- [x] Bangun `SplashScreen.tsx` (Walnut penuh + bingkai emas + emblem resmi + shimmer bar emas).
- [x] Bangun `OnboardingView.tsx` (3 slide interaktif dengan tombol `Lewati`, indikator 3 titik emas, `Lanjut`, `Daftar Sekarang`, dan `Masuk`).
- [x] Integrasikan Auth Gate di `AppShell.tsx` (menyembunyikan Bottom Dock & Center FAB saat di Splash/Onboarding/Login/Daftar).

### 7C — Halaman Masuk (`Selamat Datang`), PIN 6 Digit, Google GIS & Wizard Daftar 3 Langkah
- [x] Bangun `LoginView.tsx` (Email/Kata Sandi, `Lupa Kata Sandi?`, **Masuk dengan Google** via `NEXT_PUBLIC_GOOGLE_CLIENT_ID` saat online, dan **Pulihkan dari Cadangan (.json)** saat offline).
- [x] Bangun `PinUnlockView.tsx` (keypad numerik 6 digit taktil untuk akses cepat offline).
- [x] Bangun `RegisterWizardView.tsx` (Langkah 1: Data Diri, Langkah 2: Kekuatan Sandi + Toggle PIN 6 Digit, Langkah 3: Saldo Awal Bulan Ini, Siklus Tgl `1`/`25`/`28`, & Target Sisa Bulanan).

### 7D — Integrasi Profil di Beranda/Akun & Verifikasi End-to-End v1.2
- [x] Tampilkan sapaan nama pengguna di Beranda & Kartu Profil + Edit Siklus/Target + tombol `Kunci Aplikasi` di tab `Akun` (`/pengaturan/`).
- [x] Verifikasi `bun test`, `bun run build`, dan uji Playwright lengkap alur v1.2 (Onboarding -> Daftar 3 Langkah -> Beranda -> Kunci Aplikasi -> PIN Unlock) di viewport iPhone X (`375x812`).
- [x] Commit & push ke GitHub (`OpikSendy/artha-pwa`) siap deploy Vercel.

---

## Milestone 8 (v1.3.1 Upgrade): Flow Alignment, Transparent Allocation & Context-Focused UX

### 8A — Service Layer Reconciliation (`MonthlySummary` v1.3.1 & Allocation Breakdown)
- [x] Perbarui `getMonthlySummaries()` di `src/services/finance.service.ts` agar melacak `openingBalance`, `availableFunds = openingBalance + income`, dan `remaining = availableFunds - expense` (bulan dengan `OPENING_BALANCE` langsung tampil, tidak lagi blank).
- [x] Tambahkan helper `getAllocationBreakdown()` untuk menyuplai data proporsi Dompet & Tabungan secara konsisten.
- [x] Perbarui dan tambah unit test di `src/services/__tests__/finance.test.ts` untuk skenario Saldo Awal -> Transfer antar dompet/tabungan -> Pengeluaran berkurang serentak.

### 8B — Context-Focused Action Sheets (`Single-Purpose Modal Engine`)
- [x] Perluas state modal di `AppShell.tsx` dengan `showModeSwitcher`, `allowedModes`, `lockedSourcePocketId`, `lockedTargetPocketId`, dan `sheetTitle`.
- [x] Refactor `TransactionFormSheet.tsx`, `TransferFlowSheet.tsx`, dan `DebtFormSheet.tsx` agar menyembunyikan 4-tab switcher saat dibuka dari konteks spesifik, dan hanya menampilkannya saat dibuka dari **Center FAB (`+`)**.
- [x] Tambahkan mode fokus **`Top Up Dompet`** (`Pindah dari Dompet Lain` vs `Pemasukan Baru`), **`Isi Tabungan`** (tujuan terkunci), **`Tarik Dana`** (sumber tabungan terkunci), **`Pakai Dompet`** (pengeluaran terkunci ke dompet), dan **`Catat Utang/Piutang`** (tanpa tab lain).

### 8C — Upgrade 4 Pilar UI (`Beranda`, `Tabungan`, `Laporan`, `Akun`) & Verifikasi Visual
- [x] **Beranda (`HomeView.tsx`)**: Tambahkan widget **`Sebaran Uang Saat Ini`** dan perbarui kartu bulanan agar menampilkan `Saldo Awal`, `Masuk`, `Keluar`, dan `Sisa Bulan Ini` secara jujur.
- [x] **Tabungan (`KantongView.tsx` & `DompetView.tsx`)**: Tambahkan **Context Strip Total Uang (`Total = Dompet + Tabungan`)** serta tombol aksi fokus (`Isi Tabungan`, `Tarik`, `Top Up`, `Pakai`).
- [x] **Laporan (`LaporanView.tsx`, `BulananView.tsx`, `AnggaranView.tsx`, `TagihanView.tsx`, `RiwayatView.tsx`)**: Tambahkan **Sub-Navigasi 5 Modul** (`Ringkasan · Bulanan · Anggaran · Tagihan · Riwayat`) dan pastikan semua tombol aksi membuka sheet fokus.
- [x] Verifikasi `bun test`, `bun run build`, uji Playwright iPhone X (`375x812`) dengan bukti screenshot visual (`SS`), commit & `git subtree push` ke `OpikSendy/artha-pwa`.


---

## Fase v1.4.0 — Koleksi Kartu Digital, Sistem Tier Kayu & Max Date Today

### Milestone 9A — Dexie v4, Card Service, Backup v4 & Max Date Guard
- [x] Upgrade skema `src/db/dexie.ts` ke `version(4)` (tabel `cards` + indeks `cardId` pada `transactions`).
- [x] Implementasi `assertNotFutureDate` pada `src/services/finance.service.ts` untuk `INCOME`, `EXPENSE`, dan `TRANSFER`.
- [x] Buat `src/services/card.service.ts` (`getTierProgress` dengan ambang `0 → 20 Jt → 100 Jt → 1 Miliar`, `ensureDefaultCard`, `createDigitalCard`, `toggleFreezeCard`, `updateCardMonthlyLimit`, `requestPhysicalCardSimulation`).
- [x] Upgrade `src/services/backup.service.ts` ke `schemaVersion: 4` (tetap *backward-compatible* v1/v2/v3).
- [x] Tambahkan unit test `src/services/__tests__/card.test.ts` & uji `Max Today` guard (`bun test`).

### Milestone 9B — Fix Input Tanggal UI (`Max Today` + 1 Ikon) & Komponen Visual Kartu Kayu
- [x] Pasang `max={todayKey}` pada `<input type="date">` di `TransactionFormSheet.tsx` dan `TransferFlowSheet.tsx` serta rapikan CSS agar hanya tampil **1 ikon kalender** bersih.
- [x] Bangun `src/components/cards/ArthaCardVisual.tsx` (rasio `1.586/1`, 4 tekstur kayu CSS `MAPLE`, `TEAK`, `WALNUT`, `EBONY`, chip EMV perak/emas, NFC wave, emblem ARTHA, nama dari `UserProfile.fullName`, mode detail terbuka/masker, dan overlay `FROZEN`).

### Milestone 9C — 4 Layar Modul `/kartu/`, Integrasi SubNav Tabungan & Verifikasi E2E
- [ ] Bangun `src/components/views/KartuView.tsx` yang mencakup 4 layar/mode:
  1. **Kartu Saya**: Carousel kartu aktif + 4 aksi cepat (*Detail*, *Limit*, *Bekukan*, *Cetak Fisik*) + daftar *Kartu Aktif*.
  2. **Tingkatan ARTHA**: Banner *Tier Saat Ini* + progress bar menuju tier berikutnya + daftar status 4 tier.
  3. **Buat Kartu Baru**: *Live card preview* + pemilih 4 bahan kayu (dengan gembok tier) + input nama, limit bulanan, & sumber dana (`pockets`).
  4. **Pratinjau / Simulasi Kartu Fisik**: Visual kartu miring + status simulasi lokal PWA + unduh gambar kartu PNG.
- [ ] Tambahkan route statis `src/app/kartu/page.tsx`, integrasikan di `AppShell.tsx`, Sub-Navigasi 3-tab pilar `Tabungan` (`Kantong Tabungan · Dompet & E-Wallet · Kartu Saya`), dan pintasan di `HomeView.tsx`.
- [ ] Jalankan `bun test`, `bun run build`, verifikasi Playwright `375×812` (`0 console errors`) + tangkap bukti screenshot (`SS`).
