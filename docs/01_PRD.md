# 01 — Product Requirement Document (PRD): ARTHA

## 1. Project Overview & Objectives
**ARTHA** adalah aplikasi manajemen keuangan pribadi berbasis **Progressive Web App (PWA)** yang dirancang khusus untuk penggunaan **100% offline** di **iPhone X (iOS 16.x.x)** tanpa memerlukan Apple Developer Mode, Mac, maupun akun Apple Developer berbayar.

### Masalah yang Diselesaikan
1. **Kebutuhan yang semakin beragam**: Dana tabungan, uang operasional bulanan, dana darurat, dan target pembelian sering tercampur dalam satu saldo sehingga sulit dikontrol.
2. **Visibilitas bulanan**: Membutuhkan ringkasan instan sisa uang per bulan (berbentuk kartu bulanan) agar pola surplus atau defisit tiap bulan langsung terlihat.
3. **Keterbatasan perangkat**: iPhone X iOS 16.x.x tidak dapat mengaktifkan Developer Mode (sehingga sideloading tidak memungkinkan) dan aplikasi harus tetap dapat dipakai penuh tanpa koneksi internet.

### Target Pengguna
- **Pengguna Tunggal (Personal Use)**: Pemilik iPhone X yang membutuhkan pencatatan cepat (*< 5 detik per transaksi*), pemisahan kantong tabungan, pelacakan utang/piutang, dan kontrol penuh atas data lokalnya.

---

## 2. User Stories
- **US-01 (Quick Input via Center FAB)**: Sebagai pengguna, saya ingin menekan tombol **FAB (`+`)** di tengah bawah layar dari halaman mana saja untuk langsung memilih jenis input (**Pengeluaran**, **Pemasukan**, **Pindah Kantong**, atau **Utang/Piutang**) tanpa berpindah-pindah menu.
- **US-02 (Monthly Cards)**: Sebagai pengguna, saya ingin melihat deretan **Card Sisa Uang Tiap Bulan** di Beranda (dengan filter tahun) lengkap dengan progress bar rasio pemasukan-pengeluaran, agar saya tahu kondisi keuangan tiap bulan secara instan.
- **US-03 (Pocket Separation)**: Sebagai pengguna, saya ingin memisahkan uang ke dalam beberapa **Kantong Tabungan** (mis. Dana Darurat, Kebutuhan Bulanan, Beli Laptop, Liburan) dengan atau tanpa target nominal, agar uang tidak terpakai untuk pos lain.
- **US-04 (Debt & Receivable Tracking)**: Sebagai pengguna, saya ingin mencatat **Utang** (kewajiban saya) dan **Piutang** (uang saya yang dipinjam orang lain, mis. oleh *Rangga Pratama* atau *Cut Mutia*) serta menandainya saat dicicil atau lunas.
- **US-05 (Privacy Toggle)**: Sebagai pengguna, saya ingin menekan ikon mata pada Hero Card (seperti SeaBank) untuk menyembunyikan/menampilkan nominal saldo saat membuka aplikasi di tempat umum.
- **US-06 (Offline & Backup)**: Sebagai pengguna, saya ingin seluruh data tersimpan di HP secara offline, dan dapat melakukan **Export/Import Backup (`.json`)** ke aplikasi *Files* iPhone agar data aman dari pembersihan cache iOS 16.

---

## 3. Core Features & Prioritization

### P0 — Must Have (Fondasi Utama)
| Fitur | Deskripsi | Acceptance Criteria |
| :--- | :--- | :--- |
| **PWA Offline Shell & iOS 16 Safe Area** | Installable via Safari *Add to Home Screen*, full-screen standalone tanpa URL bar, aman dari notch & home bar iPhone X. | Aplikasi terbuka full-screen dalam mode Airplane (offline total) dan seluruh aset ter-cache oleh Service Worker. |
| **Center FAB & Quick Input Sheet** | Tombol `+` mengambang di tengah Bottom NavBar yang membuka *Bottom Sheet* pilihan cepat: Pengeluaran, Pemasukan, Pindah Kantong, Utang/Piutang. | Dari tap FAB hingga transaksi tersimpan maksimal 3 langkah; input nominal mendukung format Rupiah otomatis + chip nominal cepat (`+50rb`, `+100rb`, `+500rb`). |
| **Hero Card & Privacy Toggle** | Kartu utama bernuansa *Dark Walnut & Gold* menampilkan Total Sisa Uang, Total Pemasukan, Total Pengeluaran bulan aktif, dan toggle sensor saldo (`Rp •••••••`). | Tap ikon mata langsung menyensor/menampilkan seluruh angka saldo utama di Beranda. |
| **Card Sisa Uang Tiap Bulan** | Daftar kartu bulanan (`Desember 2026`, `November 2026`, dst.) dengan filter tahun `< 2026 >`, badge status (`Aktif`, `Hemat`, `Defisit`), progress bar, dan total masuk/keluar. | Tap kartu bulan membuka daftar transaksi & rincian kategori khusus bulan tersebut. |
| **Kantong Tabungan (Pockets)** | Pembuatan kantong pemisah dana (dengan target opsional), isi saldo, tarik saldo, dan pindah dana antar kantong. | Saldo total di semua kantong terhitung akurat dan sinkron dengan transaksi `Pindah Kantong`. |
| **Riwayat Transaksi** | Daftar transaksi harian terkelompok per tanggal dengan filter (`Semua`, `Pemasukan`, `Pengeluaran`, `Pindah Kantong`, `Utang/Piutang`), serta Edit & Hapus. | Edit atau hapus transaksi langsung mengkalkulasi ulang saldo kantong dan kartu bulanan secara real-time. |
| **Backup & Restore JSON** | Export seluruh database IndexedDB ke file `.json` dan Restore dari file `.json` melalui aplikasi *Files* iOS. | Data hasil restore 100% identik dengan kondisi sebelum export (kantong, transaksi, utang/piutang). |

### P1 — Should Have
| Fitur | Deskripsi | Acceptance Criteria |
| :--- | :--- | :--- |
| **Manajemen Utang & Piutang** | Pencatatan nominal, nama pihak, jatuh tempo opsional, catatan, serta tombol **Bayar/Cicil** yang otomatis membuat log transaksi. | Pelunasan sebagian mengurangi sisa utang/piutang; pelunasan penuh mengubah status menjadi `Lunas`. |
| **Export CSV** | Unduh rekap transaksi bulanan/tahunan dalam format `.csv` untuk dibuka di Apple Numbers / Excel. | File `.csv` terbaca rapi dengan pemisah kolom standar dan format tanggal ISO/lokal. |

### P2 — Nice to Have
| Fitur | Deskripsi | Acceptance Criteria |
| :--- | :--- | :--- |
| **PIN Lock Lokal** | Kunci aplikasi 4–6 digit PIN yang disimpan secara hash lokal untuk privasi ekstra. | Saat aplikasi dibuka dari Home Screen, meminta PIN sebelum menampilkan Beranda. |
| **Ringkasan Grafik Sederhana** | Tren pemasukan vs pengeluaran 6 bulan terakhir. | Render ringan tanpa membebani GPU/memori iPhone X. |

---

## 4. Non-Functional Requirements
- **Performa**: Cold start dari Home Screen iPhone X < 1.5 detik; interaksi UI dan kalkulasi saldo < 16ms (60 FPS).
- **Offline Reliability**: 100% fitur inti berjalan tanpa koneksi internet setelah kunjungan pertama.
- **Desain & Estetika**: *Warm Ivory/Cream* (`#F7F3EC`) dipadukan dengan *Dark Walnut* (`#3B2618` – `#24160E`) dan aksen *Warm Gold* (`#C9A25D`), angka memakai `tabular-nums`, tanpa tombol dummy non-fungsional.
- **Privasi & Keamanan**: Zero telemetry, zero external tracking, seluruh data finansial hanya berada di perangkat pengguna.
