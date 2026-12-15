import { db, type ArthaLocalDB, type UserProfile } from "../db/dexie";
import { ensureInitialSeed } from "../db/seed";
import { recordTransaction } from "./finance.service";

const PBKDF2_ITERATIONS = 100_000;

function toBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

/**
 * Derive a salted PBKDF2-SHA256 hash using Web Crypto API.
 */
export async function hashSecret(plain: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const enc = new TextEncoder().encode(plain);
  const keyMaterial = await crypto.subtle.importKey("raw", enc, "PBKDF2", false, [
    "deriveBits",
  ]);
  const derived = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    keyMaterial,
    256
  );
  return `pbkdf2:${toBase64(salt)}:${toBase64(new Uint8Array(derived))}`;
}

/**
 * Constant-time-style verification of a plaintext secret against a stored PBKDF2 hash.
 */
export async function verifySecret(
  plain: string,
  storedHash: string | null
): Promise<boolean> {
  if (!storedHash) return false;
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "pbkdf2") return false;
  const salt = fromBase64(parts[1]);
  const expected = fromBase64(parts[2]);

  const enc = new TextEncoder().encode(plain);
  const keyMaterial = await crypto.subtle.importKey("raw", enc, "PBKDF2", false, [
    "deriveBits",
  ]);
  const derived = new Uint8Array(
    await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: salt.buffer as ArrayBuffer,
        iterations: PBKDF2_ITERATIONS,
        hash: "SHA-256",
      },
      keyMaterial,
      256
    )
  );
  if (derived.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < derived.length; i++) {
    diff |= derived[i] ^ expected[i];
  }
  return diff === 0;
}

export function validatePasswordStrength(password: string) {
  const hasMinLength = password.length >= 8;
  const hasLetterAndNumber = /[a-zA-Z]/.test(password) && /\d/.test(password);
  return {
    hasMinLength,
    hasLetterAndNumber,
    valid: hasMinLength && hasLetterAndNumber,
  };
}

function generateRecoveryCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

export interface RegisterLocalInput {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  pin?: string | null;
  initialBalance?: number;
  cycleStartDay: 1 | 25 | 28;
  monthlyTargetRemaining?: number | null;
}

/**
 * Register a local ARTHA account, optionally seed initial monthly balance, and unlock session.
 */
export async function registerLocalAccount(
  input: RegisterLocalInput,
  database: ArthaLocalDB = db
): Promise<UserProfile> {
  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();
  if (!fullName) throw new Error("Nama lengkap wajib diisi.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Format email tidak valid.");
  }

  const strength = validatePasswordStrength(input.password);
  if (!strength.valid) {
    throw new Error("Kata sandi minimal 8 karakter serta mengandung huruf dan angka.");
  }

  let pinHash: string | null = null;
  if (input.pin) {
    if (!/^\d{6}$/.test(input.pin)) {
      throw new Error("PIN harus terdiri dari 6 digit angka.");
    }
    pinHash = await hashSecret(input.pin);
  }

  const passwordHash = await hashSecret(input.password);
  const profile: UserProfile = {
    id: "local-user",
    fullName,
    email,
    phone: (input.phone ?? "").trim(),
    authProvider: "LOCAL",
    passwordHash,
    pinHash,
    recoveryCode: generateRecoveryCode(),
    cycleStartDay: input.cycleStartDay,
    monthlyTargetRemaining:
      input.monthlyTargetRemaining && input.monthlyTargetRemaining > 0
        ? Math.trunc(input.monthlyTargetRemaining)
        : null,
    createdAt: new Date().toISOString(),
  };

  await ensureInitialSeed(database);
  await database.transaction("rw", [database.profiles, database.settings], async () => {
    await database.profiles.clear();
    await database.profiles.add(profile);
    await database.settings.put({ key: "sessionUnlocked", value: "true" });
    await database.settings.put({ key: "onboardingSeen", value: "true" });
  });

  if (input.initialBalance && Number.isInteger(input.initialBalance) && input.initialBalance > 0) {
    const defaultPocket =
      (await database.pockets.get("pocket-operasional")) ??
      (await database.pockets.orderBy("sortOrder").first());
    if (defaultPocket) {
      await recordTransaction(
        {
          type: "OPENING_BALANCE",
          amount: input.initialBalance,
          category: "Saldo Awal",
          note: "Saldo awal pendaftaran",
          pocketId: defaultPocket.id,
          occurredAt: new Date().toISOString(),
        },
        database
      );
    }
  }

  return profile;
}

/**
 * Authenticate using local email and password.
 */
export async function loginWithPassword(
  email: string,
  password: string,
  database: ArthaLocalDB = db
): Promise<UserProfile> {
  const normalizedEmail = email.trim().toLowerCase();
  const profile = await database.profiles.toCollection().first();
  if (!profile) {
    throw new Error("Belum ada akun terdaftar di perangkat ini.");
  }
  if (profile.email !== normalizedEmail) {
    throw new Error("Email tidak sesuai dengan akun lokal.");
  }
  const ok = await verifySecret(password, profile.passwordHash);
  if (!ok) {
    throw new Error("Kata sandi salah.");
  }

  await database.settings.put({ key: "sessionUnlocked", value: "true" });
  return profile;
}

/**
 * Authenticate quickly offline using the 6-digit PIN.
 */
export async function loginWithPin(
  pin: string,
  database: ArthaLocalDB = db
): Promise<UserProfile> {
  const profile = await database.profiles.toCollection().first();
  if (!profile || !profile.pinHash) {
    throw new Error("PIN 6 digit belum diaktifkan pada akun ini.");
  }
  const ok = await verifySecret(pin, profile.pinHash);
  if (!ok) {
    throw new Error("PIN 6 digit salah.");
  }
  await database.settings.put({ key: "sessionUnlocked", value: "true" });
  return profile;
}

/**
 * Sign in or register locally using a verified Google Identity Services profile.
 */
export async function loginWithGoogleProfile(
  googleUser: { email: string; fullName: string },
  database: ArthaLocalDB = db
): Promise<UserProfile> {
  const email = googleUser.email.trim().toLowerCase();
  const fullName = googleUser.fullName.trim() || email.split("@")[0];

  await ensureInitialSeed(database);
  const existing = await database.profiles.toCollection().first();

  if (existing) {
    const updated: UserProfile = {
      ...existing,
      fullName: existing.fullName || fullName,
      email,
      authProvider: existing.passwordHash ? existing.authProvider : "GOOGLE",
    };
    await database.profiles.put(updated);
    await database.settings.put({ key: "sessionUnlocked", value: "true" });
    await database.settings.put({ key: "onboardingSeen", value: "true" });
    return updated;
  }

  const profile: UserProfile = {
    id: "local-user",
    fullName,
    email,
    phone: "",
    authProvider: "GOOGLE",
    passwordHash: null,
    pinHash: null,
    recoveryCode: generateRecoveryCode(),
    cycleStartDay: 1,
    monthlyTargetRemaining: null,
    createdAt: new Date().toISOString(),
  };

  await database.profiles.add(profile);
  await database.settings.put({ key: "sessionUnlocked", value: "true" });
  await database.settings.put({ key: "onboardingSeen", value: "true" });
  return profile;
}

/**
 * Reset local password offline by verifying either the 6-digit PIN or 8-char recoveryCode.
 */
export async function resetPasswordWithRecovery(
  input: { verifier: string; newPassword: string },
  database: ArthaLocalDB = db
): Promise<void> {
  const profile = await database.profiles.toCollection().first();
  if (!profile) throw new Error("Akun lokal tidak ditemukan.");

  const strength = validatePasswordStrength(input.newPassword);
  if (!strength.valid) {
    throw new Error("Kata sandi baru minimal 8 karakter serta huruf dan angka.");
  }

  const trimmed = input.verifier.trim().toUpperCase();
  const matchesRecovery = trimmed === profile.recoveryCode;
  const matchesPin =
    /^\d{6}$/.test(input.verifier.trim()) &&
    (await verifySecret(input.verifier.trim(), profile.pinHash));

  if (!matchesRecovery && !matchesPin) {
    throw new Error("PIN atau Kode Pemulihan tidak cocok.");
  }

  const nextHash = await hashSecret(input.newPassword);
  await database.profiles.put({
    ...profile,
    passwordHash: nextHash,
  });
  await database.settings.put({ key: "sessionUnlocked", value: "true" });
}

export async function lockSession(database: ArthaLocalDB = db): Promise<void> {
  await database.settings.put({ key: "sessionUnlocked", value: "false" });
}

export async function updateProfile(
  patch: Partial<
    Pick<UserProfile, "fullName" | "phone" | "cycleStartDay" | "monthlyTargetRemaining">
  >,
  database: ArthaLocalDB = db
): Promise<UserProfile> {
  const existing = await database.profiles.toCollection().first();
  if (!existing) throw new Error("Profil belum ditemukan.");

  const updated: UserProfile = {
    ...existing,
    ...patch,
    fullName: patch.fullName !== undefined ? patch.fullName.trim() : existing.fullName,
  };
  await database.profiles.put(updated);
  return updated;
}

export async function getAuthState(database: ArthaLocalDB = db): Promise<{
  profile: UserProfile | null;
  sessionUnlocked: boolean;
  onboardingSeen: boolean;
}> {
  const [profile, unlockedSetting, onboardingSetting] = await Promise.all([
    database.profiles.toCollection().first(),
    database.settings.get("sessionUnlocked"),
    database.settings.get("onboardingSeen"),
  ]);

  return {
    profile: profile ?? null,
    sessionUnlocked: unlockedSetting?.value === "true",
    onboardingSeen: onboardingSetting?.value === "true",
  };
}
