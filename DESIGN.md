# DESIGN.md: ARTHA Personal Wealth & Savings PWA

Dokumen ini adalah hukum visual dan interaksi (*Single Source of Truth*) untuk seluruh komponen UI/UX **ARTHA**. Setiap halaman, komponen, warna, tipografi, ikon, dan selector DOM wajib mematuhi spesifikasi di dokumen ini tanpa pengecualian.

---

## 1. Design Direction & Domain Identity

- **Archetype Visual**: *Private Wealth Walnut & Warm Ivory* (perpaduan ketenangan kartu prioritas kayu walnut berbingkai emas dengan kecepatan baca ala aplikasi perbankan harian seperti SeaBank).
- **Target Perangkat Utama**: **iPhone X (iOS 16.x.x)** dalam mode **Standalone PWA** (*Add to Home Screen* via Safari, `375 x 812 pt` `@3x` OLED, 100% offline).
- **Prinsip Utama**:
  1. **Scannable dalam 2 Detik**: Sisa uang total, sisa uang per bulan, dan progres tiap kantong tabungan langsung terbaca tanpa perlu membuka sub-menu berlapis.
  2. **Input Transaksi < 5 Detik**: Seluruh pencatatan berpusat pada **Center FAB (`+`)** di jangkauan ibu jari (*thumb-zone*).
  3. **100% Jujur & Fungsional**: Nol tombol dekoratif/mati. Fitur perbankan online yang tidak relevan untuk aplikasi offline (seperti `QRIS`, `PPOB`, `Investasi`, atau lonceng notifikasi palsu) dilarang ditampilkan.

---

## 2. Color Architecture & WCAG AA Contrast Tokens

Seluruh kontras teks terhadap latar belakangnya telah dikunci minimal **>= 4.5:1** (WCAG AA normal text) dan **>= 3.0:1** untuk batas komponen UI.

### A. Light Canvas & Card Surfaces
| CSS Variable | Hex | Peruntukan |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F7F3EC` | Latar utama halaman (*Warm Ivory Paper*) |
| `--bg-surface` | `#FFFDF9` | Permukaan kartu terang (Kantong, Summary Box, Bottom Sheet, Bottom Nav) |
| `--bg-surface-muted` | `#EFE8DC` | Container ikon seragam, track progress bar terang, filter chip non-aktif |
| `--border-subtle` | `#E2D7C5` | Garis pemisah tipis (*hairline border* 1px) antar kartu & daftar transaksi |
| `--border-gold` | `#C9A25D` | Bingkai aksen emas (1px - 1.5px) pada Walnut Card, Center FAB, dan tombol outline utama |

### B. Signature Dark Walnut Surface (Hero Card & Monthly Cards)
Digunakan khusus untuk **Hero Total Sisa Uang** dan deretan **Card Sisa Uang Tiap Bulan** agar memiliki hierarki fokus yang kuat sesuai referensi desain ARTHA:

| Token | Nilai | Peruntukan |
| :--- | :--- | :--- |
| `--walnut-gradient` | `linear-gradient(165deg, #3D2616 0%, #2B1A0E 55%, #21130A 100%)` | Latar dasar kartu Walnut |
| `--walnut-grain` | `repeating-linear-gradient(8deg, rgba(255,245,230,0.025) 0px, rgba(255,245,230,0.025) 1px, transparent 1px, transparent 5px)` | Tekstur serat kayu halus murni CSS (tanpa file gambar berat agar instan saat offline) |
| `--walnut-rim` | `1.5px solid #C9A25D` + `inset 0 1px 0 rgba(235, 204, 142, 0.22)` | Efek bingkai emas metalik halus |
| `--walnut-ink-primary` | `#FFFDF9` | Judul bulan (`Desember 2026`) & angka pemasukan/pengeluaran di dalam kartu Walnut (kontras > 14:1) |
| `--walnut-ink-gold` | `#E7C37A` | Angka utama `Total Sisa Uang` pada Hero Card (kontras 8.4:1 terhadap `#21130A`) |
| `--walnut-ink-muted` | `#DECBB3` | Label sekunder (`Total Pemasukan:`, `Sisa Uang:`) di atas Walnut (kontras 9.1:1) |
| `--walnut-track` | `rgba(255, 253, 249, 0.14)` | Track latar progress bar di dalam kartu Walnut |
| `--walnut-bar-fill` | `linear-gradient(90deg, #B88E46 0%, #E7C37A 100%)` | Isi progress bar rasio sisa uang bulanan |

### C. Ink Hierarchy (Di Atas Latar Terang `#F7F3EC` / `#FFFDF9`)
| CSS Variable | Hex | Kontras vs `#F7F3EC` | Peruntukan |
| :--- | :--- | :--- | :--- |
| `--ink-primary` | `#1F1915` | `14.8 : 1` | Judul halaman, nama kantong, nama transaksi, angka saldo utama |
| `--ink-secondary` | `#574C43` | `7.2 : 1` | Subjudul, nama kategori, label form |
| `--ink-muted` | `#75685C` | `4.75 : 1` | Tanggal transaksi, target sekunder (`/ Rp 10.000.000`), label tab non-aktif |

> **Larangan Keras Kontras Rendah**: Dilarang memakai `text-slate-400`, `text-stone-400` (`#A8A29E`), atau abu-abu pucat di bawah rasio `4.5:1` untuk teks apa pun.

### D. Brand Accent & Semantic Financial Colors
| Token | Hex | Tint Surface | Peruntukan |
| :--- | :--- | :--- | :--- |
| `--accent-bronze` | `#8C6223` | `#F3EAD8` | Warna aktif tab navigasi, chip filter aktif (`#8C6223` fill dengan teks `#FFFDF9`, kontras `5.2:1`), wordmark `ARTHA` |
| `--cta-walnut` | `#2B1A0E` | `#3D2616` (active) | Tombol aksi utama (`Simpan Transaksi`, `Simpan Kantong`) dengan teks `#FFFDF9` |
| `--semantic-income` | `#1E6B43` | `#E6F2EB` | Nominal pemasukan (`+Rp 8.500.000`), badge delta positif, indikator uang masuk |
| `--semantic-expense` | `#9E3329` | `#F8EAE8` | Nominal pengeluaran (`-Rp 185.000`), status bulan `Defisit`, utang jatuh tempo |
| `--semantic-transfer` | `#8C6223` | `#F3EAD8` | Mutasi `Pindah Kantong` & cicilan piutang |

---

## 3. Typography & Numeric Formatting

Font wajib di-bundle secara lokal (`next/font/local`) dan masuk precache Service Worker agar tampilan tipografi **100% identik saat offline** tanpa request ke Google Fonts CDN.

1. **Brand Wordmark (`ARTHA`)**:
   - Font: **Cormorant Garamond** (Bold `700` / SemiBold `600`), huruf kapital, `letter-spacing: 0.06em`, warna `#8C6223`.
2. **UI Headings, Labels & Body Copy**:
   - Font: **Plus Jakarta Sans** (`400`, `500`, `600`, `700`).
   - Heading Halaman (`h1`): `22px` (`1.375rem`), weight `700`, tracking `-0.02em`, line-height `1.2`.
   - Judul Section (`h2`): `16px` (`1rem`), weight `700`, tracking `-0.01em`.
   - Body / Nama Item: `14px` - `15px`, weight `600` (judul item) / `400` (catatan).
   - Metadata / Tanggal: `12px` (`0.75rem`), weight `500`, warna `--ink-muted` (`#75685C`).
3. **Aturan Mutlak Angka Finansial (`tabular-nums`)**:
   - Seluruh angka Rupiah, persentase (`50%`), rasio, dan tanggal wajib menggunakan `font-variant-numeric: tabular-nums lining-nums` (class Tailwind `tabular-nums`).
   - Hero Nominal (`Total Sisa Uang`): `28px` (`1.75rem`), weight `700`, tracking `-0.02em`.
   - Monthly Card `Sisa Uang`: `16px`, weight `700`.
   - Format Rupiah standar Indonesia dengan titik pemisah ribuan tanpa desimal sen: `Rp 28.450.000`, `+Rp 8.500.000`, `-Rp 185.000`.
   - Mode Sensor Privasi (saat ikon mata dinonaktifkan): tampilkan `Rp ••••••••` dengan tinggi baris tetap sama agar layout kartu tidak melompat (*zero layout shift*).
   - Dilarang memakai `font-mono` developer untuk menampilkan nominal uang atau tanggal.
   - Dilarang memakai karakter *em dash* di seluruh teks antarmuka; gunakan titik dua (`:`), tanda hubung biasa (`-`), atau titik tengah (`·`).

---

## 4. iPhone X (iOS 16.x.x) Viewport, Safe Area & Ergonomics

Dimensi acuan desain adalah **iPhone X (`375px x 812px` CSS viewport)**:

```text
+---------------------------------------+  <- y = 0 (Top Edge / Notch)
|       Safe Area Top (44px inset)      |  padding-top: max(16px, env(safe-area-inset-top))
+---------------------------------------+
|  ARTHA                       [Offline]|  Header Ringkas (52px)
+---------------------------------------+
|                                       |
|     Scrollable Main Content Area      |  padding-inline: 16px
|   (pb: 112px agar aman dari FAB/Nav)  |  max-width: 430px (centered jika dibuka di desktop)
|                                       |
+---------------------------------------+
|               ( + )                   |  Center FAB: 56x56px, naik -20px dari bibir Nav
|  [Beranda] [Kantong]   [Riwayat][Data]|  Bottom Nav Content: 64px
|     Safe Area Bottom (34px inset)     |  padding-bottom: env(safe-area-inset-bottom)
+---------------------------------------+  <- y = 812 (Home Indicator Bar)
```

### Aturan Teknis iOS 16 WebKit
1. **Anti Auto-Zoom Safari**: Semua elemen `<input>`, `<select>`, dan `<textarea>` **wajib memiliki `font-size: 16px` minimal** (`text-base` atau lebih besar). Di iOS Safari, font `< 16px` memicu zoom otomatis yang merusak tampilan standalone PWA.
2. **Minimum Touch Target**: Semua elemen interaktif (tombol mata privasi, tombol `<` dan `>` pemilih tahun, chip filter, tombol edit/hapus, item navigasi) wajib berukuran minimal **`44px x 44px`** (`min-h-11 min-w-11`).
3. **Overscroll & Tap Feel**:
   - Gunakan `-webkit-tap-highlight-color: transparent` dan feedback tekan aktif (`active:scale-[0.98]` dengan transisi `120ms ease-out`).
   - Kunci scroll body belakang saat *Bottom Sheet* terbuka agar tidak terjadi *rubber-band scroll* tembus di iOS 16.

---

## 5. Navigasi Bawah & Center FAB Specification

### A. 5-Slot Bottom Dock (`<nav data-testid="bottom-nav">`)
Permukaan `#FFFDF9` dengan border atas `1px solid #E2D7C5` dan shadow lembut ke atas `0 -4px 16px rgba(31, 25, 21, 0.05)`:
1. **Slot 1**: `Beranda` (ikon `Home`, `18px`, `strokeWidth={1.65}`)
2. **Slot 2**: `Kantong` (ikon `Wallet`, `18px`, `strokeWidth={1.65}`)
3. **Slot 3 (Center)**: **Center FAB (`+`)**
4. **Slot 4**: `Riwayat` (ikon `History`, `18px`, `strokeWidth={1.65}`)
5. **Slot 5**: `Data` (ikon `ShieldCheck` atau `FolderArchive`, `18px`, `strokeWidth={1.65}`)

### B. Center FAB (`<button data-testid="center-fab-btn">`)
- **Ukuran**: Lingkaran `56px x 56px`, posisi menonjol `-20px` di atas garis atas Bottom Nav.
- **Visual**: Latar `linear-gradient(145deg, #432B1A 0%, #21130A 100%)`, bingkai `2px solid #C9A25D`, bayangan `0 8px 20px rgba(33, 19, 10, 0.28)`.
- **Ikon**: `Plus` (`24px`, `strokeWidth={2.2}`, warna `#E7C37A`). Saat Quick Action Sheet terbuka, ikon berputar `45deg` menjadi tanda tutup (`x`).

### C. Quick Action Bottom Sheet (Saat Center FAB Ditekan)
Muncul dari bawah dengan backdrop `rgba(20, 14, 10, 0.45)` dan menampilkan **4 Pilihan Input Cepat** berbentuk grid `2 x 2` bertarget sentuh besar (`min-h-[76px]` per kartu):
1. **Pengeluaran** (`data-testid="fab-action-expense"`): Catat uang keluar dari kantong tertentu.
2. **Pemasukan** (`data-testid="fab-action-income"`): Catat gaji, bonus, atau dana masuk.
3. **Pindah Kantong** (`data-testid="fab-action-transfer"`): Alokasikan dana dari Saldo Utama ke Kantong Tabungan (atau antar kantong).
4. **Utang / Piutang** (`data-testid="fab-action-debt"`): Catat pinjaman/piutang baru atau cicilan pelunasan.

Setelah memilih salah satu aksi, sheet bertransisi mulus ke **Form Input Cepat**:
- Display angka Rupiah besar (`32px`, `tabular-nums`) di bagian atas.
- Baris **Chip Nominal Cepat**: `+20rb`, `+50rb`, `+100rb`, `+500rb` untuk tambah nominal instan dengan satu jempol.
- Pemilih **Kantong Sumber/Tujuan** (horizontal pill selector).
- Pemilih **Kategori** + input tanggal (default hari ini) + catatan singkat.

---

## 6. Screen-by-Screen Layout Blueprint

### Screen 1: Beranda (`/`)
1. **Top Bar (`<header>`)**:
   - Kiri: Wordmark serif `ARTHA` + subteks `Kelola Keuangan Pribadi`.
   - Kanan: Pill status ringkas `Data Lokal Aman` / pintasan cadangkan (menggantikan ikon lonceng notifikasi kosong).
2. **Hero Balance Card (`<section data-testid="hero-balance-card">`)**:
   - Permukaan Dark Walnut berbingkai emas (`rounded-2xl`, padding `20px`).
   - Baris atas: Label `Total Sisa Uang` + tombol ikon mata `aria-label="Sembunyikan atau tampilkan nominal"` (`44x44px` hit area).
   - Angka utama emas `#E7C37A` (`Rp 28.450.000`).
   - Baris bawah 2 kolom terpisah garis tipis `rgba(222,203,179,0.18)`: `Total Pemasukan` (bulan aktif) dan `Total Pengeluaran` (bulan aktif).
3. **Ringkasan 2 Kartu Asimetris/Pendamping**:
   - Kartu Kiri (`Kantong Tabungan`): Menampilkan total dana yang sudah dipisahkan di kantong + progress bar emas ringkas -> klik menuju `/kantong`.
   - Kartu Kanan (`Utang & Piutang`): Menampilkan sisa piutang belum cair / sisa utang aktif -> klik menuju daftar utang/piutang.
4. **Section `Sisa Uang Tiap Bulan` (`<section data-testid="monthly-cards-section">`)**:
   - Header: Judul `Sisa Uang Tiap Bulan` di kiri + pemilih tahun `< 2026 >` (`border: 1px solid #C9A25D`, `rounded-lg`) di kanan.
   - Daftar `<article data-testid="monthly-card-YYYY-MM">` bertema **Dark Walnut**:
     - Baris 1: Nama Bulan (`Desember 2026`) + Badge Status kapsul emas (`Aktif`, `Hemat`, atau terakota untuk `Defisit`).
     - Baris 2: `Sisa Uang: Rp 5.820.000`.
     - Baris 3: Progress bar emas (lebar proporsional terhadap rasio uang tersisa dari pemasukan bulan itu).
     - Baris 4: `Pemasukan Rp 8.500.000` (kiri) dan `Pengeluaran Rp 2.680.000` (kanan).
   - **Interaksi**: Tap kartu bulan membuka *Monthly Detail Bottom Sheet* berisi breakdown pengeluaran per kategori dan daftar transaksi khusus bulan tersebut.

### Screen 2: Kantong Tabungan (`/kantong`)
1. **Header Ringkasan**: Label `Total Dana di Kantong` + angka besar `#1F1915` (`28px`, `tabular-nums`).
2. **Daftar Kantong (`<section data-testid="pocket-list">`)**:
   - Setiap `<article data-testid="pocket-card">` memakai latar `#FFFDF9`, border `1px solid #E2D7C5`, `rounded-2xl`, padding `16px`.
   - Ikon kantong berada dalam frame tunggal seragam `#EFE8DC` (`40x40px`, `rounded-xl`, warna ikon `#574C43`, `strokeWidth={1.65}`).
   - Menampilkan Nama Kantong (`Dana Darurat`, `Kebutuhan Bulanan`, `Beli Laptop`), nominal `Rp 5.000.000` (dan `/ Rp 10.000.000` + persentase `50%` bila kantong memiliki target), serta progress bar emas.
   - Tombol aksi cepat pada kartu: `Isi / Pindah` dan `Edit`.
3. **Tombol Tambah**: `<button data-testid="create-pocket-btn">` bergaya outline emas (`bg-[#F3EAD8]/60 border border-[#C9A25D] text-[#574C43] font-semibold rounded-2xl min-h-12 w-full`) bertuliskan `+ Buat Kantong Baru`.

### Screen 3: Riwayat & Utang/Piutang (`/riwayat`)
1. **Mode Switcher & Filter Pills**:
   - Baris chip horizontal scrollable: `Semua` (aktif: fill `#8C6223`, teks `#FFFDF9`), `Pemasukan`, `Pengeluaran`, `Pindah Kantong`, `Utang/Piutang`.
2. **2 Kartu Stat Filter**:
   - Kiri: `Total Pemasukan` (angka hijau `#1E6B43`).
   - Kanan: `Total Pengeluaran` (angka merah terakota `#9E3329`).
3. **Daftar Transaksi Harian**:
   - Dikelompokkan per tanggal dengan `<time dateTime="2026-12-14">Hari Ini (14 Des 2026)</time>`.
   - Tiap item menampilkan ikon kategori netral, judul/kategori, nama kantong terkait, dan nominal bertanda `+Rp` (`#1E6B43`) atau `-Rp` (`#9E3329`).
   - Saat chip `Utang/Piutang` dipilih, menampilkan kartu utang/piutang aktif lengkap dengan nama pihak (contoh autentik: *Rangga Pratama*, *Cut Mutia*), sisa tagihan, jatuh tempo, dan tombol **`Cicil / Lunasi`**.

### Screen 4: Data & Pengaturan (`/pengaturan`)
Menggunakan bahasa konsumen yang jelas (tanpa istilah teknis internal seperti *IndexedDB*, *Dexie*, atau *Service Worker*):
1. **Kartu Cadangan Data**:
   - Indikator `Terakhir dicadangkan: <tanggal>` (atau peringatan halus jika belum pernah backup).
   - Tombol utama: **`Simpan Cadangan ke iPhone (.json)`** -> mengunduh/membagikan file ke aplikasi *Files* iOS.
   - Tombol sekunder: **`Pulihkan dari File Cadangan`** -> memilih file `.json` dari *Files*.
2. **Ekspor Laporan**:
   - Tombol **`Unduh Rekap Transaksi (.csv)`** untuk dibuka di Apple Numbers atau Excel.
3. **Privasi & Pemasangan**:
   - Pengaturan **Kunci PIN Lokal** (opsional 4 digit).
   - Panduan singkat 3 langkah memasang aplikasi ke Home Screen Safari iPhone X.

---

## 7. Iconography, Anti-Slop Bans & Semantic DOM Rules

### A. Aturan Ikonografi (`lucide-react`)
- Gunakan `strokeWidth={1.65}` untuk ikon ukuran `18px - 22px`, dan `strokeWidth={1.75}` untuk ikon `16px`.
- **Dilarang keras** memakai `<Sparkles />`, `<Wand2 />`, `<Rocket />`, `<Zap />`, atau `<Bot />`.
- **Dilarang keras** membuat *Rainbow Skittles Icon Boxes* (kotak ikon warna-warni pastel berbeda di tiap kartu seperti ungu, pink, biru, kuning). Gunakan satu container hangat seragam (`#EFE8DC` dengan ikon `#574C43` atau `#8C6223`).
- Semua ikon dekoratif di sebelah teks wajib diberi `aria-hidden="true"`. Tombol khusus ikon wajib punya `aria-label` bahasa Indonesia.

### B. Hard-Blocked Colors & Visual Clichés (Anti-Purple Gate)
- **Dilarang total** menggunakan warna keluarga `indigo-*`, `violet-*`, `purple-*`, `fuchsia-*`, atau hex `#4f46e5`, `#6366f1`, `#7c3aed`, `#8b5cf6`, `#a855f7`.
- **Dilarang total** menggunakan *blurred glowing orbs* (`blur-3xl`), teks judul bergradasi pelangi (`bg-clip-text text-transparent`), atau eyebrow pill bertumpuk di atas setiap judul section.

### C. Semantic HTML5 & Standardized `data-testid` Matrix
Dilarang membuat *div soup*. Gunakan landmark HTML5 (`<header>`, `<main>`, `<section>`, `<article>`, `<nav>`, `<time>`) dengan atribut `data-testid` baku berikut untuk pengujian otomatis:

| Komponen / Elemen | Elemen HTML5 | `data-testid` Wajib |
| :--- | :--- | :--- |
| Kartu Saldo Utama Beranda | `<section>` | `hero-balance-card` |
| Tombol Sensor Saldo (Ikon Mata) | `<button>` | `privacy-toggle-btn` |
| Angka Total Sisa Uang | `<p>` / `<strong>` | `hero-total-balance` |
| Pemilih Tahun Bulanan | `<div>` / `<nav>` | `year-stepper` (`year-prev-btn`, `year-next-btn`) |
| Kartu Sisa Uang Bulanan | `<article>` | `monthly-card-YYYY-MM` (mis. `monthly-card-2026-12`) |
| Navigasi Bawah | `<nav>` | `bottom-nav` (`nav-beranda`, `nav-kantong`, `nav-riwayat`, `nav-pengaturan`) |
| Tombol Center FAB (`+`) | `<button>` | `center-fab-btn` |
| Sheet Pilihan Cepat FAB | `<section>` / `<dialog>` | `quick-action-sheet` |
| Form Input Transaksi | `<form>` | `transaction-form` (`amount-input`, `pocket-select`, `submit-tx-btn`) |
| Kartu Kantong Tabungan | `<article>` | `pocket-card` |
| Tombol Buat Kantong Baru | `<button>` | `create-pocket-btn` |
| Baris Item Riwayat Transaksi | `<article>` | `transaction-item` |
| Tombol Backup & Restore | `<button>` | `export-json-btn`, `import-json-input`, `export-csv-btn` |
