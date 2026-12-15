# 02 — Technical Requirement Document (TRD): ARTHA (v1.2)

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
