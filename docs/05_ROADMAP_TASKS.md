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
