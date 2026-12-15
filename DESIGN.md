# DESIGN.md (v1.1): ARTHA Personal Wealth, Wallets & Savings PWA

Dokumen ini adalah hukum visual, arsitektur informasi, dan alur interaksi (*Single Source of Truth*) **Versi 1.1** untuk seluruh komponen UI/UX **ARTHA**. Setiap halaman, komponen, warna, tipografi, ikon, dan selector DOM wajib mematuhi spesifikasi v1.1 ini tanpa pengecualian.

---

## 1. Ringkasan Evolusi Desain v1.0 ke v1.1

Versi 1.1 menyempurnakan fondasi *Private Wealth Walnut & Warm Ivory* dengan struktur navigasi cepat dan alur multi-langkah ringkas bergaya **SeaBank**:

1. **Hierarki Visual Kartu Bulanan (Anti-Fatigue)**:
   - Di v1.0, seluruh kartu bulan memakai blok coklat tua (*Dark Walnut*), sehingga terasa berat saat daftar bulan memanjang.
   - Di **v1.1**, permukaan **Dark Walnut + Bingkai Emas** dikhususkan secara eksklusif untuk **Hero Saldo Utama** dan **Kartu Bulan Aktif (`Desember 2026`)**, sedangkan kartu bulan-bulan sebelumnya (`November`, `Oktober`, `September`, dst.) menggunakan permukaan **Warm Ivory Terang (`#FFFDF9`)** berbingkai pasir/emas halus agar jauh lebih ringan dan cepat dipindai.
2. **Beranda Lebih Padat & Informatif**:
   - Menambahkan **8-Menu Quick Hub (`2 x 4`)** yang 100% fungsional secara offline (`Catat`, `Bulanan`, `Tabungan`, `Anggaran`, `Transfer`, `Tagihan`, `Laporan`, `Dompet`).
   - Mengubah daftar bulanan di Beranda menjadi **Horizontal Preview 2 Kartu** (Bulan Aktif Walnut + Bulan Lalu Terang) dengan pintasan ke halaman penuh `/bulanan/`.
   - Menambahkan section **Riwayat Terakhir** langsung di bawah Beranda.
3. **Pemisahan `Dompet` (Sumber Dana/E-Wallet) & `Tabungan` (Kantong Target) + Alur Top-Up/Transfer 3 Langkah**:
   - Terinspirasi dari alur *Top Up E-Wallet* SeaBank: pengguna dapat memantau saldo nyata di tiap sumber uang harian (*Rekening Utama*, *Dompet Tunai*, *ShopeePay*, *GoPay*, *OVO*, *DANA*) sekaligus memisahkan pos *Kantong Tabungan* (*Dana Darurat*, *Beli Laptop*, *Liburan*).
   - Alur `Transfer / Top Up Dompet` menggunakan pemilih kartu visual bergaya SeaBank (*Pilih Dompet/Kantong Tujuan* -> *Input Nominal Cepat* -> *Simpan*).
4. **Layar/Sheet `Catat Transaksi` v1.1**:
   - Dilengkapi **Header Banner Dark Walnut** (`← Catat Transaksi`), **Segmented Switcher** (`Pengeluaran` | `Pemasukan` | `Transfer` | `Utang`), kotak input nominal putih bersih (`Rp 150.000`), serta **Grid Ikon Kategori Lingkaran Emas (`3 x 2`)** yang taktil dan seragam.
   - Mendukung **Edit Transaksi** (tap baris transaksi lama untuk ubah nominal/kategori/catatan), bukan hanya hapus.

---

## 2. Color Architecture & WCAG AA Contrast Tokens

Seluruh rasio kontras teks terhadap latar belakangnya dikunci minimal **>= 4.5:1** (WCAG AA normal text) dan **>= 3.0:1** untuk batas komponen UI.

### A. Light Canvas & Card Surfaces
| CSS Variable | Hex | Peruntukan |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F7F3EC` | Latar utama seluruh halaman (*Warm Ivory Paper*) |
| `--bg-surface` | `#FFFDF9` | Permukaan kartu terang (Kartu Bulan Historis, Quick Hub Tile, Kotak Input Nominal, Kartu Kantong/Dompet, Riwayat) |
| `--bg-surface-muted` | `#EFE8DC` | Container ikon netral, latar segmented switch, track progress bar terang |
| `--border-subtle` | `#E2D7C5` | Garis batas halus 1px pada kartu terang & pemisah daftar transaksi |
| `--border-gold` | `#C9A25D` | Bingkai emas (1px - 1.5px) pada kartu Walnut, pill tahun aktif (`2026`), dan Center FAB |

### B. Signature Dark Walnut Surface (Khusus Hero, Bulan Aktif, Header Catat & Primary CTA)
| Token | Nilai | Peruntukan |
| :--- | :--- | :--- |
| `--walnut-gradient` | `linear-gradient(165deg, #3D2616 0%, #2B1A0E 55%, #21130A 100%)` | Latar Hero Card, Kartu Bulan Aktif, Header `Catat Transaksi`, dan tombol `Simpan Transaksi` |
| `--walnut-grain` | `repeating-linear-gradient(8deg, rgba(255,245,230,0.025) 0px, rgba(255,245,230,0.025) 1px, transparent 1px, transparent 5px)` | Tekstur serat kayu halus murni CSS (tanpa aset gambar eksternal agar 0ms saat offline) |
| `--walnut-rim` | `1.5px solid #C9A25D` + `inset 0 1px 0 rgba(235, 204, 142, 0.22)` | Efek bingkai emas metalik pada kartu Walnut & tombol CTA utama |
| `--walnut-ink-primary` | `#FFFDF9` | Teks putih hangat di atas permukaan Walnut (kontras > 14:1) |
| `--walnut-ink-gold` | `#E7C37A` | Angka utama saldo di atas Walnut (`Rp 28.450.000`, kontras 8.4:1) |
| `--walnut-ink-muted` | `#DECBB3` | Label sekunder (`Total Sisa Uang`, `Sisa Uang Bulan Ini`) di atas Walnut (kontras 9.1:1) |
| `--walnut-track` | `rgba(255, 253, 249, 0.14)` | Track latar progress bar di dalam kartu Walnut |
| `--gold-bar-fill` | `linear-gradient(90deg, #B88E46 0%, #E7C37A 100%)` | Isi progress bar emas (dipakai baik di kartu Walnut maupun kartu Bulan Historis terang) |

### C. Ink Hierarchy (Di Atas Latar Terang `#F7F3EC` / `#FFFDF9`)
| CSS Variable | Hex | Kontras vs `#F7F3EC` | Peruntukan |
| :--- | :--- | :--- | :--- |
| `--ink-primary` | `#1F1915` | `14.8 : 1` | Judul halaman, judul bulan historis, angka `Rp 5.200.000` di kartu terang, nama transaksi |
| `--ink-walnut-accent` | `#5A391E` | `9.6 : 1` | Angka input aktif besar (`Rp 150.000`) pada kotak `Jumlah Uang` |
| `--ink-secondary` | `#574C43` | `7.2 : 1` | Label menu Quick Hub, subjudul, kategori, input form |
| `--ink-muted` | `#75685C` | `4.75 : 1` | Tanggal transaksi, ringkasan `Pemasukan · Pengeluaran` kecil pada kartu bulan terang |

> **Larangan Kontras Rendah**: Dilarang memakai `text-slate-400`, `text-stone-400` (`#A8A29E`), atau teks abu-abu di bawah rasio `4.5:1`.

### D. Champagne-Gold Medallion & Semantic Financial Tokens
| Token | Nilai | Peruntukan |
| :--- | :--- | :--- |
| `--medallion-idle` | `linear-gradient(145deg, #F3EAD8 0%, #E4D2B2 100%)` + border `#D4B886` | Lingkaran ikon kategori (`52x52px`) kondisi normal pada layar `Catat Transaksi` |
| `--medallion-active` | `linear-gradient(145deg, #D5AE67 0%, #9F722C 100%)` + ring `2px solid #2B1A0E` | Lingkaran ikon kategori terpilih (ikon & label tegas) |
| `--pill-gold` | `linear-gradient(145deg, #DFC082 0%, #B88E46 100%)` dengan teks `#1F1915` | Badge dropdown pemilih tahun (`2026 ▾`, kontras teks `7.8:1`) |
| `--accent-bronze` | `#8C6223` | Tab aktif di Bottom Nav, chip filter aktif (`Semua` dengan teks `#FFFDF9`), wordmark `ARTHA` |
| `--semantic-income` | `#1E6B43` (tint `#E6F2EB`) | Nominal pemasukan (`+Rp 8.500.000`) & indikator tren masuk (`↗`) |
| `--semantic-expense` | `#9E3329` (tint `#F8EAE8`) | Nominal pengeluaran (`-Rp 185.000`), indikator keluar (`↓`), peringatan anggaran melebihi batas |

---

## 3. Typography & Numeric Precision

Seluruh font di-bundle lokal (`@fontsource/cormorant-garamond` & `@fontsource/plus-jakarta-sans`) dan masuk precache Service Worker agar 100% identik saat offline.

1. **Brand Wordmark (`ARTHA`)**: **Cormorant Garamond** Bold `700`, kapital, `letter-spacing: 0.06em`, warna `#8C6223`.
2. **UI Headings & Body**: **Plus Jakarta Sans** (`400`, `500`, `600`, `700`):
   - Judul Layar (`h1`): `20px` - `22px`, weight `700`, tracking `-0.02em`.
   - Judul Section (`h2`): `15px` - `16px`, weight `700`, tracking `-0.01em`.
   - Label Quick Hub (`2x4`): `11px` - `12px`, weight `600`, warna `#1F1915`, 1 baris rata tengah.
3. **Presisi Angka Rupiah (`tabular-nums`)**:
   - Wajib `tabular-nums` di seluruh angka saldo, input nominal, persentase anggaran, dan tanggal.
   - Hero Saldo & Input Nominal `Jumlah Uang`: `28px`, weight `700`, tracking `-0.02em`.
   - Angka `Sisa Uang` pada Kartu Bulan (`Bulanan`): `22px` - `24px`, weight `700` (emas `#E7C37A` di kartu bulan aktif Walnut; espresso `#1F1915` di kartu bulan historis terang).
   - Dilarang memakai `font-mono` developer maupun karakter *em dash* di seluruh UI; gunakan titik tengah (`·`), titik dua (`:`), atau tanda hubung standar (`-`).

---

## 4. iPhone X (iOS 16.x.x) Viewport, Safe Area & Touch Laws

Acuan utama adalah **iPhone X (`375px x 812px` CSS viewport, `@3x` Super Retina)** dalam mode Standalone PWA:

1. **Safe Area Notch & Home Indicator**:
   - Bagian atas halaman / Walnut Header Banner memakai `padding-top: max(16px, env(safe-area-inset-top))`.
   - Bottom Navigation Dock memakai `padding-bottom: max(12px, env(safe-area-inset-bottom))`.
   - Area konten utama memiliki `padding-bottom: 116px` agar item paling bawah tidak pernah tertutup oleh Center FAB maupun Bottom Nav.
2. **Anti Auto-Zoom Safari iOS 16**:
   - Seluruh `<input>`, `<select>`, dan `<textarea>` wajib memiliki `font-size >= 16px`.
3. **Target Sentuh Taktil**:
   - Semua kontrol interaktif (tile Quick Hub, medali kategori, tombol mata privasi, dropdown tahun/bulan, item transaksi) wajib minimal **`44px x 44px`**.

---

## 5. Arsitektur Navigasi v1.1 (Bottom Dock + 8-Menu Quick Hub)

### A. 5-Slot Bottom Dock (`<nav data-testid="bottom-nav">`)
Mengikuti struktur v1.1 dengan Center FAB yang menonjol di tengah:
1. **`Beranda`** (`/`, ikon `Home`): Ringkasan saldo, Quick Hub `2x4`, preview bulanan, dan riwayat terakhir.
2. **`Tabungan`** (`/kantong/`, ikon `Wallet`): Switcher terpadu antara **Kantong Tabungan (Target)** dan **Dompet / E-Wallet (Sumber Dana)**.
3. **`Center FAB (+)`** (`data-testid="center-fab-btn"`): Lingkaran `56x56px` Dark Walnut berbingkai cincin emas ganda (`border: 2px solid #C9A25D` + ring luar tipis `#FFFDF9`), membuka **Catat Transaksi v1.1**.
4. **`Laporan`** (`/laporan/`, ikon `BarChart3`): Ringkasan pengeluaran per kategori, status anggaran, serta akses langsung ke `Riwayat Transaksi` penuh (`/riwayat/`).
5. **`Akun`** (`/pengaturan/`, ikon `User`): Profil pengguna lokal, Cadangan & Pemulihan `.json`, Ekspor `.csv`, serta panduan PWA iPhone.

### B. 8-Menu Quick Hub di Beranda (`2 x 4` Grid, `<section data-testid="quick-hub-grid">`)
Setiap tile berupa kartu `#FFFDF9` (`rounded-2xl`, border `1px solid #E2D7C5`, tinggi minimal `74px`, ikon medali emas hangat `#8C6223` / `#574C43`, **100% fungsional offline**):

| Baris | Slot 1 | Slot 2 | Slot 3 | Slot 4 |
| :--- | :--- | :--- | :--- | :--- |
| **Atas** | **`Catat`** (Buka modal `Catat Transaksi`) | **`Bulanan`** (Ke `/bulanan/` Sisa Uang Tiap Bulan) | **`Tabungan`** (Ke `/kantong/` Kantong Target) | **`Anggaran`** (Ke `/anggaran/` Batas Kategori) |
| **Bawah** | **`Transfer`** (Alur Pindah Kantong / Top Up E-Wallet) | **`Tagihan`** (Ke `/tagihan/` Tagihan & Utang/Piutang) | **`Laporan`** (Ke `/laporan/` Grafik & Rasio) | **`Dompet`** (Ke `/dompet/` Rekening, Tunai & E-Wallet) |

---

## 6. Screen-by-Screen & User Flow Blueprint (v1.1)

### Screen 1: Beranda (`/`)
1. **Header Bersih**: Wordmark serif `ARTHA` + subjudul `Kelola Keuangan Pribadi` di kiri; tombol ikon **Privasi Saldo (Mata)** di kanan/di dalam Hero Card (tanpa lonceng notifikasi mati dan tanpa badge status teknis).
2. **Hero Balance Card (Dark Walnut)**:
   - `Total Sisa Uang` + angka emas `Rp 28.450.000` (`tabular-nums`) + toggle mata (`Rp ••••••••`).
   - 2 kolom bawah dipisah garis vertikal tipis `rgba(222,203,179,0.2)`:
     - `Total Pemasukan`: `Rp 45.200.000` + ikon panah naik hijau (`#4ADE80` / `#7AD49B` di atas latar gelap).
     - `Total Pengeluaran`: `Rp 16.750.000` + ikon panah turun terakota terang (`#F29B8E`).
3. **8-Menu Quick Hub (`2 x 4`)**: Sesuai matriks pada Bagian 5B.
4. **Preview `Sisa Uang Tiap Bulan` (2-Card Horizontal Row)**:
   - Header section: `Sisa Uang Tiap Bulan` + tautan `Lihat Semua >` menuju `/bulanan/`.
   - Grid 2 kolom berdampingan (atau horizontal snap scroll):
     - **Kartu Kiri (Bulan Aktif, mis. `Desember 2026`)**: Permukaan **Dark Walnut + Gold Rim**, `Sisa: Rp 6.750.000`, progress bar emas.
     - **Kartu Kanan (Bulan Lalu, mis. `November 2026`)**: Permukaan **Warm Ivory `#FFFDF9` + Border `#E2D7C5`**, `Sisa: Rp 5.200.000`, progress bar emas.
5. **Section `Riwayat Terakhir`**:
   - Header: `Riwayat Terakhir` + tautan `Lihat Semua >` menuju `/riwayat/`.
   - Menampilkan 3 - 4 transaksi terbaru lengkap dengan kategori, tanggal singkat (`14 Des 2026`), dan nominal `+Rp` / `-Rp`.

---

### Screen 2: Halaman Penuh `Sisa Uang Tiap Bulan` (`/bulanan/`)
1. **Header Bar**: Tombol kembali `←` + judul `Sisa Uang Tiap Bulan` di kiri + **Gold Pill Year Selector (`2026 ▾`)** di kanan.
2. **Featured Active Month Card (Paling Atas)**:
   - Memakai permukaan **Dark Walnut + Gold Rim** (`padding: 18px`, `rounded-2xl`).
   - Baris 1: Nama bulan (`Desember 2026`).
   - Baris 2: Nominal besar `Rp 6.750.000` (`24px`, `#E7C37A`) + ikon chevron kanan `>`.
   - Baris 3: Label `Sisa Uang Bulan Ini`.
   - Baris 4: `Pemasukan Rp 12.500.000 · Pengeluaran Rp 5.750.000` (`11px`, `#DECBB3`).
   - Baris 5: Progress bar emas di atas track gelap.
3. **Historical Month Cards (Bulan-Bulan Sebelumnya)**:
   - Memakai permukaan **Warm Ivory Terang (`#FFFDF9`)**, border `1px solid #E2D7C5`, shadow lembut `0 2px 10px rgba(31,25,21,0.04)`.
   - Nama bulan (`November 2026`, `Oktober 2026`, `September 2026`), nominal besar `Rp 5.200.000` (`22px`, `#1F1915`), teks `Pemasukan Rp 11.200.000 · Pengeluaran Rp 6.000.000` (`#75685C`), dan progress bar emas di atas track `#EFE8DC`.
4. **Drill-Down Interaksi**: Mengetuk kartu bulan mana pun membuka *Monthly Detail Sheet* berisi breakdown pengeluaran per kategori & transaksi bulan tersebut.

---

### Screen 3: `Catat Transaksi` v1.1 (Full/Tall Sheet dengan Walnut Header)
Terbuka saat menekan **Center FAB (`+`)**, menu **`Catat`**, atau saat mengedit transaksi yang sudah ada:
1. **Top Header Dark Walnut**:
   - Latar `--walnut-gradient` dengan garis bawah emas `1.5px solid #C9A25D`, tombol `←` tutup/kembali + judul `Catat Transaksi` (atau `Edit Transaksi`).
2. **Segmented Mode Pill Bar**:
   - Container kapsul `#EFE8DC` berbingkai `#D4B886`:
   - Tab `Pengeluaran` | `Pemasukan` | `Transfer` | `Utang` (tab aktif memakai fill **Dark Walnut `#3B2516`** dengan teks `#FFFDF9`).
3. **Kotak Input `Jumlah Uang` (`#FFFDF9`)**:
   - Kartu putih bersih `rounded-2xl` dengan shadow halus, label kecil `Jumlah Uang`, input angka format otomatis `Rp 150.000` (`28px`, bold, warna `#5A391E`, `tabular-nums`).
   - Di bawah kotak nominal terdapat deret **Chip Cepat** (`+20rb`, `+50rb`, `+100rb`, `+500rb`) agar input satu tangan tetap < 5 detik.
4. **Grid Ikon Kategori Lingkaran Emas (`3 x 2`)**:
   - 6 pilihan utama berbentuk medali lingkaran `52x52px` (`--medallion-idle`, dan `--medallion-active` saat dipilih) dengan label `12px` di bawahnya:
     - **Pengeluaran**: `Makan` (`Utensils`), `Belanja` (`ShoppingCart`), `Transport` (`Bus`), `Tagihan` (`ReceiptText`), `Hiburan` (`Gamepad2`), `Tabungan` (`PiggyBank`).
     - **Pemasukan**: `Gaji` (`Banknote`), `Bonus` (`Gift`), `Usaha` (`Store`), `Proyek` (`Briefcase`), `Bagi Hasil` (`TrendingUp`), `Lainnya` (`Wallet`).
5. **Pemilih Sumber Dana (`Dompet / Kantong`), `Tanggal & Bulan`, dan `Catatan / Keterangan`**:
   - Field input putih bersih `rounded-xl` berbingkai `#E2D7C5` dengan ikon kalender / pensil di sisi kanan.
6. **Tombol CTA Utama**:
   - Full-width `min-h-12 rounded-2xl` bergaya **Dark Walnut + Gold Rim** bertuliskan `Simpan Transaksi` (serta tombol `Hapus Transaksi` bila sedang dalam mode Edit).

---

### Screen 4: Alur 3-Langkah `Dompet & Transfer` (Inspirasi SeaBank Top-Up E-Wallet)
Memudahkan pemisahan uang nyata antara rekening, uang tunai, e-wallet harian, dan kantong tabungan:
1. **Halaman `Dompet` (`/dompet/`) & `Tabungan` (`/kantong/`)**:
   - `Dompet` menampilkan kartu sumber dana likuid harian (contoh: *Rekening SeaBank/Bank*, *Tunai*, *ShopeePay*, *GoPay*, *OVO*, *DANA*) lengkap dengan saldo masing-masing.
   - `Tabungan` menampilkan pos tabungan terpisah dengan target progres (*Dana Darurat*, *Beli Laptop*, *Liburan*).
2. **Alur `Transfer / Top Up` 3 Langkah Ringkas**:
   - **Langkah 1 (Pilih Sumber)**: Pilih dompet/kantong asal (default: *Operasional / Rekening Utama*).
   - **Langkah 2 (Grid Kartu Tujuan ala SeaBank)**: Grid kartu visual menampilkan *Dompet Terhubung* & *Kantong Tabungan* beserta saldo saat ini di tiap kartu sehingga pengguna tidak salah pilih tujuan.
   - **Langkah 3 (Nominal & Konfirmasi)**: Masukkan nominal dengan chip cepat -> simpan mutasi atomik tanpa merusak perhitungan pemasukan/pengeluaran bulanan.

---

### Screen 5: `Riwayat Transaksi` (`/riwayat/`), `Anggaran` (`/anggaran/`), `Tagihan` (`/tagihan/`), & `Laporan` (`/laporan/`)
1. **Riwayat Transaksi (`/riwayat/`)**:
   - Baris filter chip: `Semua` (aktif: `#8C6223`), `Pemasukan`, `Pengeluaran`, `Transfer`, ditambah **Filter Bulan (`Desember ▾`)**.
   - 2 kartu ringkasan: `Total Pemasukan` (`#1E6B43`) dan `Total Pengeluaran` (`#9E3329`).
   - Daftar transaksi terkelompok per tanggal (`Hari Ini`, `Kemarin`, `12 Des 2026`); **ketuk item untuk membuka mode Edit / Hapus**.
2. **Anggaran Kategori (`/anggaran/`)**:
   - Menetapkan batas pengeluaran bulanan per kategori (mis. `Makan: maks Rp 1.500.000/bulan`), lengkap dengan progress bar emas yang berubah menjadi merah terakota (`#9E3329`) ketika pemakaian melewati `85%`.
3. **Tagihan & Utang/Piutang (`/tagihan/`)**:
   - Daftar kewajiban tagihan rutin & catatan utang/piutang pribadi (contoh nama autentik: *Rangga Pratama*, *Cut Mutia*, *I Made Suardana*) dengan tombol **`Cicil / Bayar`**.
4. **Laporan (`/laporan/`)**:
   - Ringkasan komposisi pengeluaran per kategori bulan aktif, rasio tabungan (`Savings Rate %`), dan tautan cepat ke Riwayat penuh maupun Ekspor CSV.

---

## 7. Iconography, Anti-Slop Gate & Semantic DOM Matrix (v1.1)

### A. Disiplin Ikonografi & Larangan Warna Klise
- Gunakan `lucide-react` dengan `strokeWidth={1.65}` (`18px - 22px`) dan `strokeWidth={1.75}` (`16px`).
- **Dilarang keras** memakai warna `indigo-*`, `violet-*`, `purple-*`, `fuchsia-*`, efek neon blur (`blur-3xl`), `<Sparkles />`, `<Rocket />`, atau kotak ikon pelangi (*Rainbow Skittles*). Seluruh medali ikon wajib memakai keluarga warna hangat *Champagne Gold / Sand* (`#EFE8DC` & `#E4D2B2`), dengan aksen hijau `#E6F2EB` khusus indikator uang masuk dan terakota `#F8EAE8` khusus uang keluar.
- **Zero Dead Controls**: Setiap tombol dan ke-8 menu di Quick Hub wajib memiliki halaman/sheet nyata yang bekerja 100% offline.

### B. Standardized Semantic HTML5 & `data-testid` Matrix (v1.1)
| Komponen / Halaman | Elemen HTML5 | `data-testid` Wajib |
| :--- | :--- | :--- |
| Kartu Saldo Utama Beranda | `<section>` | `hero-balance-card` (`privacy-toggle-btn`, `hero-total-balance`) |
| Grid 8 Menu Cepat Beranda | `<section>` | `quick-hub-grid` (`hub-catat`, `hub-bulanan`, `hub-tabungan`, `hub-anggaran`, `hub-transfer`, `hub-tagihan`, `hub-laporan`, `hub-dompet`) |
| Preview 2 Kartu Bulanan Beranda | `<section>` | `monthly-preview-row` |
| Preview Riwayat Terakhir Beranda | `<section>` | `recent-transactions-section` |
| Halaman Sisa Uang Tiap Bulan | `<main>` / `<section>` | `monthly-page-list` (`year-pill-select`, `monthly-card-YYYY-MM`) |
| Modal / Layar Catat Transaksi v1.1 | `<section>` / `<form>` | `transaction-sheet` (`mode-tab-expense`, `mode-tab-income`, `mode-tab-transfer`, `mode-tab-debt`, `amount-input`, `category-medallion-*`, `submit-tx-btn`) |
| Kartu Kantong & Kartu Dompet | `<article>` | `pocket-card`, `wallet-card` |
| Kartu Anggaran Kategori | `<article>` | `budget-card` |
| Kartu Tagihan & Utang/Piutang | `<article>` | `debt-card` (`settle-debt-btn`) |
| Daftar Riwayat & Filter Bulan | `<section>` | `month-filter-select`, `transaction-item` |
| Navigasi Bawah & Center FAB | `<nav>` / `<button>` | `bottom-nav` (`nav-beranda`, `nav-tabungan`, `center-fab-btn`, `nav-laporan`, `nav-akun`) |
