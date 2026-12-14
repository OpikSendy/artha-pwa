# 03 — Database ERD & Local Storage Schema: ARTHA

Karena ARTHA berjalan **100% offline di iPhone X**, seluruh data disimpan di **IndexedDB** menggunakan **Dexie.js** (`ArthaLocalDB`). Semua nominal uang disimpan sebagai **integer Rupiah** (tanpa desimal mengambang) untuk menjamin akurasi kalkulasi.

---

## 1. Entity Relationship Diagram (Mermaid)

```mermaid
erDiagram
    POCKETS ||--o{ TRANSACTIONS : "source or target"
    DEBTS ||--o{ TRANSACTIONS : "settled via"

    POCKETS {
        string id PK "UUID v4"
        string name "Nama kantong (mis. Dana Darurat)"
        string icon "Nama ikon Lucide"
        number balance "Saldo saat ini (integer IDR)"
        number targetAmount "Target nominal (nullable)"
        boolean isDefault "True untuk Saldo Utama / Operasional"
        number sortOrder "Urutan tampil"
        string createdAt "ISO 8601 timestamp"
    }

    TRANSACTIONS {
        string id PK "UUID v4"
        string type "INCOME | EXPENSE | TRANSFER | DEBT_PAYMENT"
        number amount "Nominal > 0 (integer IDR)"
        string category "Kategori (Makan, Gaji, Transport, dll)"
        string note "Catatan opsional"
        string pocketId FK "Kantong sumber / penerima"
        string targetPocketId FK "Kantong tujuan (khusus TRANSFER)"
        string debtId FK "Referensi utang/piutang (opsional)"
        string occurredAt "ISO 8601 tanggal transaksi"
        string yearMonth "Index YYYY-MM (mis. 2026-12)"
        string createdAt "ISO 8601 timestamp"
    }

    DEBTS {
        string id PK "UUID v4"
        string kind "PAYABLE (Utang) | RECEIVABLE (Piutang)"
        string personName "Nama pihak (mis. Rangga Pratama)"
        number totalAmount "Total nominal awal (integer IDR)"
        number remainingAmount "Sisa belum lunas (integer IDR)"
        string dueDate "YYYY-MM-DD (nullable)"
        string status "OPEN | PARTIAL | PAID"
        string note "Keterangan"
        string createdAt "ISO 8601 timestamp"
    }

    APP_SETTINGS {
        string key PK "Konfigurasi lokal"
        string value "JSON string value"
    }
```

---

## 2. Dexie.js Table & Index Definitions

```typescript
// src/db/dexie.ts
import Dexie, { type Table } from 'dexie';

export type TransactionType = 'INCOME' | 'EXPENSE' | 'TRANSFER' | 'DEBT_PAYMENT';
export type DebtKind = 'PAYABLE' | 'RECEIVABLE';
export type DebtStatus = 'OPEN' | 'PARTIAL' | 'PAID';

export interface Pocket {
  id: string;
  name: string;
  icon: string;
  balance: number;
  targetAmount: number | null;
  isDefault: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  note: string;
  pocketId: string;
  targetPocketId: string | null;
  debtId: string | null;
  occurredAt: string;
  yearMonth: string; // "YYYY-MM" untuk query Card Tiap Bulan super cepat
  createdAt: string;
}

export interface Debt {
  id: string;
  kind: DebtKind;
  personName: string;
  totalAmount: number;
  remainingAmount: number;
  dueDate: string | null;
  status: DebtStatus;
  note: string;
  createdAt: string;
}

export interface AppSetting {
  key: string;
  value: string;
}

export class ArthaLocalDB extends Dexie {
  pockets!: Table<Pocket, string>;
  transactions!: Table<Transaction, string>;
  debts!: Table<Debt, string>;
  settings!: Table<AppSetting, string>;

  constructor() {
    super('artha_local_db');
    this.version(1).stores({
      pockets: 'id, sortOrder, isDefault',
      transactions: 'id, type, pocketId, targetPocketId, debtId, yearMonth, occurredAt',
      debts: 'id, kind, status, dueDate',
      settings: 'key',
    });
  }
}
```

---

## 3. Aturan Konsistensi Data (Atomic Dexie Transactions)
Seluruh operasi yang menyentuh lebih dari satu tabel **wajib** dibungkus dalam `db.transaction('rw', [db.pockets, db.transactions, db.debts], async () => { ... })`:
1. **`INCOME`**: Menambah `pockets.balance` pada `pocketId` + mencatat row di `transactions`.
2. **`EXPENSE`**: Mengurangi `pockets.balance` pada `pocketId` + mencatat row di `transactions`.
3. **`TRANSFER` (Pindah Kantong)**: Mengurangi `pocketId` sumber dan menambah `targetPocketId` tujuan dalam satu transaksi atomik. Tidak dihitung sebagai pemasukan/pengeluaran bulanan pada Card Tiap Bulan agar statistik arus kas bulanan tetap akurat.
4. **Edit / Hapus Transaksi**: Membalikkan mutasi saldo lama terlebih dahulu sebelum menerapkan mutasi baru (atau menghapus row).
5. **Pelunasan Utang/Piutang (`DEBT_PAYMENT`)**: Mengurangi `debts.remainingAmount`, memperbarui `debts.status` (`PARTIAL` atau `PAID`), dan otomatis menyesuaikan `pockets.balance` sesuai kantong yang dipilih.
