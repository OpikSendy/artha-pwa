import { indexedDB, IDBKeyRange } from "fake-indexeddb";
import Dexie from "dexie";
import { beforeEach, describe, expect, it } from "bun:test";
import { ArthaLocalDB } from "../../db/dexie";

Dexie.dependencies.indexedDB = indexedDB;
Dexie.dependencies.IDBKeyRange = IDBKeyRange;

import {
  getAuthState,
  hashSecret,
  lockSession,
  loginWithGoogleProfile,
  loginWithPassword,
  loginWithPin,
  registerLocalAccount,
  resetPasswordWithRecovery,
  verifySecret,
} from "../auth.service";
import { getMonthlySummaries } from "../finance.service";
import { exportBackupPayload, restoreFromBackup } from "../backup.service";

let testDb: ArthaLocalDB;

beforeEach(() => {
  testDb = new ArthaLocalDB(`artha_auth_test_${crypto.randomUUID()}`);
});

describe("ARTHA Local Auth & Crypto Service (v1.2)", () => {
  it("hashes secrets with PBKDF2 salt and verifies accurately", async () => {
    const hash = await hashSecret("Artha2026");
    expect(hash.startsWith("pbkdf2:")).toBe(true);
    expect(hash).not.toContain("Artha2026");
    expect(await verifySecret("Artha2026", hash)).toBe(true);
    expect(await verifySecret("WrongPass1", hash)).toBe(false);
  });

  it("registers account, seeds initial balance, locks, and unlocks via password or PIN", async () => {
    const profile = await registerLocalAccount(
      {
        fullName: "Bagus Tri Wicaksono",
        email: "Bagus@Example.com",
        phone: "08123456789",
        password: "Password123",
        pin: "250826",
        initialBalance: 5_000_000,
        cycleStartDay: 25,
        monthlyTargetRemaining: 1_500_000,
      },
      testDb
    );

    expect(profile.email).toBe("bagus@example.com");
    expect(profile.cycleStartDay).toBe(25);
    expect(profile.monthlyTargetRemaining).toBe(1_500_000);
    expect(profile.recoveryCode).toHaveLength(8);

    const mainWallet = await testDb.pockets.get("pocket-operasional");
    expect(mainWallet?.balance).toBe(5_000_000);

    // OPENING_BALANCE populates the active monthly card without inflating totalIncome
    const summaries = await getMonthlySummaries(
      new Date().getFullYear(),
      testDb
    );
    expect(summaries).toHaveLength(1);
    expect(summaries[0]?.openingBalance).toBe(5_000_000);
    expect(summaries[0]?.totalIncome).toBe(0);
    expect(summaries[0]?.availableFunds).toBe(5_000_000);
    expect(summaries[0]?.remaining).toBe(5_000_000);

    let auth = await getAuthState(testDb);
    expect(auth.sessionUnlocked).toBe(true);

    await lockSession(testDb);
    auth = await getAuthState(testDb);
    expect(auth.sessionUnlocked).toBe(false);

    await loginWithPin("250826", testDb);
    expect((await getAuthState(testDb)).sessionUnlocked).toBe(true);

    await lockSession(testDb);
    await loginWithPassword("bagus@example.com", "Password123", testDb);
    expect((await getAuthState(testDb)).sessionUnlocked).toBe(true);

    // Reset password using recoveryCode
    await lockSession(testDb);
    await resetPasswordWithRecovery(
      { verifier: profile.recoveryCode, newPassword: "NewPassword99" },
      testDb
    );
    await lockSession(testDb);
    await loginWithPassword("bagus@example.com", "NewPassword99", testDb);
    expect((await getAuthState(testDb)).sessionUnlocked).toBe(true);
  });

  it("supports Google GIS profile sign-in and v3 backup round-trip", async () => {
    const googleProfile = await loginWithGoogleProfile(
      { email: "Satjan.Lingga@gmail.com", fullName: "Satjan Lingga" },
      testDb
    );
    expect(googleProfile.authProvider).toBe("GOOGLE");
    expect((await getAuthState(testDb)).sessionUnlocked).toBe(true);

    const backupV4 = await exportBackupPayload(testDb);
    expect(backupV4.schemaVersion).toBe(4);
    expect(backupV4.data.profiles).toHaveLength(1);

    const restoredDb = new ArthaLocalDB(`artha_restore_v4_${crypto.randomUUID()}`);
    const counts = await restoreFromBackup(backupV4, restoredDb);
    expect(counts.profiles).toBe(1);
    expect((await getAuthState(restoredDb)).profile?.fullName).toBe("Satjan Lingga");
  });
});
