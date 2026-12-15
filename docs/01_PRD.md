# 01 — Product Requirement Document (PRD): ARTHA (v1.1)

## 1. Project Overview & Objectives
**ARTHA v1.1** adalah penyempurnaan dari aplikasi manajemen keuangan pribadi **100% offline** berbasis **Progressive Web App (PWA)** untuk **iPhone X (iOS 16.x.x)** tanpa Developer Mode, Mac, maupun akun Apple Developer.

### Evolusi Masalah & Solusi di v1.1
1. **Pemisahan Sumber Dana (`Dompet`) vs Pos Tabungan (`Tabungan`)**: Pengguna tidak hanya memisahkan target tabungan (*Dana Darurat*, *Beli Laptop*), tetapi juga memantau saldo nyata di tiap dompet/e-wallet harian (*Rekening Utama*, *Tunai*, *ShopeePay*, *GoPay*, *OVO*, *DANA*) dengan alur *Transfer / Top Up* 3 langkah bergaya SeaBank.
2. **Hierarki Visual Lebih Ringan**: Hanya **Hero Saldo Utama** dan **Bulan Aktif** yang memakai kartu *Dark Walnut*, sementara bulan historis memakai kartu *Warm Ivory* terang agar cepat dipindai.
3. **Akses Instan via Quick Hub `2 x 4`**: Beranda dilengkapi 8 menu cepat yang semuanya bekerja offline (`Catat`, `Bulanan`, `Tabungan`, `Anggaran`, `Transfer`, `Tagihan`, `Laporan`, `Dompet`) serta daftar `Riwayat Terakhir`.
4. **Kontrol Anggaran & Edit Transaksi**: Menambah batas anggaran bulanan per kategori serta kemampuan **mengedit** transaksi yang sudah dicatat.

---

## 2. User Stories (v1.1)
- **US-01 (Quick Hub & Center FAB)**: Sebagai pengguna, saya ingin mengetuk **Center FAB (`+`)** atau menu **`Catat`** untuk langsung masuk ke layar *Catat Transaksi v1.1* dengan medali kategori 3x2, nominal cepat, dan mode switcher (`Pengeluaran`, `Pemasukan`, `Transfer`, `Utang`).
- **US-02 (Monthly Hierarchy)**: Sebagai pengguna, saya ingin melihat preview 2 bulan terakhir di Beranda dan membuka halaman penuh **`Sisa Uang Tiap Bulan`** (`/bulanan/`) dengan filter tahun `2026 ▾`.
- **US-03 (Wallet & Savings Separation)**: Sebagai pengguna, saya ingin memisahkan daftar **Dompet / E-Wallet** (sumber dana) dan **Kantong Tabungan** (target), serta melakukan **Transfer / Top Up** 3 langkah antar keduanya tanpa mengotori statistik pemasukan/pengeluaran bulanan.
- **US-04 (Edit & Filter Riwayat)**: Sebagai pengguna, saya ingin menyaring riwayat berdasarkan tipe maupun **bulan** (`Desember ▾`), serta mengetuk transaksi untuk mengedit nominal, kategori, atau catatan.
- **US-05 (Anggaran & Laporan)**: Sebagai pengguna, saya ingin menetapkan batas anggaran per kategori (mis. `Makan` Rp 1.500.000/bulan) dan melihat ringkasan rasio tabungan (*Savings Rate %*) di halaman Laporan.
- **US-06 (Offline Backup & Restore)**: Sebagai pengguna, saya ingin menyimpan cadangan `.json` (kompatibel v1 & v2) ke aplikasi *Files* iPhone serta mengunduh laporan `.csv`.

---

## 3. Core Features & Prioritization (v1.1)

### P0 — Fondasi & Upgrade Utama v1.1
| Fitur | Deskripsi | Acceptance Criteria |
| :--- | :--- | :--- |
| **Beranda v1.1** | Hero Walnut + Privacy Toggle, **8-Menu Quick Hub (`2x4`)**, Preview **2 Kartu Bulanan**, dan **Riwayat Terakhir**. | Seluruh 8 tombol Quick Hub mengarah ke halaman/sheet nyata; zero tombol mati. |
| **Halaman Bulanan (`/bulanan/`)** | Kartu Bulan Aktif memakai Dark Walnut, bulan historis memakai Warm Ivory terang `#FFFDF9`, dropdown tahun `2026 ▾`, tap untuk *Detail Bulan*. | Saldo sisa, pemasukan, pengeluaran, dan progress bar emas akurat per bulan. |
| **Catat & Edit Transaksi v1.1** | Walnut Header, Segmented Switcher (`Pengeluaran`, `Pemasukan`, `Transfer`, `Utang`), kotak `Jumlah Uang` + chip cepat, dan Grid 3x2 medali kategori. | Tap item di Riwayat membuka form dalam mode Edit; simpan mengubah saldo kantong/dompet secara atomik. |
| **Dompet & Tabungan (`/dompet/`, `/kantong/`)** | Pemisahan `WALLET` (Rekening, Tunai, E-Wallet) dan `SAVINGS` (Kantong Target) + alur **Transfer / Top Up 3 Langkah**. | Saldo total mencakup seluruh dompet & tabungan; mutasi transfer tidak terhitung sebagai income/expense bulanan. |
| **Riwayat Transaksi (`/riwayat/`)** | Filter tipe + filter bulan (`Desember ▾`), stat masuk/keluar, pengelompokan tanggal, dan Edit/Hapus. | Filter bulan & tipe dapat dikombinasikan dan langsung memperbarui total stat. |
| **Anggaran, Tagihan & Laporan** | Halaman `/anggaran/` (batas kategori), `/tagihan/` (utang, piutang, tagihan rutin), dan `/laporan/` (komposisi kategori & Savings Rate). | Anggaran menampilkan peringatan visual jika pemakaian > 85%; tagihan dapat dicicil/dilunasi. |
| **Backup v2 (Backward-Compatible v1)** | Export/Restore `.json` mendukung `schemaVersion: 2` sekaligus tetap bisa merestore file backup `schemaVersion: 1`. | Restore file v1 maupun v2 berjalan atomik tanpa kehilangan data. |

---

## 4. Non-Functional Requirements
- **Performa**: Cold start offline < 1.5 detik di iPhone X; seluruh interaksi sheet dan kalkulasi < 16ms.
- **Offline Reliability**: 100% seluruh halaman (`/`, `/bulanan/`, `/kantong/`, `/dompet/`, `/anggaran/`, `/tagihan/`, `/laporan/`, `/riwayat/`, `/pengaturan/`) ter-precache oleh Service Worker.
- **Estetika & Kontras**: Mematuhi penuh `DESIGN.md` v1.1 (WCAG AA >= 4.5:1, `tabular-nums`, anti-purple gate, zero em dash).
