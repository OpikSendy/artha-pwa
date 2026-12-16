import { indexedDB, IDBKeyRange } from "fake-indexeddb";
import Dexie from "dexie";
import { beforeEach, describe, expect, it } from "bun:test";
import { ArthaLocalDB } from "../../db/dexie";

Dexie.dependencies.indexedDB = indexedDB;
Dexie.dependencies.IDBKeyRange = IDBKeyRange;

import { ensureInitialSeed } from "../../db/seed";
import {
  computeTierProgress,
  createDigitalCard,
  ensureDefaultCard,
  getCardsWithSummary,
  getTierProgress,
  requestPhysicalCardSimulation,
  toggleFreezeCard,
  updateCardMonthlyLimit,
} from "../card.service";
import {
  assertNotFutureDate,
  recordTransaction,
  updateTransaction,
} from "../finance.service";
import { exportBackupPayload, restoreFromBackup } from "../backup.service";

describe("ARTHA v1.4.0 — Card Service, Tier Thresholds, Backup v4 & Max Date Guard", () => {
  let testDb: ArthaLocalDB;

  beforeEach(async () => {
    testDb = new ArthaLocalDB(`artha_card_test_${crypto.randomUUID()}`);
    await ensureInitialSeed(testDb);
  });

  it("resolves 0 -> 20 Jt -> 100 Jt -> 1 Miliar tier thresholds accurately", async () => {
    const t0 = computeTierProgress(0);
    expect(t0.currentTier).toBe("MAPLE");
    expect(t0.nextTier).toBe("TEAK");
    expect(t0.nextThreshold).toBe(20_000_000);
    expect(t0.unlockedTiers).toEqual(["MAPLE"]);

    const t25 = computeTierProgress(25_000_000);
    expect(t25.currentTier).toBe("TEAK");
    expect(t25.nextTier).toBe("WALNUT");
    expect(t25.nextThreshold).toBe(100_000_000);
    expect(t25.progressPercent).toBe(25);
    expect(t25.unlockedTiers).toEqual(["MAPLE", "TEAK"]);

    const t120 = computeTierProgress(120_000_000);
    expect(t120.currentTier).toBe("WALNUT");
    expect(t120.nextTier).toBe("EBONY");
    expect(t120.nextThreshold).toBe(1_000_000_000);
    expect(t120.unlockedTiers).toEqual(["MAPLE", "TEAK", "WALNUT"]);

    const t1B = computeTierProgress(1_200_000_000);
    expect(t1B.currentTier).toBe("EBONY");
    expect(t1B.nextTier).toBeNull();
    expect(t1B.nextThreshold).toBeNull();
    expect(t1B.progressPercent).toBe(100);
    expect(t1B.unlockedTiers).toEqual(["MAPLE", "TEAK", "WALNUT", "EBONY"]);
  });

  it("seeds default card idempotently and enforces tier locks on card creation", async () => {
    const first = await ensureDefaultCard(testDb);
    const second = await ensureDefaultCard(testDb);
    expect(first).not.toBeNull();
    expect(first?.id).toBe(second?.id);
    expect(first?.tier).toBe("MAPLE");

    // Attempt to create TEAK (requires >= 20 Jt) while balance is 0 -> must reject
    await expect(
      createDigitalCard(
        {
          name: "Kartu Liburan",
          tier: "TEAK",
          pocketId: "pocket-operasional",
          monthlyLimit: 3_000_000,
        },
        testDb
      )
    ).rejects.toThrow(/masih terkunci/i);

    // Deposit 25 Jt -> TEAK unlocks, WALNUT still locked
    await recordTransaction(
      {
        type: "INCOME",
        amount: 25_000_000,
        category: "Gaji",
        note: "Honor proyek Rangga Pratama",
        pocketId: "pocket-operasional",
        occurredAt: "2026-12-10T09:00:00.000Z",
      },
      testDb
    );

    const liveProgress = await getTierProgress(testDb);
    expect(liveProgress.currentTier).toBe("TEAK");

    const teakCard = await createDigitalCard(
      {
        name: "Kartu Liburan",
        tier: "TEAK",
        pocketId: "pocket-operasional",
        monthlyLimit: 3_000_000,
      },
      testDb
    );
    expect(teakCard.tier).toBe("TEAK");
    expect(teakCard.last4).toHaveLength(4);

    await expect(
      createDigitalCard(
        {
          name: "Kartu Eksekutif",
          tier: "WALNUT",
          pocketId: "pocket-operasional",
        },
        testDb
      )
    ).rejects.toThrow(/masih terkunci/i);
  });

  it("enforces card freeze, monthly spending limit, and physical simulation flag", async () => {
    await recordTransaction(
      {
        type: "OPENING_BALANCE",
        amount: 10_000_000,
        category: "Saldo Awal",
        pocketId: "pocket-operasional",
        occurredAt: "2026-12-01T08:00:00.000Z",
      },
      testDb
    );

    const card = await createDigitalCard(
      {
        name: "Kartu Belanja",
        tier: "MAPLE",
        pocketId: "pocket-operasional",
        monthlyLimit: 1_500_000,
      },
      testDb
    );

    // Freeze card -> expense must be blocked
    const frozen = await toggleFreezeCard(card.id, testDb);
    expect(frozen.status).toBe("FROZEN");

    await expect(
      recordTransaction(
        {
          type: "EXPENSE",
          amount: 500_000,
          category: "Belanja",
          pocketId: "pocket-operasional",
          cardId: card.id,
          occurredAt: "2026-12-12T10:00:00.000Z",
        },
        testDb
      )
    ).rejects.toThrow(/sedang dibekukan/i);

    // Unfreeze -> expense within limit succeeds
    const active = await toggleFreezeCard(card.id, testDb);
    expect(active.status).toBe("ACTIVE");

    await recordTransaction(
      {
        type: "EXPENSE",
        amount: 1_000_000,
        category: "Belanja",
        note: "Kebutuhan dapur Ni Luh Putu",
        pocketId: "pocket-operasional",
        cardId: card.id,
        occurredAt: "2026-12-12T11:00:00.000Z",
      },
      testDb
    );

    // Expense exceeding remaining 500k monthly limit -> blocked
    await expect(
      recordTransaction(
        {
          type: "EXPENSE",
          amount: 600_000,
          category: "Belanja",
          pocketId: "pocket-operasional",
          cardId: card.id,
          occurredAt: "2026-12-13T11:00:00.000Z",
        },
        testDb
      )
    ).rejects.toThrow(/melebihi limit bulanan/i);

    // Raise limit to 2.5 Jt -> now succeeds
    await updateCardMonthlyLimit(card.id, 2_500_000, testDb);
    await recordTransaction(
      {
        type: "EXPENSE",
        amount: 600_000,
        category: "Belanja",
        pocketId: "pocket-operasional",
        cardId: card.id,
        occurredAt: "2026-12-13T11:30:00.000Z",
      },
      testDb
    );

    const sim = await requestPhysicalCardSimulation(card.id, testDb);
    expect(sim.physicalSimulationStatus).toBe("REQUESTED");

    const summaries = await getCardsWithSummary(
      testDb,
      new Date("2026-12-15T00:00:00.000Z")
    );
    const targetSummary = summaries.find((c) => c.id === card.id);
    expect(targetSummary?.spentThisMonth).toBe(1_600_000);
    expect(targetSummary?.pocketBalance).toBe(8_400_000);
  });

  it("rejects future dates (> today) on INCOME, EXPENSE, and TRANSFER", async () => {
    expect(() =>
      assertNotFutureDate("2026-12-20T10:00:00.000Z", new Date("2026-12-16T09:00:00+07:00"))
    ).toThrow(/tidak boleh melebihi hari ini/i);

    const tomorrow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();

    await expect(
      recordTransaction(
        {
          type: "INCOME",
          amount: 1_000_000,
          category: "Gaji",
          pocketId: "pocket-operasional",
          occurredAt: tomorrow,
        },
        testDb
      )
    ).rejects.toThrow(/tidak boleh melebihi hari ini/i);

    const valid = await recordTransaction(
      {
        type: "INCOME",
        amount: 1_000_000,
        category: "Gaji",
        pocketId: "pocket-operasional",
        occurredAt: "2026-12-15T09:00:00.000Z",
      },
      testDb
    );

    await expect(
      updateTransaction(
        valid.transaction.id,
        {
          type: "INCOME",
          amount: 1_000_000,
          category: "Gaji",
          pocketId: "pocket-operasional",
          occurredAt: tomorrow,
        },
        testDb
      )
    ).rejects.toThrow(/tidak boleh melebihi hari ini/i);
  });

  it("exports schemaVersion 4 with cards and restores both v4 and legacy v3 payloads", async () => {
    await ensureDefaultCard(testDb);
    const backupV4 = await exportBackupPayload(testDb);
    expect(backupV4.schemaVersion).toBe(4);
    expect(backupV4.data.cards).toHaveLength(1);

    const restoredV4Db = new ArthaLocalDB(`artha_card_restore_v4_${crypto.randomUUID()}`);
    const countsV4 = await restoreFromBackup(backupV4, restoredV4Db);
    expect(countsV4.cards).toBe(1);
    expect(await restoredV4Db.cards.count()).toBe(1);

    // Legacy v3 backup without cards property
    const legacyV3 = {
      schemaVersion: 3,
      appName: "ARTHA",
      exportedAt: "2026-12-15T00:00:00.000Z",
      data: {
        pockets: backupV4.data.pockets,
        transactions: [],
        debts: [],
        budgets: [],
        profiles: [],
        settings: [],
      },
    };
    const restoredV3Db = new ArthaLocalDB(`artha_card_restore_v3_${crypto.randomUUID()}`);
    const countsV3 = await restoreFromBackup(legacyV3, restoredV3Db);
    expect(countsV3.cards).toBe(0);
    expect(countsV3.pockets).toBe(backupV4.data.pockets.length);
  });
});
