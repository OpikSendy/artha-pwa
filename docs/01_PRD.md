# 01 — Product Requirement Document (PRD): ARTHA (v1.3.1)

## 1. Project Overview & Objectives
**ARTHA v1.2** melengkapi fondasi keuangan pribadi v1.1 (*Private Wealth Walnut & Warm Ivory*, *8-Menu Quick Hub*, *SPA No-Reload*, *Anggaran*, *Tagihan*, *Laporan*, dan *Backup JSON/CSV*) dengan **Identitas Logo Resmi** serta **Gerbang Pengalaman Awal (*Splash, Onboarding, Login, PIN 6-Digit, & Daftar 3 Langkah*)** yang tetap berjalan **100% offline** di iPhone X (iOS 16.x.x).

### Masalah yang Diselesaikan di v1.2
1. **Pengalaman Pengguna Pertama (*First-Time Experience*)**: Pengguna baru langsung dipandu memahami 3 fitur inti ARTHA melalui *Onboarding* 3 slide sebelum mengatur akun dan saldo awal.
2. **Privasi & Keamanan Akses**: Aplikasi dapat dikunci menggunakan **Kata Sandi** maupun **PIN 6 Digit** yang di-hash secara lokal di perangkat, serta mendukung **Masuk dengan Google** saat perangkat terhubung internet.
3. **Personalisasi Siklus Gajian**: Pengguna dapat langsung mengisi **Saldo Awal Bulan Ini**, memilih **Tanggal Mulai Bulanan** (`Tgl 1`, `Tgl 25`, `Tgl 28`), dan menetapkan **Target Sisa Bulanan** saat mendaftar.

---

## 2. User Stories (v1.2)
- **US-01 (Splash & Onboarding)**: Sebagai pengguna baru, saya ingin disambut oleh *Splash Screen* berlogo resmi ARTHA lalu melihat 3 slide *Onboarding* ringkas (dengan tombol `Lewati`), agar langsung paham manfaat aplikasi.
- **US-02 (Daftar 3 Langkah)**: Sebagai pengguna baru, saya ingin mendaftar lewat wizard 3 langkah (Data Diri -> Kata Sandi & PIN 6 Digit -> Saldo Awal & Siklus Gajian) agar dompet dan target bulanan langsung siap pakai.
- **US-03 (Login Lokal & Google Sign-In)**: Sebagai pengguna, saya ingin masuk menggunakan Email & Kata Sandi lokal, **PIN 6 Digit** (saat offline/cepat), **Masuk dengan Google** (saat online), atau langsung **Pulihkan dari File Cadangan (`.json`)**.
- **US-04 (Kunci Sesi & Profil di Tab Akun)**: Sebagai pengguna, saya ingin melihat profil saya, mengubah siklus gajian/target sisa bulanan, dan mengunci aplikasi kapan saja dari tab `Akun`.

---

## 3. Core Features & Prioritization (v1.2)

### P0 — Gerbang Masuk & Keamanan Lokal v1.2
| Fitur | Deskripsi | Acceptance Criteria |
| :--- | :--- | :--- |
| **Optimasi Logo Resmi** | Mengolah `public/icons/artha-logo.jpeg` menjadi emblem UI ringan (`< 40 KB`) serta ikon Home Screen iOS penuh (`180x180`, `192x192`, `512x512`) tanpa pinggiran putih. | Emblem tampil tajam di Splash & Login; ikon ter-precache oleh Service Worker. |
| **Splash Screen** | Latar Dark Walnut penuh dengan bingkai emas, logo resmi, dan bar shimmer emas (`~600ms`) saat membaca status sesi lokal. | Tidak menahan pengguna secara artifisial; langsung mengarahkan ke Onboarding / Lock / Beranda. |
| **Onboarding 3 Slide** | Hanya tampil jika belum ada profil lokal: *Pantau Sisa Uang Tiap Bulan*, *Catat Transaksi Lebih Cepat*, *Atur Target Tabunganmu*, dengan tombol `Lewati`, `Lanjut`, `Daftar Sekarang`, dan `Masuk`. | Bottom Nav & Center FAB tersembunyi selama Onboarding. |
| **Wizard Daftar 3 Langkah** | Langkah 1 (Data Diri + persetujuan lokal), Langkah 2 (Kata Sandi + checklist kekuatan + toggle PIN 6 Digit), Langkah 3 (Saldo Awal, Tanggal Mulai `1`/`25`/`28`, Target Sisa Bulanan). | Jika Saldo Awal > 0, otomatis mengisi `Rekening Utama` dan mencatat transaksi awal. |
| **Login, PIN 6 Digit & Google** | Masuk via Email + Sandi (hash lokal), PIN 6 Digit cepat, **Masuk dengan Google** (GIS Client ID saat online), atau **Pulihkan `.json`**. | Saat offline, Google Sign-In memberi pesan informatif tanpa crash; PIN & Sandi tetap berjalan 100% offline. |
| **Profil & Kunci Sesi (`Akun`)** | Kartu profil pengguna, edit target/siklus, ubah sandi/PIN, dan tombol `Kunci Aplikasi`. | Mengetuk `Kunci Aplikasi` langsung mengembalikan pengguna ke layar PIN / Login. |

---

## 4. Non-Functional Requirements (Keamanan & Offline)
- **Zero Plaintext Secrets**: Kata Sandi dan PIN 6 Digit wajib di-hash dengan **Web Crypto API (`PBKDF2` / `SHA-256` + salt)** sebelum disimpan ke IndexedDB.
- **Keamanan OAuth Client**: Frontend PWA hanya menggunakan **Google OAuth Client ID (`NEXT_PUBLIC_GOOGLE_CLIENT_ID`)** melalui Google Identity Services (GIS). **Client Secret tidak boleh pernah disimpan di kode frontend maupun di-commit ke Git**.
- **Offline First**: Seluruh aset Splash, Onboarding, dan Login ter-precache di `out/sw.js`.

---

## 5. Peningkatan v1.3.1 — Flow Alignment, Transparansi Alokasi & Context-Focused UX

### Masalah yang Diselesaikan di v1.3.1
1. **Angka Terasa "Beda" Antara Beranda, Dompet, & Kartu Bulanan**: Saat pengguna mengisi Saldo Awal (misal `Rp 5.000.000`) lalu memindahkan sebagian ke `Dompet Tunai` dan `Dana Darurat`, Beranda menampilkan `Rp 5.000.000` dengan `Total Pemasukan Rp 0` dan `Sisa Uang Tiap Bulan: Belum ada catatan bulan ini`, sementara halaman Dompet menampilkan `Rp 4.000.000`.
2. **Modal/Sheet Tidak Fokus pada Konteks Aktivitas**: Ketika pengguna menekan `Isi / Pindah` pada kantong tabungan, `Top Up` pada dompet, atau `Catat Utang` pada Tagihan, modal yang terbuka masih menampilkan 4 tab (`Pengeluaran | Pemasukan | Transfer | Utang`) yang mengganggu fokus.

### Acceptance Criteria v1.3.1 per 4 Pilar Utama
| Pilar | Fitur & Perbaikan v1.3.1 | Acceptance Criteria |
| :--- | :--- | :--- |
| **1. Beranda (`/`)** | **Widget `Sebaran Uang Saat Ini`** + **Rekonsiliasi Kartu Bulanan** | Setiap dompet & kantong yang bersaldo tampil jelas di Beranda dengan proporsi dan nominalnya. Kartu bulan berjalan langsung aktif saat ada `Saldo Awal`, dan setiap `Pengeluaran` mengurangi saldo dompet, Hero Card, serta `Sisa Uang Bulan Ini` secara serentak. |
| **2. Tabungan (`/kantong/` & `/dompet/`)** | **Context Strip Total Uang** + **Sheet Aksi Fokus** (`Isi Tabungan`, `Tarik`, `Top Up`, `Pakai`) | Strip ringkas di atas pill selalu menampilkan `Total = Dompet + Tabungan`. Tombol `Isi Tabungan`, `Tarik`, `Top Up`, dan `Pakai` membuka sheet khusus 1 aktivitas (target/sumber terkunci, tanpa 4-tab switcher). |
| **3. Laporan (`/laporan/`, `/bulanan/`, `/anggaran/`, `/tagihan/`, `/riwayat/`)** | **Sub-Navigasi 5 Modul** + **Form Tagihan Fokus** + **Net Worth & Arus Kas Jujur** | Pengguna dapat berpindah antar `Ringkasan`, `Bulanan`, `Anggaran`, `Tagihan`, dan `Riwayat` langsung dari bar pill di atas. Form `+ Catat Utang/Piutang` tampil fokus tanpa tab transaksi lain. |
| **4. Akun (`/pengaturan/`)** | **Profil, Siklus, Keamanan & Backup** | Manajemen profil, siklus bulanan (`Tgl 1 / 25 / 28`), target sisa bulanan, PIN 6 Digit, kode pemulihan, `Kunci Aplikasi`, serta Backup/Restore `.json` & `.csv` tetap konsisten dan bebas error. |
| **Center FAB (`+`)** | **Multi-Mode Quick Entry** | Menjadi satu-satunya pintu masuk yang menampilkan 4 tab lengkap (`Pengeluaran \| Pemasukan \| Transfer \| Utang`). |


---

## Pembaruan v1.4.0 — Koleksi Kartu Digital, Sistem Tier ARTHA & Validasi Tanggal (`Max Today`)

### 1. Validasi Tanggal Transaksi (`Max Today`)
- **Batas Maksimal Hari Ini (`today`):** Input tanggal pada **Catat Transaksi** (`Pengeluaran` & `Pemasukan`) serta **Transfer Antar Kantong** tidak mengizinkan pemilihan tanggal masa depan (`> hari ini`).
- **Tampilan Ikon Tunggal:** Input tanggal hanya menampilkan **1 ikon kalender** yang rapi (tanpa duplikasi ikon bawaan browser).
- **Pengecualian Jatuh Tempo:** Form **Utang/Piutang** (`dueDate`) tetap mengizinkan tanggal masa depan.

### 2. Sistem 4 Tier Kartu Kayu & Logam Mulia
Tingkatan pengguna dihitung otomatis secara *real-time* dari **Total Kekayaan / Saldo Aset (`totalLiquid + totalSavings`)**:

| Tier | Nama & Material | Ambang Total Aset Minimal | Hak & Status |
| :--- | :--- | :--- | :--- |
| **Tier 1** | **Classic (`Maple`)** | `≥ Rp 0` | Terbuka otomatis sejak pendaftaran |
| **Tier 2** | **Gold (`Teak`)** | `≥ Rp 20.000.000` | Terbuka otomatis saat total saldo mencapai Rp 20 Juta |
| **Tier 3** | **Platinum (`Walnut`)** | `≥ Rp 100.000.000` | Terbuka otomatis saat total saldo mencapai Rp 100 Juta |
| **Tier 4** | **Priority Black (`Ebony`)** | `≥ Rp 1.000.000.000` | Terbuka otomatis saat total saldo mencapai Rp 1 Miliar |

### 3. Kebutuhan Fungsional Modul Kartu (`/kartu/`)
- **Integrasi Navigasi:** Diakses melalui Sub-Navigasi pilar **Tabungan** (`Kantong Tabungan · Dompet & E-Wallet · Kartu Saya`) serta pintasan dari **Beranda**, menjaga 4 tab utama Bottom Navigation tetap utuh.
- **Layar 1 (`Kartu Saya`):** Carousel kartu aktif, 4 aksi cepat (**Detail**, **Limit**, **Bekukan**, **Cetak Fisik**), serta daftar kartu aktif dengan indikator saldo sumber dana & batas bulanan.
- **Layar 2 (`Tingkatan ARTHA`):** Banner tier aktif + progress bar menuju tier berikutnya + daftar status 4 tier (*Terbuka*, *Aktif · Tier Kamu*, *Terkunci*).
- **Layar 3 (`Buat Kartu Baru`):** *Live preview* kartu saat memilih bahan kayu (`Maple`, `Teak`, `Walnut`, `Ebony`), validasi gembok tier, nama kartu, limit bulanan opsional, dan pemilihan sumber dana (`pockets`). Nama pada kartu otomatis mengambil `UserProfile.fullName`.
- **Layar 4 (`Pratinjau / Simulasi Kartu Fisik`):** Pratinjau kartu fisik berlabel material + simulasi status lokal di perangkat (dinyatakan transparan sebagai simulasi konsep PWA offline + opsi unduh gambar kartu PNG).
