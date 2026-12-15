# 04 — Local Service & Backup Contract Specification: ARTHA (v1.1)

Dokumen ini mendefinisikan kontrak fungsi pada **Local Service Layer** (TypeScript) untuk mendukung seluruh fitur **v1.1**.

---

## 1. Finance Service (`src/services/finance.service.ts`)

### `recordTransaction(input)`
Mencatat `INCOME`, `EXPENSE`, atau `TRANSFER` (antar `WALLET` maupun `SAVINGS`) secara atomik.

### `updateTransaction(transactionId, patch)` *(Baru di v1.1)*
Mengedit transaksi yang sudah tercatat (`INCOME`, `EXPENSE`, `TRANSFER`):
- **Input**:
  ```typescript
  interface UpdateTransactionInput {
    type: "INCOME" | "EXPENSE" | "TRANSFER";
    amount: number; // integer > 0
    category: string;
    note?: string;
    pocketId: string;
    targetPocketId?: string | null;
    occurredAt: string;
  }
  ```
- **Alur Atomik**:
  1. Validasi `amount > 0` dan aturan `TRANSFER`.
  2. Ambil record lama dari `transactions`; balikkan mutasi saldonya pada `pockets`.
  3. Terapkan mutasi saldo baru pada `pockets` (`pocketId` & `targetPocketId`).
  4. Simpan record baru beserta `yearMonth` hasil pembaruan tanggal.

### `createPocket(input)`
Mendukung parameter `kind: "WALLET" | "SAVINGS"` (default `"SAVINGS"` jika tidak diisi).

### `getMonthlySummaries(year, database?, referenceNow?)`
Menghasilkan daftar kartu bulanan untuk Beranda (2 terbaru) dan `/bulanan/` (seluruh bulan di tahun terpilih).

---

## 2. Budget & Report Service (`src/services/budget.service.ts`) *(Baru di v1.1)*

### `upsertBudget(input)`
Menyimpan atau memperbarui batas anggaran bulanan untuk kategori tertentu:
```typescript
interface UpsertBudgetInput {
  category: string;
  yearMonth: string; // "YYYY-MM"
  limitAmount: number; // integer > 0
}
```

### `getBudgetStatuses(yearMonth)`
Menghitung realisasi pengeluaran per kategori pada bulan `yearMonth` terhadap target `limitAmount`:
- **Output**:
  ```typescript
  interface BudgetStatus {
    budget: Budget;
    spent: number;
    remaining: number;
    usagePercent: number;
    isWarning: boolean; // true jika usagePercent >= 85
    isExceeded: boolean; // true jika spent > limitAmount
  }
  ```

### `getCategoryReport(yearMonth)`
Menghasilkan komposisi pengeluaran per kategori, total pemasukan, total pengeluaran, serta `savingsRatePercent` (`Math.round(((income - expense) / income) * 100)`) untuk halaman `/laporan/`.

---

## 3. Debt Service (`src/services/debt.service.ts`)
Tetap menggunakan `createDebt(input)` dan `settleDebt(input)` secara atomik untuk halaman `/tagihan/` dan tab Utang di `Catat Transaksi v1.1`.

---

## 4. Backup & Restore Contract v2 (`src/services/backup.service.ts`)

### Format Export (`schemaVersion: 2`)
```json
{
  "schemaVersion": 2,
  "appName": "ARTHA",
  "exportedAt": "2026-12-15T09:15:00.000Z",
  "data": {
    "pockets": [],
    "transactions": [],
    "debts": [],
    "budgets": [],
    "settings": []
  }
}
```

### Aturan Backward-Compatibility `restoreFromBackup(rawPayload)`
1. Menerima baik `schemaVersion === 1` maupun `schemaVersion === 2` milik `appName === "ARTHA"`.
2. Jika file berasal dari `schemaVersion === 1`:
   - Otomatis menormalkan setiap item `pockets` dengan `kind: pocket.isDefault ? "WALLET" : "SAVINGS"`.
   - Mengisi `budgets: []` secara otomatis.
3. Seluruh tabel (`pockets`, `transactions`, `debts`, `budgets`, `settings`) di-clear dan di-bulkAdd di dalam satu `db.transaction("rw", ...)`.
