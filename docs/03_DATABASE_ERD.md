# 03 — Database ERD & Local Storage Schema: ARTHA (v1.1 / Dexie v2)

ARTHA v1.1 menggunakan **Dexie.js v2** di atas IndexedDB lokal perangkat. Skema ini tetap kompatibel mundur (*backward-compatible*) dengan data v1.0 melalui hook `.upgrade()`.

---

## 1. Entity Relationship Diagram (Mermaid)

```mermaid
erDiagram
    POCKETS ||--o{ TRANSACTIONS : "source or target"
    DEBTS ||--o{ TRANSACTIONS : "settled via"

    POCKETS {
        string id PK "UUID v4"
        string name "Nama pos (mis. ShopeePay, Dana Darurat)"
        string kind "WALLET (Sumber Dana) | SAVINGS (Kantong Target)"
        string icon "Nama ikon Lucide"
        number balance "Saldo saat ini (integer IDR)"
        number targetAmount "Target nominal (nullable, khusus SAVINGS)"
        boolean isDefault "True untuk Operasional / Rekening Utama"
        number sortOrder "Urutan tampil"
        string createdAt "ISO 8601 timestamp"
    }

    TRANSACTIONS {
        string id PK "UUID v4"
        string type "INCOME | EXPENSE | TRANSFER | DEBT_PAYMENT"
        number amount "Nominal > 0 (integer IDR)"
        string category "Kategori (Makan, Belanja, Transport, Gaji, dll)"
        string note "Catatan opsional"
        string pocketId FK "Dompet / Kantong sumber atau penerima"
        string targetPocketId FK "Dompet / Kantong tujuan (khusus TRANSFER)"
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

    BUDGETS {
        string id PK "UUID v4"
        string category "Kategori pengeluaran (mis. Makan)"
        string yearMonth "YYYY-MM"
        number limitAmount "Batas anggaran bulanan (integer IDR)"
        string createdAt "ISO 8601 timestamp"
    }

    APP_SETTINGS {
        string key PK "Konfigurasi lokal"
        string value "JSON string value"
    }
```

---

## 2. Dexie.js v2 Table, Index & Upgrade Definition

```typescript
// src/db/dexie.ts
export type PocketKind = "WALLET" | "SAVINGS";

export interface Pocket {
  id: string;
  name: string;
  kind: PocketKind; // baru di v2
  icon: string;
  balance: number;
  targetAmount: number | null;
  isDefault: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface Budget {
  id: string;
  category: string;
  yearMonth: string;
  limitAmount: number;
  createdAt: string;
}

export class ArthaLocalDB extends Dexie {
  pockets!: Table<Pocket, string>;
  transactions!: Table<Transaction, string>;
  debts!: Table<Debt, string>;
  budgets!: Table<Budget, string>;
  settings!: Table<AppSetting, string>;

  constructor(name = "artha_local_db") {
    super(name);
    this.version(1).stores({
      pockets: "id, sortOrder, isDefault",
      transactions: "id, type, pocketId, targetPocketId, debtId, yearMonth, occurredAt",
      debts: "id, kind, status, dueDate",
      settings: "key",
    });

    this.version(2)
      .stores({
        pockets: "id, kind, sortOrder, isDefault",
        transactions: "id, type, pocketId, targetPocketId, debtId, yearMonth, occurredAt",
        debts: "id, kind, status, dueDate",
        budgets: "id, category, yearMonth, [category+yearMonth]",
        settings: "key",
      })
      .upgrade(async (tx) => {
        await tx
          .table("pockets")
          .toCollection()
          .modify((pocket: Partial<Pocket>) => {
            if (!pocket.kind) {
              pocket.kind = pocket.isDefault ? "WALLET" : "SAVINGS";
            }
          });
      });
  }
}
```

---

## 3. Aturan Konsistensi Data (v1.1)
1. **Mutasi `TRANSFER` (Pindah Kantong / Top Up E-Wallet)**:
   - Bisa memindahkan dana antara `WALLET -> WALLET` (mis. *Rekening Utama* -> *ShopeePay*), `WALLET -> SAVINGS` (menabung ke *Dana Darurat*), atau `SAVINGS -> WALLET` (pencairan tabungan).
   - Tetap **tidak dihitung** sebagai `INCOME` maupun `EXPENSE` di kartu bulanan `/bulanan/` agar arus kas bersih tidak terduplikasi.
2. **Edit Transaksi (`updateTransaction`)**:
   - Wajib membalikkan efek saldo transaksi lama terlebih dahulu (`INCOME`/`EXPENSE`/`TRANSFER`), memperbarui record `transactions` (termasuk `yearMonth` jika tanggal diubah), lalu menerapkan efek saldo baru dalam **satu `db.transaction("rw", ...)` atomik**.
