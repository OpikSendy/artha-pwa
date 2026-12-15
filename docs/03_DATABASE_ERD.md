# 03 — Database ERD & Local Storage Schema: ARTHA (v1.4.0 / Dexie v4)

ARTHA v1.4.0 meningkatkan skema IndexedDB menjadi **Dexie `version(4)`** dengan menambahkan tabel `cards` (koleksi kartu digital bertingkat kayu yang tertaut ke `pockets`) serta kolom opsional `cardId` pada `transactions`.

---

## 1. Entity Relationship Diagram (Mermaid)

```mermaid
erDiagram
    PROFILES {
        string id PK "Singleton 'local-user' atau UUID"
        string fullName "Nama lengkap pengguna"
        string email "Email ter-lowercase"
        string phone "Nomor HP opsional"
        string authProvider "LOCAL | GOOGLE"
        string passwordHash "PBKDF2-SHA256 hash + salt (nullable jika Google)"
        string pinHash "PBKDF2-SHA256 hash + salt untuk PIN 6 digit (nullable)"
        string recoveryCode "Kode pemulihan lokal 8 karakter"
        number cycleStartDay "1 | 25 | 28 (Tanggal mulai bulanan)"
        number monthlyTargetRemaining "Target sisa uang bulanan (integer IDR, nullable)"
        string createdAt "ISO 8601 timestamp"
    }

    POCKETS {
        string id PK "UUID v4"
        string name "Nama pos"
        string kind "WALLET | SAVINGS"
        string icon "Nama ikon"
        number balance "Saldo (integer IDR)"
        number targetAmount "Target (nullable)"
        boolean isDefault "True untuk Rekening Utama"
        number sortOrder "Urutan tampil"
        string createdAt "ISO 8601"
    }

    TRANSACTIONS {
        string id PK "UUID v4"
        string type "INCOME | EXPENSE | TRANSFER | DEBT_PAYMENT"
        number amount "Nominal > 0 (integer IDR)"
        string category "Kategori"
        string note "Catatan"
        string pocketId FK "Dompet / Kantong"
        string targetPocketId FK "Tujuan transfer"
        string debtId FK "Referensi utang"
        string cardId FK "Referensi kartu digital (nullable)"
        string occurredAt "ISO 8601"
        string yearMonth "YYYY-MM"
        string createdAt "ISO 8601"
    }

    DEBTS {
        string id PK "UUID v4"
        string kind "PAYABLE | RECEIVABLE"
        string personName "Nama pihak"
        number totalAmount "Total awal"
        number remainingAmount "Sisa tagihan"
        string dueDate "YYYY-MM-DD (nullable)"
        string status "OPEN | PARTIAL | PAID"
        string note "Catatan"
        string createdAt "ISO 8601"
    }

    BUDGETS {
        string id PK "UUID v4"
        string category "Kategori"
        string yearMonth "YYYY-MM"
        number limitAmount "Batas anggaran"
        string createdAt "ISO 8601"
    }

    APP_SETTINGS {
        string key PK "lastBackupAt, sessionUnlocked, onboardingSeen"
        string value "String value"
    }

    CARDS {
        string id PK "UUID v4"
        string name "Nama kartu (mis. Kartu Harian)"
        string tier "MAPLE | TEAK | WALNUT | EBONY"
        string networkLabel "DEBIT | CREDIT"
        string last4 "4 digit akhir virtual"
        string expiryThru "MM/YY"
        string pocketId FK "Sumber dana (pockets.id)"
        number monthlyLimit "Limit bulanan IDR (nullable)"
        string status "ACTIVE | FROZEN"
        string physicalSimulationStatus "NONE | REQUESTED"
        number sortOrder "Urutan kartu"
        string createdAt "ISO 8601"
    }

    POCKETS ||--o{ CARDS : "mendanai"
    CARDS ||--o{ TRANSACTIONS : "digunakan pada"
```

---

## 2. Dexie.js v3 Definition

```typescript
export type AuthProvider = "LOCAL" | "GOOGLE";

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  authProvider: AuthProvider;
  passwordHash: string | null;
  pinHash: string | null;
  recoveryCode: string;
  cycleStartDay: 1 | 25 | 28;
  monthlyTargetRemaining: number | null;
  createdAt: string;
}

// Pada ArthaLocalDB constructor:
this.version(3).stores({
  pockets: "id, kind, sortOrder, isDefault",
  transactions: "id, type, pocketId, targetPocketId, debtId, yearMonth, occurredAt",
  debts: "id, kind, status, dueDate",
  budgets: "id, category, yearMonth, [category+yearMonth]",
  profiles: "id, email",
  settings: "key",
});

// Upgrade v1.4.0 — Dexie v4:
export type CardTier = "MAPLE" | "TEAK" | "WALNUT" | "EBONY";
export type CardStatus = "ACTIVE" | "FROZEN";

export interface DigitalCard {
  id: string;
  name: string;
  tier: CardTier;
  networkLabel: "DEBIT" | "CREDIT";
  last4: string;
  expiryThru: string;
  pocketId: string;
  monthlyLimit: number | null;
  status: CardStatus;
  physicalSimulationStatus: "NONE" | "REQUESTED";
  sortOrder: number;
  createdAt: string;
}

this.version(4).stores({
  pockets: "id, kind, sortOrder, isDefault",
  transactions: "id, type, pocketId, targetPocketId, debtId, cardId, yearMonth, occurredAt",
  debts: "id, kind, status, dueDate",
  budgets: "id, category, yearMonth, [category+yearMonth]",
  profiles: "id, email",
  settings: "key",
  cards: "id, pocketId, tier, status, sortOrder",
});
```
