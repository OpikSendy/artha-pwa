# DESIGN.md (v1.3.1): ARTHA Personal Wealth, Transparent Allocation & Context-Focused UX

Dokumen ini adalah hukum visual, arsitektur informasi, dan alur interaksi (*Single Source of Truth*) **Versi 1.3.1** (dibangun di atas fondasi v1.1–v1.3) untuk seluruh komponen UI/UX **ARTHA**. Setiap halaman, alur pembuka, warna, tipografi, logo, ikon, dan selector DOM wajib mematuhi spesifikasi ini tanpa pengecualian.

---

## 1. Ringkasan Evolusi Desain ke Versi 1.2

Versi 1.2 memperluas fondasi v1.1 (*Private Wealth Walnut & Warm Ivory*, *8-Menu Quick Hub*, *SPA No-Reload*, dan *Custom `<ArthaSelect />`*) dengan **Identitas Logo Resmi** serta **Gerbang Pengalaman Pengguna Awal (*First-Time & Returning Auth Flow*)** yang tetap bekerja **100% offline**:

1. **Integrasi & Optimasi Logo Resmi (`artha-logo`)**:
   - Mengadopsi emblem resmi **ARTHA** (squircle kayu walnut berbingkai emas dengan monogram `'A'` emas bertekstur, koin bintang, dan panah pertumbuhan).
   - File sumber `public/icons/artha-logo.jpeg` (`2.17 MB`) wajib diproses menjadi aset ringan teroptimasi (`artha-logo-ui.webp` / `.png` `< 40 KB` tanpa margin putih luar) untuk Splash Screen & Header Login, serta di-crop penuh (*full-bleed*) menjadi `apple-touch-icon.png` (`180x180`), `icon-192.png`, dan `icon-512.png` agar ikon di Home Screen iPhone X tidak memiliki pinggiran putih.
2. **Splash Screen Berkelas Prioritas**:
   - Latar penuh tekstur kayu **Dark Walnut** vertikal dengan garis bingkai emas tipis di sekeliling layar (`inset: 12px`), menampilkan emblem resmi `ARTHA`, wordmark serif emas, dan indikator muat emas tipis selama inisialisasi database lokal (`~600ms`, cepat dan tidak menahan pengguna secara artifisial).
3. **3-Slide Interactive Onboarding (Khusus Pengguna Pertama)**:
   - Hanya muncul jika belum ada profil akun lokal di perangkat.
   - Menampilkan 3 proposisi nilai utama ARTHA (*Pantau Sisa Uang Tiap Bulan*, *Catat Transaksi Lebih Cepat*, *Atur Target Tabunganmu*) menggunakan ilustrasi komposisi kartu vektor/CSS tajam (ringan KB untuk precache offline), tombol `Lewati` di kanan atas, indikator titik progres emas, dan tombol aksi `Daftar Sekarang` / `Masuk`.
4. **Sistem Akun Lokal, Wizard Daftar 3 Langkah & PIN Cepat (100% Offline-Authentic)**:
   - **Adaptasi Jujur Tanpa Server Cloud**: Seluruh kredensial (`Kata Sandi` & opsional `PIN 6 Digit`) di-hash secara lokal menggunakan **Web Crypto API (`SHA-256` / `PBKDF2`)** di IndexedDB, tidak pernah disimpan dalam bentuk teks telanjang (*plaintext*).
   - **Pengganti Tombol OAuth Online**: Karena tombol *"Masuk dengan Google"* membutuhkan koneksi internet & server OAuth (yang akan menjadi tombol mati saat offline), slot sekunder pada layar `Masuk` diganti dengan fitur yang benar-benar krusial bagi pengguna PWA iOS: **`Pulihkan Akun dari Cadangan (.json)`**, sehingga pengguna dapat langsung memulihkan akun beserta seluruh riwayat tabungannya dari aplikasi *Files* iPhone.
   - **Personalisasi Siklus Keuangan di Langkah 3 Pendaftaran**: Pengguna langsung dapat mengisi **`Saldo Awal Bulan Ini`**, memilih **`Tanggal Mulai Bulanan`** (`Tgl 1`, `Tgl 25`, `Tgl 28` mengikuti siklus gajian), dan menetapkan **`Target Sisa Bulanan`**.

---

## 2. State Machine Alur Masuk Aplikasi (v1.2)

```mermaid
flowchart TD
    Boot["Buka Aplikasi (Home Screen iPhone X)"] --> Splash["Splash Screen Walnut & Gold (~600ms)"]
    Splash --> CheckProfile{"Profil Lokal Ada di IndexedDB?"}

    CheckProfile -->|"Belum Ada (Pengguna Baru)"| Onboarding["Onboarding 3 Slide (Bisa Lewati)"]
    Onboarding -->|"Daftar Sekarang"| Reg1["Daftar Langkah 1: Buat Akun Baru"]
    Reg1 --> Reg2["Daftar Langkah 2: Kata Sandi & Toggle PIN 6 Digit"]
    Reg2 --> Reg3["Daftar Langkah 3: Saldo Awal, Siklus Tgl, Target Sisa"]
    Reg3 -->|"Selesai & Mulai / Atur Nanti"| Beranda["Beranda Utama ARTHA (Sesi Terbuka)"]

    Onboarding -->|"Masuk / Sudah Punya Backup"| Login["Halaman Masuk (Email + Kata Sandi / Pulihkan .json)"]

    CheckProfile -->|"Sudah Ada & Sesi Terkunci"| CheckPin{"PIN 6 Digit Aktif?"}
    CheckPin -->|"Ya"| PinPad["Layar Cepat PIN 6 Digit (atau Pilih Kata Sandi)"]
    CheckPin -->|"Tidak"| Login
    PinPad -->|"Valid"| Beranda
    Login -->|"Valid / Restore Sukses"| Beranda

    CheckProfile -->|"Sudah Ada & Sesi Aktif"| Beranda
    Beranda -->|"Ketuk Kunci Aplikasi di Tab Akun"| CheckPin
```

---

## 3. Color Architecture & WCAG AA Contrast Tokens

Seluruh rasio kontras teks terhadap latar belakangnya dikunci minimal **>= 4.5:1** (WCAG AA normal text) dan **>= 3.0:1** untuk batas komponen UI.

### A. Light Canvas & Card Surfaces
| CSS Variable | Hex | Peruntukan |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F7F3EC` | Latar utama halaman Onboarding, Login, Daftar, dan seluruh layar aplikasi (*Warm Ivory Paper*) |
| `--bg-surface` | `#FFFDF9` | Permukaan kartu terang, field input form putih bersih, kartu Saldo Awal, popover `<ArthaSelect />` |
| `--bg-surface-muted` | `#EFE8DC` | Track progress bar langkah pendaftaran, container ikon netral, segmented switch |
| `--border-subtle` | `#E2D7C5` | Garis batas halus 1px pada input form, kartu terang, & pemisah daftar transaksi |
| `--border-gold` | `#C9A25D` | Bingkai emas (1px - 1.5px) pada Splash frame, kartu Walnut, kartu Saldo Awal, dan Center FAB |

### B. Signature Dark Walnut Surface (Splash, Hero, Bulan Aktif, Header Catat & Primary CTA)
| Token | Nilai | Peruntukan |
| :--- | :--- | :--- |
| `--walnut-splash` | `linear-gradient(180deg, #432A18 0%, #2B1A0E 50%, #1D1008 100%)` | Latar penuh Splash Screen dengan serat kayu vertikal halus |
| `--walnut-gradient` | `linear-gradient(165deg, #3D2616 0%, #2B1A0E 55%, #21130A 100%)` | Latar Hero Card, Kartu Bulan Aktif, Header `Catat Transaksi`, serta tombol utama (`Lanjut`, `Masuk`, `Daftar Sekarang`, `Selesai & Mulai`) |
| `--walnut-rim` | `1.5px solid #C9A25D` + `inset 0 1px 0 rgba(235, 204, 142, 0.22)` | Efek bingkai emas metalik pada kartu Walnut & tombol CTA utama |
| `--walnut-ink-primary` | `#FFFDF9` | Teks putih hangat di atas permukaan Walnut (kontras > 14:1) |
| `--walnut-ink-gold` | `#E7C37A` | Wordmark `ARTHA` di Splash & angka utama saldo di Hero Card (kontras 8.4:1) |
| `--walnut-ink-muted` | `#DECBB3` | Subjudul `Kelola Keuangan Pribadi` di Splash & label sekunder di atas Walnut |
| `--gold-bar-fill` | `linear-gradient(90deg, #B88E46 0%, #E7C37A 100%)` | Isi progress bar wizard pendaftaran (`Langkah 1-3`), shimmer bar Splash, dan progress bar kartu bulanan |

### C. Ink Hierarchy & Form Controls (Di Atas Latar Terang `#F7F3EC` / `#FFFDF9`)
| Token | Hex | Kontras vs `#F7F3EC` | Peruntukan |
| :--- | :--- | :--- | :--- |
| `--ink-primary` | `#1F1915` | `14.8 : 1` | Judul Onboarding, `Selamat Datang`, `Buat Akun Baru`, label input form, nilai input teks |
| `--ink-walnut-accent` | `#5A391E` | `9.6 : 1` | Angka input besar (`Rp 5.000.000` pada `Saldo Awal Bulan Ini` & `Rp 150.000` pada `Jumlah Uang`) |
| `--ink-secondary` | `#574C43` | `7.2 : 1` | Deskripsi Onboarding, subjudul langkah pendaftaran, checklist syarat kata sandi |
| `--ink-muted` | `#75685C` | `4.75 : 1` | Indikator `Langkah 1 dari 3`, placeholder input yang tetap terbaca jelas |
| `--accent-bronze` | `#8C6223` | `4.9 : 1` | Tombol teks `Lewati`, `Lupa Kata Sandi?`, `Daftar`, `Atur Nanti`, pill siklus aktif (`Tgl 25`), toggle switch ON |

> **Larangan Kontras Rendah & Larangan Nama Klise**:
> 1. Dilarang memakai `text-slate-400` / `text-stone-400` di bawah rasio kontras `4.5:1`.
> 2. **Dilarang keras** menggunakan nama placeholder klise AI seperti `"Budi Santoso"`, `"Siti Aminah"`, atau `"John Doe"` pada contoh input `Nama Lengkap` maupun data uji. Gunakan nama Indonesia yang autentik dan beragam seperti `"Bagus Tri Wicaksono"`, `"Satjan Lingga"`, `"Cut Mutia"`, atau `"Ni Luh Putu"`.

---

## 4. Brand Asset, Typography & UI Control Standards

### A. Brand Emblem (`artha-logo`)
- **Sumber**: `public/icons/artha-logo.jpeg` diproses menjadi:
  - `public/icons/artha-emblem.png` (atau `.webp`, ukuran `256x256`, sudut `rounded-[24%]`, tanpa margin putih luar, ukuran file `< 40 KB`) untuk ditampilkan di Splash Screen (`112x112px`) dan Halaman Masuk (`76x76px`).
  - `public/icons/apple-touch-icon.png` (`180x180`), `icon-192.png`, `icon-512.png` hasil *center-crop* penuh di dalam area kayu walnut agar tampil rapi di Home Screen iOS 16.

### B. Tipografi & Aturan Angka
- **Wordmark (`ARTHA`)**: **Cormorant Garamond** Bold `700`, kapital, `letter-spacing: 0.06em`.
- **UI Headings, Onboarding & Form**: **Plus Jakarta Sans** (`400`, `500`, `600`, `700`) ter-bundle lokal:
  - Judul Onboarding & Wizard (`h1`): `22px` - `24px`, weight `700`, tracking `-0.02em`, line-height `1.22`.
  - Seluruh nominal Rupiah, PIN, persentase, dan tanggal wajib memakai `tabular-nums`.
  - Dilarang memakai `font-mono` developer maupun karakter *em dash* di seluruh UI.

### C. Custom Controls & Spacing Laws
1. **No-Scrollbar Global**: Visual scrollbar dinonaktifkan (`scrollbar-width: none`, `::-webkit-scrollbar { display: none }`) di seluruh container.
2. **Custom Picker (`<ArthaSelect />`)**: Dilarang memakai tag `<select>` bawaan OS. Seluruh pilihan dropdown wajib memakai komponen custom `<ArthaSelect />` berpermukaan `#FFFDF9` dengan highlight item aktif `#3B2516`.
3. **Anti-Clipped Card/Chip Bars**: Setiap baris pill/chip horizontal wajib memakai `-mx-4 flex gap-2.5 overflow-x-auto px-4 py-2` agar bayangan, border, dan teks tidak terpotong.
4. **iPhone X Safe Area & Anti-Zoom**: Viewport acuan `375 x 812 px`, wajib `safe-top` / `safe-bottom`, target sentuh minimal `44 x 44 px`, dan seluruh `<input>` memiliki `font-size >= 16px` agar Safari iOS 16 tidak melakukan zoom otomatis.

---

## 5. Blueprint Layar Baru Versi 1.2 (Splash, Onboarding, Login & Daftar)

> **Catatan Navigasi**: Selama pengguna berada di layar **Splash**, **Onboarding**, **Login**, **PIN Unlock**, atau **Daftar**, **5-Slot Bottom Dock & Center FAB disembunyikan** agar fokus layar penuh 100%.

### Layar 0: Splash Screen (`data-testid="splash-screen"`)
- **Visual**: Latar penuh `--walnut-splash` dengan bingkai garis emas dalam (`inset-3 rounded-[28px] border border-[#C9A25D]/65`).
- **Konten Tengah**:
  - Emblem resmi `artha-emblem.png` (`112x112px`, `rounded-[26px]`, shadow `0 16px 36px rgba(0,0,0,0.45)`).
  - Wordmark `ARTHA` (`30px`, Cormorant Garamond Bold, `#E7C37A`) + subjudul `Kelola Keuangan Pribadi` (`13px`, `#DECBB3`).
- **Konten Bawah**:
  - Track tipis (`w-44 h-1.5 rounded-full bg-[#FFFDF9]/12 border border-[#C9A25D]/30`) dengan kilau emas bergerak (`--gold-bar-fill`).
  - Durasi transisi halus `~600ms` setelah pembacaan status profil IndexedDB selesai.

---

### Layar 1: Onboarding 3 Slide (`data-testid="onboarding-view"`)
- **Top Bar**: Tombol `Lewati` di kanan atas (`data-testid="onboarding-skip-btn"`, `min-h-11 px-3 text-xs font-bold text-[#8C6223]`) pada Slide 1 & 2.
- **Area Ilustrasi Tengah (Komposisi UI Taktil Murni CSS/SVG Tanpa Gambar Berat)**:
  - **Slide 1 (`Pantau Sisa Uang Tiap Bulan`)**: Susunan kartu mini miring/berlapis yang merepresentasikan kartu *Desember Rp 6.750.000* (Walnut) di atas *November Rp 5.200.000* & *Oktober Rp 5.550.000* (Ivory) lengkap dengan aksen grafik naik emas.
    - Deskripsi: *"Lihat sisa saldo, pemasukan, dan pengeluaran bulanan dalam satu tampilan rapi."*
  - **Slide 2 (`Catat Transaksi Lebih Cepat`)**: Siluet bingkai layar dengan 3 kapsul kategori melayang (`Makan`, `Belanja`, `Transport`) dan medali tombol `+` Walnut-Emas.
    - Deskripsi: *"Cukup sekali sentuh untuk mencatat pengeluaran dan pemasukan harianmu."*
  - **Slide 3 (`Atur Target Tabunganmu`)**: Ilustrasi brankas/kantong emas bersama dompet terpisah dan grafik pertumbuhan.
    - Deskripsi: *"Wujudkan rencana keuanganmu dengan kantong tabungan yang terukur."*
- **Footer Navigasi**:
  - **Indikator 3 Titik**: Titik aktif berupa cincin/kapsul emas `#C9A25D`, titik lainnya `#DECBB3`.
  - **Slide 1 & 2**: 1 tombol penuh Walnut+Gold **`Lanjut`** (`data-testid="onboarding-next-btn"`).
  - **Slide 3**: 2 tombol bertumpuk:
    1. Primary Walnut+Gold: **`Daftar Sekarang`** (`data-testid="onboarding-register-btn"`).
    2. Secondary Outlined Ivory (`bg-[#FFFDF9] border border-[#C9A25D] text-[#1F1915]`): **`Masuk`** (`data-testid="onboarding-login-btn"`).

---

### Layar 2: Halaman Masuk (`data-testid="login-view"`) & Quick PIN Unlock (`data-testid="pin-unlock-view"`)

#### A. Halaman `Selamat Datang` (Login Email & Kata Sandi)
1. **Header**: Emblem `artha-emblem.png` (`76x76px`) di tengah atas, wordmark `ARTHA`, subteks `Kelola Keuangan Pribadi`, diikuti judul `Selamat Datang` (`22px`, bold) dan `Masuk untuk kelola keuanganmu`.
2. **Form Input**:
   - `Email`: Input `#FFFDF9` berbingkai `#E2D7C5` (`placeholder="nama@email.com"`).
   - `Kata Sandi`: Input password dengan tombol ikon mata (`min-h-11 min-w-11`) untuk lihat/sembunyikan sandi.
   - Tautan kanan: `Lupa Kata Sandi?` (membuka sheet *Reset Sandi Lokal* menggunakan verifikasi PIN 6 Digit atau Kode Pemulihan akun).
3. **Tombol Aksi**:
   - Primary Walnut+Gold: **`Masuk`** (`data-testid="login-submit-btn"`).
   - Pembatas garis tipis dengan teks `atau`.
   - Secondary Ivory Button: **`Pulihkan dari File Cadangan (.json)`** (`data-testid="login-restore-btn"`) untuk memulihkan akun & seluruh transaksi langsung dari *Files* iPhone secara offline.
   - Footer teks: `Belum punya akun?` **`Daftar`** (`data-testid="goto-register-btn"`).

#### B. Quick PIN 6-Digit Unlock (Jika Pengguna Mengaktifkan PIN)
- Menampilkan emblem `ARTHA`, sapaan `Halo, <Nama Panggilan>`, 6 bulatan indikator PIN emas, keypad numerik taktil `3 x 4` (`min-h-14` per tombol angka), serta tautan bawah `Masuk dengan Kata Sandi`.

---

### Layar 3: Wizard Daftar 3 Langkah (`data-testid="register-view"`)
Memiliki header seragam di bagian atas: tombol kembali `←` di kiri, teks `Langkah X dari 3` di kanan, dan **Gold Progress Bar** penuh (`h-2.5 rounded-full bg-[#EFE8DC]` dengan fill `--gold-bar-fill` selebar `33%`, `66%`, `100%`).

#### Langkah 1 dari 3: `Buat Akun Baru`
- Subjudul: *"Masukkan data dasarmu terlebih dahulu."*
- Field:
  1. `Nama Lengkap` (`placeholder="Contoh: Bagus Tri Wicaksono"`, wajib diisi).
  2. `Email` (`placeholder="nama@email.com"`, wajib format email valid).
  3. `Nomor HP (Opsional)` (`inputMode="tel"`, `placeholder="0812-xxxx-xxxx"`).
- Checkbox Persetujuan (`min-h-11` area klik): *"Saya menyetujui penyimpanan data keuangan secara lokal di perangkat ini"*.
- CTA Bawah: **`Lanjut`** (Walnut+Gold).

#### Langkah 2 dari 3: `Amankan Akunmu`
- Subjudul: *"Buat kata sandi yang kuat untuk akunmu."*
- Field:
  1. `Kata Sandi` + tombol mata show/hide.
  2. `Konfirmasi Kata Sandi` + tombol mata show/hide.
- **Kotak Checklist Validasi Real-Time (`#FFFDF9`, border `#E2D7C5`)**:
  - `✓ Minimal 8 karakter` (berubah hijau `#1E6B43` saat terpenuhi)
  - `✓ Kombinasi huruf dan angka` (berubah hijau `#1E6B43` saat terpenuhi)
- **Kartu Toggle `Aktifkan PIN 6 Digit`**:
  - Switch iOS bergaya emas (`#C9A25D` saat aktif).
  - Bila diaktifkan, muncul field input **PIN 6 Digit** (`inputMode="numeric"`, `maxLength={6}`) tepat di bawahnya beserta **Kode Pemulihan Lokal** singkat untuk cadangan lupa sandi.
- CTA Bawah: **`Lanjut`** (Walnut+Gold).

#### Langkah 3 dari 3: `Atur Dompet Awal`
- Subjudul: *"Siapkan saldo untuk kartu bulananmu."*
- Field:
  1. **Kartu Fokus `Saldo Awal Bulan Ini`**:
     - Kartu putih `#FFFDF9` berbingkai `#C9A25D`, label tengah `Saldo Awal Bulan Ini`, nominal besar `Rp 5.000.000` (`28px`, bold `#8C6223` / `#5A391E`, `tabular-nums`) + chip cepat (`+500rb`, `+1jt`, `+5jt`).
     - Jika diisi `> Rp 0`, otomatis mengisi saldo `Rekening Utama` sekaligus mencatat transaksi `Saldo Awal` agar kartu bulan aktif langsung terbentuk.
  2. **`Tanggal Mulai Bulanan` (Siklus Gajian)**:
     - 3 tombol pill sejajar: **`Tgl 1`**, **`Tgl 25`**, **`Tgl 28`** (pill aktif memakai gradasi emas/bronze `#8C6223` dengan teks `#FFFDF9`).
  3. **`Target Sisa Bulanan`**:
     - Input nominal `#FFFDF9` (`placeholder="Rp 1.500.000"`), disimpan di profil untuk menjadi acuan indikator `Hemat` pada kartu bulanan & halaman Laporan.
- **Footer Aksi**:
  - Primary Walnut+Gold: **`Selesai & Mulai`** (`data-testid="register-finish-btn"`).
  - Secondary Link di bawahnya: **`Atur Nanti`** (`data-testid="register-skip-setup-btn"`, menyimpan akun dengan saldo awal `Rp 0` dan langsung masuk ke Beranda).

---

## 6. Layar Inti Aplikasi (Tetap Konsisten dengan v1.1 + Integrasi Profil v1.2)

1. **Beranda (`/`)**: Menampilkan sapaan halus `Halo, <Nama Panggilan>` di subheader `ARTHA`, Hero Balance Card Dark Walnut, **8-Menu Quick Hub (`2x4`)**, Preview **2 Kartu Bulanan** (Walnut + Ivory), dan **Riwayat Terakhir**.
2. **Bulanan (`/bulanan/`)**: Pemilih tahun `<ArthaSelect variant="gold" />`, kartu Bulan Aktif Dark Walnut (dengan indikator progres terhadap `Target Sisa Bulanan` jika diatur), dan kartu bulan historis Warm Ivory.
3. **Catat & Edit Transaksi (`TransactionFormSheet`)**: Header Dark Walnut, Segmented Switcher (`Pengeluaran`, `Pemasukan`, `Transfer`, `Utang`), kotak `Jumlah Uang`, dan Grid `3x2` Medali Kategori Champagne-Gold.
4. **Tabungan (`/kantong/`) & Dompet (`/dompet/`)**: Pemisahan kantong target vs sumber dana e-wallet/rekening + alur Transfer 3 Langkah ala SeaBank.
5. **Anggaran (`/anggaran/`), Tagihan (`/tagihan/`), Laporan (`/laporan/`), & Riwayat (`/riwayat/`)**: Lengkap dengan `<ArthaSelect />` filter bulan dan bar chip horizontal anti-terpotong.
6. **Akun & Data (`/pengaturan/`) — Diperbarui di v1.2**:
   - **Kartu Profil Pengguna**: Menampilkan avatar inisial/emblem, `Nama Lengkap`, `Email`, siklus `Mulai Tanggal <X>`, `Target Sisa Bulanan`, serta tombol `Edit Profil` dan tombol **`Kunci Aplikasi (Keluar)`** (`data-testid="lock-app-btn"`).
   - **Keamanan Lokal**: Ubah Kata Sandi / Aktifkan atau Ubah PIN 6 Digit.
   - **Cadangan & Ekspor**: `Simpan Cadangan ke iPhone (.json)` (kini ikut menyertakan profil & pengaturan siklus, tanpa membocorkan sesi terbuka), `Pulihkan dari File Cadangan`, dan `Unduh Rekap Transaksi (.csv)`.

---

## 7. Anti-Slop Gate & Standardized Semantic `data-testid` Matrix (v1.2)

- **Hard-Blocked**: Warna `indigo-*`, `violet-*`, `purple-*`, `fuchsia-*`, efek neon blur (`blur-3xl`), `<Sparkles />`, `<select>` OS default, tombol OAuth palsu yang mati saat offline, serta nama dummy klise (`Budi Santoso`, `John Doe`).

| Komponen / Layar | Elemen HTML5 | `data-testid` Wajib |
| :--- | :--- | :--- |
| Splash Screen | `<section>` | `splash-screen` |
| Onboarding Carousel | `<section>` | `onboarding-view` (`onboarding-skip-btn`, `onboarding-next-btn`, `onboarding-register-btn`, `onboarding-login-btn`) |
| Halaman Masuk (Login) | `<main>` / `<form>` | `login-view` (`login-email-input`, `login-password-input`, `login-submit-btn`, `login-restore-btn`, `goto-register-btn`) |
| Layar Buka Kunci PIN 6 Digit | `<section>` | `pin-unlock-view` (`pin-key-0` s.d. `pin-key-9`, `pin-switch-password-btn`) |
| Wizard Daftar 3 Langkah | `<form>` | `register-view` (`reg-step-indicator`, `reg-name-input`, `reg-email-input`, `reg-password-input`, `reg-pin-toggle`, `reg-initial-balance-input`, `reg-cycle-day-1`, `reg-cycle-day-25`, `reg-cycle-day-28`, `register-finish-btn`, `register-skip-setup-btn`) |
| Kartu Profil & Kunci Sesi (`Akun`) | `<section>` / `<button>` | `profile-summary-card`, `lock-app-btn` |
| Komponen Inti v1.1 (Tetap Berlaku) | Semantic HTML5 | `hero-balance-card`, `quick-hub-grid`, `monthly-preview-row`, `transaction-sheet`, `bottom-nav`, `center-fab-btn`, `export-json-btn` |
| Sebaran Uang & Konteks Tabungan (v1.3.1) | `<section>` / `<button>` | `home-allocation-section`, `allocation-item-<id>`, `tabungan-context-strip`, `pocket-topup-btn`, `pocket-withdraw-btn`, `wallet-spend-btn`, `laporan-subnav-bar` |

---

## 8. Hukum Desain & Alur v1.3.1 (Transparent Allocation & Context-Focused Sheets)

Versi 1.3.1 membereskan dua gesekan utama dari pengujian langsung di produksi (`artha-pwa.vercel.app`):

### A. Transparansi "Sebaran Uang" & Rekonsiliasi Angka 100%
1. **Beranda (`home-allocation-section`)**:
   - Di bawah *8-Menu Quick Hub*, ditampilkan kartu **"Sebaran Uang Saat Ini"** yang merinci posisi nyata seluruh dana di setiap Dompet & Kantong Tabungan (`Rekening Utama`, `Dompet Tunai`, `Dana Darurat`, dst) beserta persentase proporsi & label `Dompet` / `Tabungan`.
   - Setiap kali `Pengeluaran` dicatat, saldo dompet sumber, `Total Sisa Uang` di Hero Card, dan `Sisa Uang Bulan Ini` langsung berkurang secara sinkron dan terlihat nyata.
2. **Kartu `Sisa Uang Tiap Bulan` Anti-Blank**:
   - Bulan yang memiliki `OPENING_BALANCE` (Saldo Awal), `INCOME`, atau `EXPENSE` wajib langsung tampil dengan rumus jujur:
     `Dana Tersedia (Saldo Awal + Pemasukan) - Pengeluaran = Sisa Uang Bulan Ini`.
   - Tidak boleh lagi menampilkan *"Belum ada catatan bulan ini"* ketika pengguna sudah memasukkan Saldo Awal bulan berjalan.
3. **Context Strip di Tab `Tabungan` (`/kantong/` & `/dompet/`)**:
   - Di atas segmented pill `Kantong Tabungan | Dompet & E-Wallet`, ditampilkan *Context Strip* satu baris: `Total Uang: Rp X (Dompet Rp Y · Tabungan Rp Z)` agar tidak ada kesan angka "berbeda" antara Beranda dan halaman Dompet/Tabungan.

### B. Hukum Sheet Fokus Konteks (*Single-Purpose Action Sheets*)
- **Multi-Mode 4 Tab (`Pengeluaran | Pemasukan | Transfer | Utang`)** **HANYA** tampil saat sheet dibuka dari **Center FAB (`+`)**.
- Setiap tombol aksi di dalam konteks halaman tertentu wajib membuka sheet yang **100% fokus pada aktivitas tersebut** (`hideModeSwitcher: true` / `allowedModes` terbatas):
  - **Quick Hub `Catat`** -> Fokus `Pengeluaran | Pemasukan` (2 tab saja).
  - **Quick Hub `Transfer`** -> Fokus `Transfer Antar Dompet & Kantong` (tanpa tab lain).
  - **Tabungan -> `Isi Tabungan`** -> Fokus isi kantong target yang dipilih (target terkunci, pilih sumber dompet + nominal, tanpa tab lain).
  - **Tabungan -> `Tarik`** -> Fokus tarik dana dari kantong tersebut kembali ke dompet harian (sumber terkunci, tanpa tab lain).
  - **Dompet -> `Top Up`** -> Fokus tambah saldo dompet target yang dipilih (pilih sumber: `Pindah dari Dompet Lain` atau `Pemasukan Baru`, tanpa tab Pengeluaran/Utang).
  - **Dompet -> `Pakai`** -> Fokus `Pengeluaran` dengan dompet sumber sudah terkunci (tanpa tab lain).
  - **Tagihan -> `+ Catat Utang / Piutang`** -> Fokus form Utang/Piutang saja (tanpa tab lain).

### C. Sub-Navigasi Cepat di Tab `Laporan`
- Seluruh halaman di bawah pilar `Laporan` (`/laporan/`, `/bulanan/`, `/anggaran/`, `/tagihan/`, `/riwayat/`) menampilkan bar pill horizontal seragam (`Ringkasan · Bulanan · Anggaran · Tagihan · Riwayat`) dengan padding anti-terpotong (`-mx-4 px-4 py-2`) agar pengguna bisa berpindah modul pelaporan langsung tanpa kembali ke Beranda.

---

## 9. Hukum Desain & Spesifikasi Presisi v1.4.0 (Koleksi Kartu Digital, Sistem Tier Kayu & Max Date Today)

Versi **1.4.0** menambahkan modul **Kartu Digital & Tingkatan ARTHA** (mengacu pada `public/Kartu di aplikasi.jpeg` dan `public/Koleksi Kartu digital.jpeg`) serta pengetatan validasi tanggal transaksi (`max = today`).

---

### A. Aturan Input Tanggal Transaksi (`Max Today` & Single Calendar Icon)
1. **Validasi Batas Maksimal Hari Ini (`max={todayKey}`):**
   - Pada **Catat Transaksi** (`TransactionFormSheet`: mode `EXPENSE` & `INCOME`) dan **Transfer Antar Kantong** (`TransferFlowSheet`), elemen `<input type="date">` wajib dikunci dengan atribut `max={toDateKey(new Date())}`.
   - Tanggal masa depan (besok dan seterusnya) diblokir baik di UI date-picker maupun di lapisan service (`finance.service.ts`), agar arus kas historis & bulan aktif selalu faktual.
   - Pengecualian eksplisit: **Utang/Piutang** (`DebtFormSheet`) pada field `Jatuh Tempo` (`dueDate`) tetap memperbolehkan tanggal masa depan.
2. **Perapihan Ikon Kalender Tunggal:**
   - Menghilangkan penumpukan dua ikon kalender (ikon custom `<Calendar />` + ikon picker bawaan WebKit/Chromium) pada `<input type="date">` dengan menyembunyikan indikator bawaan (`::-webkit-calendar-picker-indicator { opacity: 0; position: absolute; inset: 0; width: 100%; cursor: pointer; }`) atau merapikan posisi ikon sehingga seluruh area kanan input tetap bisa diketuk untuk membuka kalender iOS/Chrome dengan hanya **1 ikon kalender visual** yang tajam.

---

### B. Sistem Material & Token 4 Tier Kartu (`Koleksi Kartu digital.jpeg`)
Setiap kartu virtual mengikuti rasio standar **ISO/IEC 7810 ID-1 (`aspect-[1.586/1]`)**, sudut `rounded-2xl` (`16px`), tekstur serat kayu halus (*CSS linear/repeating-linear wood grain* tanpa aset gambar berat), bingkai metalik (`1px–1.5px` bevel), chip EMV bergaya metalik, ikon *contactless* NFC, emblem `ARTHA`, nomor kartu termasker (`4520 •••• •••• <last4>`), nama pemegang kartu dari `UserProfile.fullName` (huruf kapital, **dilarang keras** memakai nama dummy seperti *Budi Santoso*), serta label `DEBIT` / `CREDIT`.

| Tier | Material Kayu | Syarat Total Aset (`Net Worth`) | Token Permukaan & Bingkai | Chip EMV & Teks |
| :--- | :--- | :--- | :--- | :--- |
| **Tier 1 · Classic** | **Maple** (Kayu terang) | `≥ Rp 0` (Terbuka otomatis) | Gradasi `#E8D6BC → #D8BE9A → #C9AA82`, border `#B9A07D` | Chip perak `#D6D4CF`, teks `#3B2618` |
| **Tier 2 · Gold** | **Teak** (Kayu jati hangat) | `≥ Rp 20.000.000` (20 Juta) | Gradasi `#B9844A → #94622F → #7A4B20`, border `#D9B263` | Chip emas `#E6C682`, teks `#FFF7E6` |
| **Tier 3 · Platinum** | **Walnut** (Kayu walnut gelap) | `≥ Rp 100.000.000` (100 Juta) | Gradasi `#4E3220 → #362114 → #24150C`, border `#C9A25D` | Chip emas `#E6C682`, teks `#F5E2B8` |
| **Tier 4 · Priority Black** | **Ebony** (Kayu hitam mewah) | `≥ Rp 1.000.000.000` (1 Miliar) | Gradasi `#23201E → #151312 → #0B0A0A`, border `#D9B263` | Chip emas `#E6C682`, teks `#F3DFA8` |

---

### C. Arsitektur 4 Layar Modul Kartu (`/kartu/`)
Akses modul Kartu diintegrasikan melalui **Sub-Navigasi pilar Tabungan** (`Kantong Tabungan` · `Dompet & E-Wallet` · `Kartu Saya`) serta pintasan di **Beranda** (`/kartu/`), sehingga tidak merusak 4 tab utama Bottom Navigation.

1. **Layar 1 — `Kartu Saya` (`/kartu/`):**
   - **Header:** Judul `Kartu Saya` (tipografi editorial) + tombol pill `+ Tambah` (`data-testid="add-card-btn"`).
   - **Carousel Kartu Interaktif:** Horizontal scroll-snap (`snap-x snap-mandatory`) dengan fokus kartu aktif di tengah + *peek* kartu tetangga di kiri/kanan + *dot pagination indicator*. Kartu berstatus `FROZEN` menampilkan lapisan buram halus + badge `Dibekukan`.
   - **4 Tombol Aksi Cepat Bulat Emas (`48×48px`):**
     - `Detail` (`Eye`): Toggle buka/tutup rincian nomor kartu virtual penuh, masa berlaku (`MM/YY`), dan sumber dana terhubung.
     - `Limit` (`Sliders`): Membuka `BottomSheet` pengatur batas pemakaian bulanan (`monthlyLimit`) kartu aktif.
     - `Bekukan` (`Lock`): Mengubah status kartu `ACTIVE ↔ FROZEN` secara atomik di Dexie.
     - `Cetak Fisik` (`CreditCard`): Membuka Layar 4 (*Pratinjau / Simulasi Kartu Fisik*).
   - **Daftar `Kartu Aktif (N)`:** Setiap baris menampilkan thumbnail kartu mini (`56×36px`), nama kartu (`Kartu Harian`, `Kartu Belanja`, `Kartu Tabungan`), saldo dompet/kantong tertaut, serta progres limit bulanan.

2. **Layar 2 — `Tingkatan ARTHA` (Tab / Sub-View Tier):**
   - **Hero Banner `Tier Saat Ini`:** Kartu Dark Walnut dengan ikon piala emas, nama tier aktif (mis. `PLATINUM`), dan *progress bar* emas menuju tier berikutnya (`Total Aset Saat Ini / Target Tier Berikutnya`).
   - **Daftar 4 Tier:** Menampilkan `Classic (Maple)`, `Gold (Teak)`, `Platinum (Walnut)`, dan `Priority Black (Ebony)` lengkap dengan thumbnail kartu, syarat aset minimal, dan status pill dinamis (`Terbuka`, `Aktif · Tier Kamu`, atau `Terkunci`).

3. **Layar 3 — `Buat Kartu Baru` (Sheet / View):**
   - **Live Card Preview:** Kartu interaktif di bagian atas yang otomatis berubah warna kayu, chip, dan nama kartu secara *real-time* saat pengguna mengetik atau memilih bahan.
   - **Pemilih Bahan Kayu (`Pilih Bahan Kayu (Tier)`):** 4 swatch lingkaran bahan (`Maple`, `Teak`, `Walnut`, `Ebony`, ukuran `≥ 44×44px`) dengan tanda centang aktif dan ikon gembok pada tier yang masih terkunci (tidak bisa dipilih sebelum memenuhi syarat aset).
   - **Form Input:** `Nama Kartu`, `Limit Bulanan` (input nominal IDR opsional), `Sumber Dana` (`<ArthaSelect />` tertaut ke tabel `pockets`), serta tombol CTA Walnut+Gold **`Buat Kartu Digital`**.

4. **Layar 4 — `Pratinjau / Pesan Kartu Fisik` (Simulasi PWA Offline):**
   - Menampilkan kartu miring (`rotate(-4deg)` hover/tilt halus) dengan badge material (`Kayu Walnut · NFC Ready`).
   - Kartu rincian putih `#FFFDF9`: `Nama di Kartu` (dari `UserProfile.fullName`), `Material`, `Biaya Cetak`, dan `Status Simulasi`.
   - **Kejujuran PWA Offline (*Harus Realistis*):** Karena ARTHA adalah PWA offline pribadi tanpa integrasi bank penerbit/kurir ekspedisi, layar ini wajib menampilkan keterangan eksplisit bahwa fitur ini adalah **Simulasi Konsep & Ekspor Kartu Digital** (menyimpan status simulasi `REQUESTED` di Dexie + opsi simpan gambar kartu PNG ke perangkat).

---

### D. Matriks `data-testid` Tambahan (v1.4.0)

| Komponen / Layar | Elemen HTML5 | `data-testid` Wajib |
| :--- | :--- | :--- |
| Modul Kartu Saya | `<section>` / `<article>` | `kartu-view`, `add-card-btn`, `card-carousel`, `card-action-detail`, `card-action-limit`, `card-action-freeze`, `card-action-physical`, `active-cards-list` |
| Sub-Navigasi Tier & Tabungan | `<nav>` / `<button>` | `tabungan-subnav-kartu`, `kartu-tab-saya`, `kartu-tab-tier`, `tier-progress-banner` |
| Buat Kartu Baru | `<form>` | `create-card-sheet`, `card-material-maple`, `card-material-teak`, `card-material-walnut`, `card-material-ebony`, `create-card-submit-btn` |
| Simulasi Kartu Fisik | `<section>` | `physical-card-preview`, `physical-card-confirm-btn` |
| Input Tanggal Transaksi | `<input type="date">` | `tx-date-input` (`max === todayKey`) |
