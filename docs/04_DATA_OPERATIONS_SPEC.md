# 04 — Local Service & Auth Contract Specification: ARTHA (v1.3.1)

Selain kontrak `finance.service.ts`, `debt.service.ts`, dan `budget.service.ts` dari v1.1, versi 1.2 menambahkan modul autentikasi lokal **`src/services/auth.service.ts`** serta peningkatan backup ke **`schemaVersion: 3`**.

---

## 1. Auth & Crypto Service (`src/services/auth.service.ts`)

### `hashSecret(plain: string)` & `verifySecret(plain: string, storedHash: string)`
Menggunakan **Web Crypto API (`PBKDF2`, SHA-256, 100.000 iterasi, salt 16-byte)** dengan format tersimpan `"pbkdf2:<base64Salt>:<base64DerivedKey>"`.

### `registerLocalAccount(input)`
Mendaftarkan akun lokal dari **Wizard Daftar 3 Langkah** secara atomik:
- **Input**:
  ```typescript
  interface RegisterLocalInput {
    fullName: string;
    email: string;
    phone?: string;
    password: string; // min 8 karakter, mengandung huruf & angka
    pin?: string | null; // opsional 6 digit angka
    initialBalance?: number; // jika > 0, isi Rekening Utama & catat transaksi Saldo Awal
    cycleStartDay: 1 | 25 | 28;
    monthlyTargetRemaining?: number | null;
  }
  ```
- **Efek Atomik**:
  1. Validasi nama, email, dan kekuatan sandi (`>= 8` karakter + huruf & angka).
  2. Hash sandi (dan PIN jika diisi), generate `recoveryCode` 8 karakter.
  3. Simpan `UserProfile` ke tabel `profiles` dan set `settings["sessionUnlocked"] = "true"`.
  4. Jika `initialBalance > 0`, catat transaksi bertipe `OPENING_BALANCE` (kategori `"Saldo Awal"`, target `pocket-operasional`) agar saldo awal terpisah dari pemasukan gaji namun tetap membentuk dana tersedia bulan berjalan.

### `loginWithPassword(email, password)` & `loginWithPin(pin)`
Memverifikasi kredensial terhadap `profiles` di IndexedDB dan mengubah `settings["sessionUnlocked"] = "true"`.

### `loginWithGoogleProfile(googleUser)`
Dipanggil setelah Google Identity Services (GIS) mengembalikan profil terverifikasi (`email`, `fullName`):
- Jika `profiles` masih kosong -> otomatis membuat profil `authProvider: "GOOGLE"` dan membuka sesi.
- Jika `profiles` sudah ada dengan email sama -> langsung membuka sesi (`sessionUnlocked = "true"`).

### `resetPasswordWithRecovery(input)`
Memungkinkan pengguna mereset kata sandi secara offline dengan memasukkan `recoveryCode` atau `pin` yang valid.

### `lockSession()` & `updateProfile(patch)`
- `lockSession()`: Mengubah `settings["sessionUnlocked"] = "false"` dan mengarahkan pengguna kembali ke layar PIN / Login.
- `updateProfile()`: Mengubah `fullName`, `cycleStartDay`, atau `monthlyTargetRemaining`.

---

## 2. Backup & Restore Contract v3 (`src/services/backup.service.ts`)
- `exportBackupPayload()`: Menghasilkan JSON dengan `schemaVersion: 3` yang mencakup `pockets`, `transactions`, `debts`, `budgets`, `profiles`, dan `settings`.
- `restoreFromBackup(rawPayload)`: Mendukung penuh restore dari **`schemaVersion: 1`, `2`, maupun `3`**, dan otomatis membuka sesi jika file v3 menyertakan profil tervalidasi.

---

## 3. Kontrak Rekonsiliasi & Alokasi v1.3.1 (`src/services/finance.service.ts`)

### `MonthlySummary` (Diperbarui di v1.3.1)
```typescript
export interface MonthlySummary {
  monthKey: string;       // "YYYY-MM"
  openingBalance: number; // Total OPENING_BALANCE di bulan ini
  income: number;         // Total INCOME murni di bulan ini
  expense: number;        // Total EXPENSE (+ cicilan utang keluar) di bulan ini
  availableFunds: number; // openingBalance + income
  remaining: number;      // availableFunds - expense
  txCount: number;
}
```

### `AllocationItem` & `getAllocationBreakdown()`
Mengembalikan daftar seluruh dompet (`WALLET`) dan kantong tabungan (`SAVINGS`) terurut dari saldo terbesar, lengkap dengan `sharePercent` terhadap total kekayaan likuid (`totalBalance`), agar Beranda dan Tabungan menampilkan angka yang 100% konsisten.

### Aturan Top Up Dompet (Fokus Konteks)
Pada sheet fokus **`Top Up <Nama Dompet>`**, pengguna memilih satu dari dua sumber yang relevan:
1. **`Pindah dari Dompet Lain`**: Memanggil `transferBetweenPockets(sourceWalletId, lockedTargetWalletId, amount, note)` (saldo total tetap, berpindah tempat).
2. **`Pemasukan Baru`**: Memanggil `recordTransaction({ type: "INCOME", pocketId: lockedTargetWalletId, amount, category, note })` (saldo dompet & total uang bertambah).

### Aturan Zero-Negative Balance (Berlaku Mutlak)
Seluruh operasi `EXPENSE`, `TRANSFER` (`Isi Tabungan` / `Tarik` / `Pindah Dompet`), dan `DEBT_PAYMENT` wajib memvalidasi `sourcePocket.balance >= amount` di dalam transaksi atomik Dexie.


---

## Pembaruan v1.4.0 — Kontrak Operasi Kartu Digital (`card.service.ts`), Date Guard & Backup v4

### 1. Aturan Ambang Tier (`CARD_TIER_THRESHOLDS`)
Dihitung dari `totalAssets = totalLiquid + totalSavings` (seluruh saldo tabel `pockets`):
- `MAPLE` (*Classic*): `minAssets = 0`
- `TEAK` (*Gold*): `minAssets = 20_000_000` (Rp 20 Juta)
- `WALNUT` (*Platinum*): `minAssets = 100_000_000` (Rp 100 Juta)
- `EBONY` (*Priority Black*): `minAssets = 1_000_000_000` (Rp 1 Miliar)

```typescript
export interface TierProgressSummary {
  currentTier: CardTier;
  totalAssets: number;
  nextTier: CardTier | null;
  nextThreshold: number | null;
  progressPercent: number; // 0..100 menuju nextThreshold (100 jika sudah EBONY)
  unlockedTiers: CardTier[];
}
```

### 2. Operasi CRUD & Kontrol Kartu (`card.service.ts`)
- **`ensureDefaultCard()`**: Idempotent seeder — jika pengguna belum memiliki kartu di tabel `cards`, otomatis membuat 1 kartu awal `Kartu Harian` (`MAPLE`) yang tertaut ke `Rekening Utama`.
- **`createDigitalCard(input)`**:
  - Memvalidasi `input.name.trim().length > 0`, `pocketId` valid di tabel `pockets`, serta memastikan `input.tier` termasuk dalam `unlockedTiers` pengguna saat ini (throw error jika memilih tier yang masih terkunci).
  - Menghasilkan `last4` 4 digit deterministik/acak dan `expiryThru` (+5 tahun, format `MM/YY`).
- **`toggleFreezeCard(cardId)`**: Mengubah `status` antara `"ACTIVE"` dan `"FROZEN"` secara atomik. Jika transaksi pengeluaran menggunakan `cardId` yang berstatus `"FROZEN"`, transaksi wajib ditolak.
- **`updateCardMonthlyLimit(cardId, limitAmount | null)`**: Memvalidasi `limitAmount === null || limitAmount > 0` dan memperbarui batas pemakaian bulanan kartu.
- **`requestPhysicalCardSimulation(cardId)`**: Mengubah `physicalSimulationStatus` menjadi `"REQUESTED"` sebagai catatan simulasi lokal di PWA.

### 3. Validasi Tanggal Transaksi (`assertNotFutureDate`)
- Dipanggil di dalam `recordTransaction` dan `updateTransaction` (untuk `INCOME`, `EXPENSE`, dan `TRANSFER`):
  - `toDateKey(occurredAt) <= toDateKey(new Date())`.
  - Jika melanggar, lempar error `"Tanggal transaksi tidak boleh melebihi hari ini."` sebelum mutasi IndexedDB.
- `monthlyLimit` Guard (opsional saat `cardId` dipilih pada `EXPENSE`):
  - Jika kartu memiliki `monthlyLimit` dan `spentThisMonth + amount > monthlyLimit`, tolak transaksi dengan pesan batas bulanan kartu terlampaui.

### 4. Kontrak Backup `schemaVersion: 4` (`backup.service.ts`)
- Payload ekspor `.json` menggunakan `schemaVersion: 4` dan menyertakan `cards: DigitalCard[]`.
- `restoreBackupJson` menerima payload `schemaVersion: 1 | 2 | 3 | 4`; untuk versi `< 4`, tabel `cards` dikosongkan lalu diinisialisasi aman lewat `ensureDefaultCard()`.
