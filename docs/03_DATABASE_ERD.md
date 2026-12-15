# 03 — Database ERD & Local Storage Schema: ARTHA (v1.2 / Dexie v3)

ARTHA v1.2 meningkatkan skema IndexedDB menjadi **Dexie `version(3)`** dengan menambahkan tabel `profiles` untuk menyimpan akun lokal, hash kata sandi/PIN, serta preferensi siklus gajian.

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
```
