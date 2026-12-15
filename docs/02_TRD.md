# 02 — Technical Requirement Document (TRD): ARTHA (v1.3.1)

## 1. Tech Stack & Security Architecture (v1.2)
Mempertahankan fondasi **Next.js 16** (`output: "export"`, `trailingSlash: true`), **Bun**, **TypeScript**, **Tailwind CSS v4**, **TanStack React Query v5**, **Dexie.js v4**, dan **Service Worker**, dengan tambahan modul keamanan & autentikasi berikut:

1. **Local Cryptography (`Web Crypto API`)**:
   - Hashing Kata Sandi & PIN 6 Digit menggunakan `crypto.subtle` (`PBKDF2` dengan random salt 16-byte per akun, `100.000` iterasi `SHA-256`) sehingga aman di perangkat tanpa library eksternal tambahan.
2. **Google Sign-In Client-Only (Google Identity Services / GIS)**:
   - Karena aplikasi berjalan sebagai static PWA (`output: "export"`), integrasi **Masuk dengan Google** menggunakan Google Identity Services (`https://accounts.google.com/gsi/client`) dengan **`NEXT_PUBLIC_GOOGLE_CLIENT_ID`** saja.
   - **Penting**: *Client Secret* dari Google Cloud Console **tidak digunakan dan tidak boleh ditaruh di kode client** (agar kredensial rahasia tidak bocor ke bundle publik).
   - Saat online: GIS OAuth2 token client mengambil profil terverifikasi (`email`, `name`), menyimpannya ke tabel `profiles` IndexedDB (`authProvider: "GOOGLE"`), dan membuka sesi.
   - Saat offline: tombol Google Sign-In mendeteksi `!navigator.onLine` dan mengarahkan pengguna secara ramah untuk memakai PIN 6 Digit, Kata Sandi lokal, atau Restore `.json`.
3. **Optimasi Aset Logo**:
   - Memproses `public/icons/artha-logo.jpeg` (`2.17 MB`) menggunakan Python Pillow menjadi `public/icons/artha-emblem.webp` (`256x256`, `< 40 KB`) serta menimpa `apple-touch-icon.png` (`180x180`), `icon-192.png`, dan `icon-512.png` dengan crop penuh tanpa margin putih.

---

## 2. Boot & Auth Gate Architecture

```mermaid
flowchart TB
    Start["AppShell Mount"] --> Init["ensureInitialSeed() + Cek Profile & Session"]
    Init --> Splash["Splash Screen Walnut (~600ms)"]
    Splash -->|"Belum ada Profile"| Onboarding["OnboardingView (3 Slide)"]
    Splash -->|"Ada Profile & Locked"| PinOrLogin{"PIN 6 Digit Aktif?"}
    Splash -->|"Ada Profile & Unlocked"| AppMain["SPA Main Views + Bottom Dock + FAB"]

    Onboarding -->|"Daftar"| Register["RegisterWizardView (3 Langkah)"]
    Onboarding -->|"Masuk"| Login["LoginView (Email/Sandi, Google GIS, Restore JSON)"]

    PinOrLogin -->|"Ya"| PinView["PinUnlockView"]
    PinOrLogin -->|"Tidak"| Login

    Register -->|"Selesai"| AppMain
    PinView -->|"Valid"| AppMain
    Login -->|"Valid"| AppMain
```

---

## 3. Strategi Migrasi Database Dexie v2 -> v3
- Menambahkan tabel `profiles` pada `this.version(3).stores(...)` di `src/db/dexie.ts` tanpa mengganggu data `pockets`, `transactions`, `debts`, `budgets`, dan `settings` milik pengguna v1.1.
- Backup JSON ditingkatkan ke `schemaVersion: 3` (tetap menerima restore dari `schemaVersion: 1` dan `schemaVersion: 2`).

---

## 4. Environment Variables (Vercel / `.env.local`)
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID`: Diisi Google OAuth 2.0 Client ID (pastikan origin produksi Vercel dan `http://localhost:3000` sudah terdaftar di *Authorized JavaScript origins* pada Google Auth Platform).
- **Larangan**: Jangan pernah menaruh `GOOGLE_CLIENT_SECRET` di file `.env` yang berawalan `NEXT_PUBLIC_` ataupun di repository Git.

---

## 5. Arsitektur Teknis v1.3.1 (Sheet Context Engine & Reconciled Monthly Aggregation)

### A. Kontrak `SheetContext` di `AppShell.tsx`
State modal global pada `AppShell` diperluas agar membedakan pintu masuk **Multi-Mode (Center FAB)** vs **Single-Purpose Context Sheet**:
- `showModeSwitcher: boolean` — `true` **hanya** saat dibuka dari Center FAB (`+`), `false` untuk semua tombol kontekstual.
- `allowedModes?: ("EXPENSE" | "INCOME" | "TRANSFER" | "DEBT")[]` — misal Quick Hub `Catat` memakai `["EXPENSE", "INCOME"]`.
- `lockedSourcePocketId?: string` — mengunci sumber dana (misal `Tarik` dari `Dana Darurat` atau `Pakai` dari `Dompet Tunai`).
- `lockedTargetPocketId?: string` — mengunci tujuan dana (misal `Isi Tabungan` ke `Dana Darurat` atau `Top Up` ke `Rekening Utama`).
- `sheetTitle?: string` — judul kontekstual eksplisit, misal `"Isi Tabungan · Dana Darurat"` atau `"Top Up · Dompet Tunai"`.

### B. Perhitungan `MonthlySummary` v1.3.1
Fungsi `getMonthlySummaries(year)` pada `finance.service.ts` melacak `openingBalance` secara terpisah dari `income`:
- `openingBalance`: akumulasi transaksi bertipe `OPENING_BALANCE` pada `monthKey` tersebut.
- `income`: akumulasi transaksi `INCOME` murni (gaji, bonus, pemasukan baru) pada `monthKey` tersebut.
- `expense`: akumulasi `EXPENSE` dan `DEBT_PAYMENT` (bayar utang keluar) pada `monthKey` tersebut.
- `availableFunds = openingBalance + income`
- `remaining = availableFunds - expense`
- Bulan tetap muncul pada daftar kartu bulanan apabila `openingBalance > 0 || income > 0 || expense > 0`.
- Pada laporan `Savings Rate`, rasio tetap dihitung jujur terhadap `income` murni (atau diberi label `Saldo Awal` secara eksplisit jika `income === 0`) agar tidak menipu pengguna.


---

## Pembaruan Arsitektur v1.4.0 — Modul Kartu Digital (`Dexie v4`) & Date Guard

### 1. Migrasi Non-Destruktif `Dexie version(4)`
- Menambahkan tabel `cards` (`id, pocketId, tier, status, sortOrder`) tanpa menyentuh atau menghapus data pada 6 tabel `version(3)`.
- Kartu dapat ditautkan ke `pockets.id` (`WALLET` maupun `SAVINGS`), sehingga saldo yang ditampilkan pada kartu selalu sinkron 100% dengan saldo `Pocket` sumber dananya (tanpa duplikasi state saldo).
- Opsional `cardId` pada `Transaction` memungkinkan pelacakan pemakaian bulanan spesifik kartu terhadap `monthlyLimit` serta pemblokiran transaksi apabila kartu berstatus `FROZEN`.

### 2. Procedural CSS Wood-Grain & Zero Heavy Assets
- Tekstur 4 material kartu (`MAPLE`, `TEAK`, `WALNUT`, `EBONY`) dirender menggunakan kombinasi CSS multi-layer gradient + subtle SVG noise/wood-grain ringan, sehingga ukuran bundle tetap sangat kecil dan 100% siap offline di Service Worker iPhone X.

### 3. Validasi Tanggal Masa Depan (`assertNotFutureDate`) & WebKit Date Input
- `finance.service.ts` memvalidasi `toDateKey(occurredAt) <= toDateKey(new Date())` pada `recordTransaction` dan `updateTransaction` untuk tipe `INCOME`, `EXPENSE`, dan `TRANSFER`.
- Pada `globals.css`, pseudo-element `input[type="date"]::-webkit-calendar-picker-indicator` dibuat transparan penuh di atas tombol kanan input agar hanya 1 ikon kalender custom yang tampil namun klik date-picker native iOS Safari & Chrome tetap berfungsi mulus.

### 4. Kompatibilitas Backup `schemaVersion: 4`
- `backup.service.ts` ditingkatkan ke `schemaVersion: 4` dengan menyertakan array `cards: DigitalCard[]`.
- Proses `restoreBackupJson` tetap *backward-compatible* penuh terhadap file cadangan `schemaVersion: 1`, `2`, dan `3` (mengisi `cards: []` jika tidak ada di file lama).
