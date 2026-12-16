# ARTHA — Kelola Keuangan Pribadi (Offline-First PWA)

**ARTHA** adalah aplikasi manajemen keuangan pribadi, tabungan terpisah, anggaran, utang/piutang, dan koleksi kartu digital bertingkat kayu yang dibangun sebagai **Progressive Web App (PWA) 100% offline-first**. Dirancang khusus agar dapat diinstal langsung di **iPhone X (iOS 16.x.x)** melalui Safari *Add to Home Screen* tanpa memerlukan Mac, akun Apple Developer, maupun mengaktifkan Developer Mode.

- **Production App:** [https://artha-pwa.vercel.app](https://artha-pwa.vercel.app)
- **Repository:** [https://github.com/OpikSendy/artha-pwa](https://github.com/OpikSendy/artha-pwa)
- **Versi Saat Ini:** `v1.4.0`

---

## ✨ Fitur Utama

### 1. Beranda & Transparansi Alokasi Dana
- **Hero Balance Card (Dark Walnut):** Menampilkan *Total Sisa Uang*, rincian *Dompet vs Tabungan*, *Total Pemasukan*, dan *Total Pengeluaran* bulan berjalan dengan mode privasi (*hide/show*).
- **8-Menu Quick Hub (`2×4`):** Pintasan cepat dengan ikon duotone Walnut + Gold ke `Catat`, `Bulanan`, `Tabungan`, `Anggaran`, `Transfer`, `Tagihan`, `Laporan`, dan `Dompet`.
- **Sebaran Uang Saat Ini:** Memecah posisi dana aktual di setiap Dompet & Kantong Tabungan beserta persentase porsinya secara sinkron.
- **Sisa Uang Tiap Bulan:** Kartu ringkasan bulanan deterministik dengan rumus:
  $$\text{Sisa Bulan Ini} = (\text{Saldo Awal} + \text{Pemasukan}) - \text{Pengeluaran}$$

### 2. Tabungan, Dompet & Koleksi Kartu Digital (`/kantong/`, `/dompet/`, `/kartu/`)
- **Kantong Tabungan:** Pisahkan target tabungan (*Dana Darurat*, *Gadget*, *Liburan*, dll.) lengkap dengan progress bar target, aksi fokus **Isi Tabungan** dan **Tarik**.
- **Dompet & E-Wallet:** Kelola dana likuid harian (*Rekening Utama*, *Dompet Tunai*, *E-Wallet*) dengan aksi **Top Up** dan **Pakai** yang terkunci pada dompet terkait.
- **Kartu Saya & Tingkatan ARTHA (`/kartu/`):**
  - **4 Tier Material Kayu & Logam Mulia** yang terbuka otomatis berdasarkan total aset (`Dompet + Tabungan`):
    - **Tier 1 · Classic (`MAPLE`):** `≥ Rp 0`
    - **Tier 2 · Gold (`TEAK`):** `≥ Rp 20.000.000`
    - **Tier 3 · Platinum (`WALNUT`):** `≥ Rp 100.000.000`
    - **Tier 4 · Priority Black (`EBONY`):** `≥ Rp 1.000.000.000`
  - **Kontrol Kartu:** Carousel kartu *scroll-snap*, lihat **Detail** (nomor virtual, `EXP`, `CVV`), atur **Limit Bulanan**, **Bekukan** kartu (memblokir transaksi baru secara atomik), **Buat Kartu Baru** (*live preview*), serta **Pratinjau Kartu Fisik** (simulasi lokal PWA + unduh kartu `.png`).

### 3. Pelaporan Terstruktur (`LaporanSubNav`)
- **Ringkasan (`/laporan/`):** Kekayaan bersih (*Net Worth*), arus kas bulanan, dan distribusi kategori.
- **Bulanan (`/bulanan/`):** Histori kartu sisa uang lintas bulan & tahun.
- **Anggaran (`/anggaran/`):** Batas pengeluaran per kategori per bulan dengan indikator progres.
- **Tagihan (`/tagihan/`):** Pencatatan utang (*payable*) dan piutang (*receivable*) beserta pelunasan bertahap.
- **Riwayat (`/riwayat/`):** Log transaksi terindeks dengan filter cepat.

### 4. Integritas Data, Keamanan Lokal & Offline UX
- **Zero-Negative Balance Guard:** Seluruh transaksi pengeluaran, transfer, dan piutang divalidasi secara atomik di IndexedDB agar saldo tidak pernah minus.
- **Max Today Date Guard:** Pencatatan pemasukan, pengeluaran, dan transfer dikunci maksimal hari ini (`max = today`), sedangkan jatuh tempo utang/piutang tetap bebas di masa depan.
- **Keamanan Lokal (PBKDF2):** Kata sandi & PIN 6-digit di-hash lokal memakai **Web Crypto API PBKDF2 (SHA-256, 100.000 iterasi + 16-byte salt)** beserta kode pemulihan 8 karakter. Opsional login **Google Identity Services (GIS)** saat online.
- **Backup & Restore (`schemaVersion: 4`):** Ekspor penuh ke `.json` (*backward-compatible* v1/v2/v3/v4) dan ekspor rekap `.csv`.
- **iOS-Style Gestures & Zero-Reload:** *Draggable & snappable* `BottomSheet` (tarik atas untuk *expand* `94dvh`, tarik turun untuk menutup) dan navigasi SPA `history.pushState` tanpa reload saat offline.

---

## 🛠️ Tech Stack

| Layer | Teknologi |
| :--- | :--- |
| **Runtime & Package Manager** | Bun (`1.3.14`) |
| **Framework** | Next.js `16.5.1` (App Router, `output: "export"`, `trailingSlash: true`) + React `19.3.1` |
| **Styling & Tipografi** | Tailwind CSS `4.3.3`, `@fontsource/cormorant-garamond`, `@fontsource/plus-jakarta-sans` |
| **Ikonografi** | Custom Duotone SVG (`ArthaIcons.tsx`) + `lucide-react` `1.91.0` |
| **Local Database** | Dexie.js `4.4.7` (IndexedDB `version(4)`: `pockets`, `transactions`, `debts`, `budgets`, `profiles`, `settings`, `cards`) |
| **Client Cache** | `@tanstack/react-query` `5.108.7` |
| **Offline Service Worker** | Custom precache generator (`scripts/generate-sw.ts` → `out/sw.js`, **93 precached assets**) |

---

## 🚀 Menjalankan Secara Lokal

### Prasyarat
- **Bun** `>= 1.3` ([https://bun.sh](https://bun.sh))

### 1. Instalasi & Environment
```bash
bun install
```

Jika ingin mengaktifkan tombol **Masuk dengan Google** (opsional, hanya untuk mode online), buat file `.env.local`:
```env
NEXT_PUBLIC_GOOGLE_CLIENT_ID=<your-google-oauth-web-client-id>
```
> *Aplikasi tetap berfungsi 100% penuh secara offline menggunakan akun lokal & PIN tanpa variabel environment di atas.*

### 2. Development Server
```bash
bun run dev
```
Buka `http://localhost:3000`.

### 3. Menjalankan Unit & Benchmark Tests
```bash
bun test
```
Mencakup 4 test suite (`auth.test.ts`, `finance.test.ts`, `card.test.ts`, dan `scale.test.ts` dengan simulasi 100.000 transaksi).

### 4. Production Static Export + Service Worker
```bash
bun run build
```
Menghasilkan folder statis `out/` dan `out/sw.js` yang siap di-deploy ke Vercel atau static host lainnya.

---

## 📱 Instalasi di iPhone (iOS 16+ Tanpa Developer Mode)

1. Buka [https://artha-pwa.vercel.app](https://artha-pwa.vercel.app) menggunakan **Safari** di iPhone.
2. Ketuk tombol **Share** (ikon kotak dengan panah ke atas di bar bawah Safari).
3. Pilih **Add to Home Screen** (*Tambah ke Layar Utama*).
4. Buka ikon **ARTHA** dari Home Screen — aplikasi berjalan *full-screen* (*standalone*) dan tetap bekerja penuh meskipun tanpa koneksi internet.

---

## 📚 Dokumentasi Teknis

- [DESIGN.md](./DESIGN.md) — Sistem desain *Warm Ivory & Dark Walnut*, tipografi, hukum layout, dan token kartu kayu v1.4.0.
- [01_PRD.md](./docs/01_PRD.md) — *Product Requirement Document* & *acceptance criteria* (v1.0 – v1.4.0).
- [02_TRD.md](./docs/02_TRD.md) — *Technical Requirement Document* & arsitektur PWA offline.
- [03_DATABASE_ERD.md](./docs/03_DATABASE_ERD.md) — ERD Mermaid & skema Dexie v4 (`cards`, `pockets`, `transactions`, dll.).
- [04_DATA_OPERATIONS_SPEC.md](./docs/04_DATA_OPERATIONS_SPEC.md) — Kontrak service finansial, kartu, otentikasi, dan backup v4.
- [05_ROADMAP_TASKS.md](./docs/05_ROADMAP_TASKS.md) — Daftar milestone implementasi dan status penyelesaian.
