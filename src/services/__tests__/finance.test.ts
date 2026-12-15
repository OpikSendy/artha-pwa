import { indexedDB, IDBKeyRange } from "fake-indexeddb";
import Dexie from "dexie";
import { beforeEach, describe, expect, it } from "bun:test";
import { ArthaLocalDB } from "../../db/dexie";

Dexie.dependencies.indexedDB = indexedDB;
Dexie.dependencies.IDBKeyRange = IDBKeyRange;
import { ensureInitialSeed } from "../../db/seed";
import {
  createPocket,
  deleteTransaction,
  getMonthlySummaries,
  recordTransaction,
} from "../finance.service";
import { createDebt, settleDebt } from "../debt.service";
import {
  exportBackupPayload,
  exportTransactionsCsv,
  restoreFromBackup,
} from "../backup.service";
import { formatRupiah, parseRupiahInput } from "../../utils/currency";

let testDb: ArthaLocalDB;

beforeEach(async () => {
  testDb = new ArthaLocalDB(`artha_test_${crypto.randomUUID()}`);
  await ensureInitialSeed(testDb);
});

describe("ARTHA Currency Utilities", () => {
  it("formats and parses Indonesian Rupiah cleanly", () => {
    expect(formatRupiah(28450000)).toBe("Rp 28.450.000");
    expect(formatRupiah(8500000, { sign: "+" })).toBe("+Rp 8.500.000");
    expect(parseRupiahInput("Rp 150.000")).toBe(150000);
  });
});

describe("ARTHA Finance Service & Monthly Cards", () => {
  it("seeds default pockets idempotently", async () => {
    await ensureInitialSeed(testDb);
    const pockets = await testDb.pockets.orderBy("sortOrder").toArray();
    expect(pockets).toHaveLength(2);
    expect(pockets[0]?.name).toBe("Operasional Harian");
    expect(pockets[1]?.name).toBe("Dana Darurat");
  });

  it("handles INCOME, EXPENSE, TRANSFER, and monthly card aggregation without counting internal transfers", async () => {
    await recordTransaction(
      {
        type: "INCOME",
        amount: 8_500_000,
        category: "Gaji Bulanan",
        pocketId: "pocket-operasional",
        occurredAt: "2026-12-01T09:00:00.000Z",
      },
      testDb
    );

    await recordTransaction(
      {
        type: "EXPENSE",
        amount: 2_680_000,
        category: "Kebutuhan Rumah",
        pocketId: "pocket-operasional",
        occurredAt: "2026-12-05T14:00:00.000Z",
      },
      testDb
    );

    const { transaction: transferTx } = await recordTransaction(
      {
        type: "TRANSFER",
        amount: 2_000_000,
        category: "Alokasi Darurat",
        pocketId: "pocket-operasional",
        targetPocketId: "pocket-dana-darurat",
        occurredAt: "2026-12-06T10:00:00.000Z",
      },
      testDb
    );

    const operasional = await testDb.pockets.get("pocket-operasional");
    const darurat = await testDb.pockets.get("pocket-dana-darurat");
    expect(operasional?.balance).toBe(3_820_000);
    expect(darurat?.balance).toBe(2_000_000);

    const summaries = await getMonthlySummaries(2026, testDb, new Date("2026-12-15T00:00:00Z"));
    expect(summaries).toHaveLength(1);
    expect(summaries[0]).toEqual({
      yearMonth: "2026-12",
      totalIncome: 8_500_000,
      totalExpense: 2_680_000,
      remaining: 5_820_000,
      ratio: 68,
      badge: "Aktif",
    });

    // Reverse transfer via deleteTransaction
    await deleteTransaction(transferTx.id, testDb);
    expect((await testDb.pockets.get("pocket-operasional"))?.balance).toBe(5_820_000);
    expect((await testDb.pockets.get("pocket-dana-darurat"))?.balance).toBe(0);
  });

  it("creates custom pocket and tracks debt partial/full settlement", async () => {
    const laptopPocket = await createPocket(
      { name: "Beli Laptop", targetAmount: 12_000_000 },
      testDb
    );
    expect(laptopPocket.targetAmount).toBe(12_000_000);

    await recordTransaction(
      {
        type: "INCOME",
        amount: 5_000_000,
        category: "Bonus Proyek",
        pocketId: "pocket-operasional",
        occurredAt: "2026-12-10T08:00:00.000Z",
      },
      testDb
    );

    const receivable = await createDebt(
      {
        kind: "RECEIVABLE",
        personName: "Rangga Pratama",
        totalAmount: 1_000_000,
        dueDate: "2026-12-20",
        note: "Talangan tiket",
      },
      testDb
    );

    const partial = await settleDebt(
      {
        debtId: receivable.id,
        amount: 400_000,
        pocketId: "pocket-operasional",
        occurredAt: "2026-12-12T12:00:00.000Z",
      },
      testDb
    );
    expect(partial.debt.status).toBe("PARTIAL");
    expect(partial.debt.remainingAmount).toBe(600_000);

    const paid = await settleDebt(
      {
        debtId: receivable.id,
        amount: 600_000,
        pocketId: "pocket-operasional",
        occurredAt: "2026-12-14T12:00:00.000Z",
      },
      testDb
    );
    expect(paid.debt.status).toBe("PAID");
    expect(paid.debt.remainingAmount).toBe(0);
    expect((await testDb.pockets.get("pocket-operasional"))?.balance).toBe(6_000_000);
  });

  it("exports and restores JSON backup atomically and generates CSV", async () => {
    await recordTransaction(
      {
        type: "INCOME",
        amount: 3_000_000,
        category: "Freelance",
        note: "Cut Mutia desain",
        pocketId: "pocket-operasional",
        occurredAt: "2026-12-11T10:00:00.000Z",
      },
      testDb
    );

    const backup = await exportBackupPayload(testDb);
    const csv = await exportTransactionsCsv(testDb);
    expect(csv).toContain("Freelance");
    expect(csv).toContain("3000000");

    const restoredDb = new ArthaLocalDB(`artha_restore_${crypto.randomUUID()}`);
    const counts = await restoreFromBackup(backup, restoredDb);
    expect(counts.pockets).toBe(2);
    expect(counts.transactions).toBe(1);
    expect((await restoredDb.pockets.get("pocket-operasional"))?.balance).toBe(3_000_000);
  });
});
