# 04 — Local Service & Backup Contract Specification: ARTHA

Karena ARTHA beroperasi **100% offline tanpa backend REST API**, kontrak modul berikut mendefinisikan **Local Finance Service Layer** (TypeScript) serta format **Backup JSON** yang menjadi pengganti kontrak API tradisional.

---

## 1. Finance Service (`src/services/finance.service.ts`)

### `recordTransaction(input)`
Mencatat Pemasukan (`INCOME`), Pengeluaran (`EXPENSE`), atau Pindah Kantong (`TRANSFER`) secara atomik.
- **Input**:
  ```typescript
  interface RecordTransactionInput {
    type: 'INCOME' | 'EXPENSE' | 'TRANSFER';
    amount: number; // integer > 0
    category: string;
    note?: string;
    pocketId: string;
    targetPocketId?: string | null; // wajib jika type === 'TRANSFER'
    occurredAt: string; // ISO string
  }
  ```
- **Validasi**:
  - `amount` harus bilangan bulat positif (`> 0`).
  - Jika `type === 'TRANSFER'`, `targetPocketId` wajib ada dan tidak boleh sama dengan `pocketId`.
- **Output**: `{ transaction: Transaction; updatedPockets: Pocket[] }`.

### `getMonthlySummaries(year: number)`
Menghasilkan data untuk **Card Sisa Uang Tiap Bulan** pada halaman Beranda.
- **Input**: `year: number` (mis. `2026`).
- **Logika Agregasi**:
  - Query `transactions` berdasarkan `yearMonth` (`"2026-01"` s.d. `"2026-12"`).
  - Hanya menghitung `INCOME` dan `EXPENSE` (tidak termasuk `TRANSFER` internal antar kantong).
  - Menghitung:
    - `totalIncome`: jumlah seluruh `INCOME` bulan tersebut.
    - `totalExpense`: jumlah seluruh `EXPENSE` bulan tersebut.
    - `remaining`: `totalIncome - totalExpense`.
    - `ratio`: persentase sisa terhadap pemasukan (`0` s.d. `100`) untuk progress bar.
    - `badge`: `'Aktif'` (bulan berjalan), `'Hemat'` (`remaining > 0` dan rasio sisa >= 30%), atau `'Defisit'` (`remaining < 0`).
- **Output**: `MonthlySummary[]` terurut dari bulan terbaru ke terlama.

### `deleteTransaction(transactionId: string)`
Menghapus transaksi dan mengembalikan saldo kantong ke kondisi sebelum transaksi tercatat.

---

## 2. Debt Service (`src/services/debt.service.ts`)

### `createDebt(input)`
Mencatat utang (`PAYABLE`) atau piutang (`RECEIVABLE`) baru.
- **Input**:
  ```typescript
  interface CreateDebtInput {
    kind: 'PAYABLE' | 'RECEIVABLE';
    personName: string; // mis. "Cut Mutia"
    totalAmount: number;
    dueDate?: string | null;
    note?: string;
  }
  ```

### `settleDebt(input)`
Mencatat cicilan atau pelunasan utang/piutang.
- **Input**:
  ```typescript
  interface SettleDebtInput {
    debtId: string;
    amount: number; // tidak boleh melebihi remainingAmount
    pocketId: string; // kantong yang dipakai bayar / menerima dana
    occurredAt: string;
  }
  ```
- **Efek Atomik**:
  - Jika `kind === 'PAYABLE'` (bayar utang) -> saldo `pocketId` berkurang.
  - Jika `kind === 'RECEIVABLE'` (terima pelunasan piutang) -> saldo `pocketId` bertambah.
  - `remainingAmount` berkurang; jika `0`, status menjadi `'PAID'`.

---

## 3. Backup & Restore Contract (`src/services/backup.service.ts`)

### Format File Export (`artha-backup-YYYY-MM-DD.json`)
```json
{
  "schemaVersion": 1,
  "appName": "ARTHA",
  "exportedAt": "2026-12-14T16:55:00.000Z",
  "data": {
    "pockets": [],
    "transactions": [],
    "debts": [],
    "settings": []
  }
}
```

### Aturan `restoreFromBackup(jsonPayload)`
1. Validasi keberadaan `schemaVersion === 1`, `appName === "ARTHA"`, dan seluruh array (`pockets`, `transactions`, `debts`).
2. Jika valid, jalankan `db.transaction('rw', ...)` untuk `clear()` seluruh tabel lalu `bulkAdd()` data dari file backup secara atomik (jika gagal di tengah, rollback otomatis sehingga data lama tidak hilang).
3. Catat timestamp `lastBackupAt` di `settings` agar pengguna tahu kapan terakhir kali melakukan backup.
