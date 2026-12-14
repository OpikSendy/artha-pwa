# 05 — Development Roadmap & Execution Checklist: ARTHA

Dokumen ini menjadi panduan eksekusi bertahap (*milestone-by-milestone*) untuk membangun **ARTHA PWA** hingga siap di-install ke Home Screen iPhone X (iOS 16.x.x).

---

## Milestone 1: Project Scaffolding & PWA Offline Shell
- [ ] Inisialisasi proyek **Next.js 16** (App Router, TypeScript, Tailwind CSS) menggunakan **Bun**.
- [ ] Konfigurasi `next.config.ts` dengan `output: 'export'` dan `images: { unoptimized: true }`.
- [ ] Buat `public/manifest.webmanifest` (nama: `ARTHA`, `display: "standalone"`, `theme_color: "#F7F3EC"`, `background_color: "#F7F3EC"`, ikon 192px, 512px, dan `apple-touch-icon.png`).
- [ ] Konfigurasi meta tag iOS 16 di `src/app/layout.tsx` (`apple-mobile-web-app-capable`, `viewport-fit=cover`, safe area padding).
- [ ] Setup **Service Worker** untuk precache seluruh static asset agar aplikasi terbuka 100% tanpa internet.

## Milestone 2: Local Database & Core Services
- [ ] Instal `dexie` dan `dexie-react-hooks`.
- [ ] Implementasi `src/db/dexie.ts` (tabel `pockets`, `transactions`, `debts`, `settings`).
- [ ] Implementasi `src/db/seed.ts` (kantong awal default saat pertama kali dibuka: *Operasional Harian* & *Dana Darurat*).
- [ ] Implementasi `finance.service.ts`, `debt.service.ts`, dan `backup.service.ts` dengan transaksi atomik.
- [ ] Buat unit test dengan `bun test` untuk memastikan akurasi saldo, transfer antar kantong, agregasi bulanan, dan restore backup.

## Milestone 3: Design System, Bottom Nav & Center FAB
- [ ] Terapkan tema warna **Warm Ivory (`#F7F3EC`) + Dark Walnut (`#3B2618`–`#24160E`) + Warm Gold (`#C9A25D`)** dan font dengan `tabular-nums`.
- [ ] Bangun `BottomNav` (4 tab: `Beranda`, `Kantong`, `Riwayat`, `Pengaturan`) dengan **Center FAB (`+`)** di tengah yang menonjol.
- [ ] Bangun **Quick Action Sheet** saat Center FAB ditekan:
  - Pengeluaran
  - Pemasukan
  - Pindah Kantong
  - Utang / Piutang
- [ ] Bangun **Bottom Sheet Input Nominal** dengan format Rupiah otomatis dan tombol chip cepat (`+50rb`, `+100rb`, `+500rb`).

## Milestone 4: Core Pages (Beranda, Kantong, Riwayat, Pengaturan)
- [ ] **Beranda (`/`)**:
  - Hero Card *Dark Walnut* dengan Total Sisa Uang, Total Masuk/Keluar, dan **ikon mata (Privacy Toggle)**.
  - Quick Action bar & preview kantong prioritas.
  - **Sisa Uang Tiap Bulan** dengan selector tahun (`< 2026 >`), card per bulan, progress bar, dan *Monthly Detail Sheet* saat card di-tap.
- [ ] **Kantong (`/kantong`)**:
  - Total Dana di Kantong, daftar kartu kantong dengan progress bar target, modal buat kantong baru, dan aksi isi/tarik saldo.
- [ ] **Riwayat (`/riwayat`)**:
  - Filter chip (`Semua`, `Pemasukan`, `Pengeluaran`, `Pindah Kantong`, `Utang/Piutang`), pengelompokan tanggal harian, serta Edit/Hapus transaksi.
  - Sub-view / tab ringkas daftar **Utang & Piutang** aktif dengan tombol **Bayar/Cicil**.
- [ ] **Pengaturan (`/pengaturan`)**:
  - Export Backup (`.json`), Restore Backup (`.json`), Export CSV, serta opsional PIN Lock lokal.

## Milestone 5: Verification & Deploy ke iPhone X
- [ ] Jalankan `bun run build` dan verifikasi static output `out/` tanpa error.
- [ ] Uji UI pada viewport **iPhone X (375x812)** via headless browser + verifikasi visual screenshot.
- [ ] Uji simulasi **Offline Mode** di DevTools (Service Worker aktif + IndexedDB persisten).
- [ ] Deploy ke Vercel / Cloudflare Pages, lalu buka di Safari iPhone X -> **Add to Home Screen**.
