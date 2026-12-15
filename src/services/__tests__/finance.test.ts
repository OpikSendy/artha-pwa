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
  getAllocationBreakdown,
  getMonthlySummaries,
  recordTransaction,
  updateTransaction,
} from "../finance.service";
import { createDebt, settleDebt } from "../debt.service";
import {
  getBudgetStatuses,
  getCategoryReport,
  upsertBudget,
} from "../budget.service";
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

describe("ARTHA Finance Service v1.1", () => {
  it("seeds default wallets and savings pocket idempotently", async () => {
    await ensureInitialSeed(testDb);
    const pockets = await testDb.pockets.orderBy("sortOrder").toArray();
    expect(pockets).toHaveLength(3);
    expect(pockets[0]?.name).toBe("Rekening Utama");
    expect(pockets[0]?.kind).toBe("WALLET");
    expect(pockets[1]?.name).toBe("Dompet Tunai");
    expect(pockets[1]?.kind).toBe("WALLET");
    expect(pockets[2]?.name).toBe("Dana Darurat");
    expect(pockets[2]?.kind).toBe("SAVINGS");
  });

  it("handles INCOME, EXPENSE, TRANSFER, updateTransaction, and monthly aggregation", async () => {
    await recordTransaction(
      {
        type: "INCOME",
        amount: 8_500_000,
        category: "Gaji",
        pocketId: "pocket-operasional",
        occurredAt: "2026-12-01T09:00:00.000Z",
      },
      testDb
    );

    const { transaction: expenseTx } = await recordTransaction(
      {
        type: "EXPENSE",
        amount: 2_000_000,
        category: "Belanja",
        pocketId: "pocket-operasional",
        occurredAt: "2026-12-05T14:00:00.000Z",
      },
      testDb
    );

    // Edit expense from 2,000,000 to 2,680,000 atomically
    await updateTransaction(
      expenseTx.id,
      {
        type: "EXPENSE",
        amount: 2_680_000,
        category: "Belanja",
        note: "Koreksi nominal",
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

    expect((await testDb.pockets.get("pocket-operasional"))?.balance).toBe(3_820_000);
    expect((await testDb.pockets.get("pocket-dana-darurat"))?.balance).toBe(2_000_000);

    const summaries = await getMonthlySummaries(2026, testDb, new Date("2026-12-15T00:00:00Z"));
    expect(summaries).toHaveLength(1);
    expect(summaries[0]).toEqual({
      yearMonth: "2026-12",
      openingBalance: 0,
      totalIncome: 8_500_000,
      totalExpense: 2_680_000,
      availableFunds: 8_500_000,
      remaining: 5_820_000,
      ratio: 68,
      badge: "Aktif",
    });

    await deleteTransaction(transferTx.id, testDb);
    expect((await testDb.pockets.get("pocket-operasional"))?.balance).toBe(5_820_000);
    expect((await testDb.pockets.get("pocket-dana-darurat"))?.balance).toBe(0);
  });

  it("tracks budgets, category report, and debt settlement", async () => {
    await createPocket(
      { name: "Beli Laptop", kind: "SAVINGS", targetAmount: 12_000_000 },
      testDb
    );

    await recordTransaction(
      {
        type: "INCOME",
        amount: 5_000_000,
        category: "Bonus",
        pocketId: "pocket-operasional",
        occurredAt: "2026-12-10T08:00:00.000Z",
      },
      testDb
    );

    await recordTransaction(
      {
        type: "EXPENSE",
        amount: 900_000,
        category: "Makan",
        pocketId: "pocket-operasional",
        occurredAt: "2026-12-11T12:00:00.000Z",
      },
      testDb
    );

    await upsertBudget(
      { category: "Makan", yearMonth: "2026-12", limitAmount: 1_000_000 },
      testDb
    );

    const budgetStatuses = await getBudgetStatuses("2026-12", testDb);
    expect(budgetStatuses).toHaveLength(1);
    expect(budgetStatuses[0]?.usagePercent).toBe(90);
    expect(budgetStatuses[0]?.isWarning).toBe(true);
    expect(budgetStatuses[0]?.isExceeded).toBe(false);

    const report = await getCategoryReport("2026-12", testDb);
    expect(report.savingsRatePercent).toBe(82);
    expect(report.categories[0]?.category).toBe("Makan");

    const receivable = await createDebt(
      {
        kind: "RECEIVABLE",
        personName: "Rangga Pratama",
        totalAmount: 1_000_000,
        pocketId: "pocket-operasional",
        dueDate: "2026-12-20",
        note: "Talangan tiket",
      },
      testDb
    );
    // Lending 1,000,000 reduced operational balance from 4,100,000 to 3,100,000
    expect((await testDb.pockets.get("pocket-operasional"))?.balance).toBe(3_100_000);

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
    // After full repayment, operational balance is back to 4,100,000
    expect((await testDb.pockets.get("pocket-operasional"))?.balance).toBe(4_100_000);
  });

  it("blocks negative balances on EXPENSE, TRANSFER, and RECEIVABLE", async () => {
    await expect(
      recordTransaction(
        {
          type: "EXPENSE",
          amount: 100_000,
          category: "Makan",
          pocketId: "pocket-operasional",
          occurredAt: "2026-12-15T12:00:00.000Z",
        },
        testDb
      )
    ).rejects.toThrow("tidak cukup");

    await expect(
      recordTransaction(
        {
          type: "TRANSFER",
          amount: 50_000,
          category: "Alokasi",
          pocketId: "pocket-operasional",
          targetPocketId: "pocket-dana-darurat",
          occurredAt: "2026-12-15T12:00:00.000Z",
        },
        testDb
      )
    ).rejects.toThrow("tidak cukup");

    await expect(
      createDebt(
        {
          kind: "RECEIVABLE",
          personName: "Cut Mutia",
          totalAmount: 200_000,
          pocketId: "pocket-operasional",
        },
        testDb
      )
    ).rejects.toThrow("tidak cukup");
  });

  it("exports v2 backup and restores both v1 and v2 backup payloads atomically", async () => {
    await recordTransaction(
      {
        type: "INCOME",
        amount: 3_000_000,
        category: "Proyek",
        note: "Cut Mutia desain",
        pocketId: "pocket-operasional",
        occurredAt: "2026-12-11T10:00:00.000Z",
      },
      testDb
    );

    const backupV3 = await exportBackupPayload(testDb);
    expect(backupV3.schemaVersion).toBe(3);

    const csv = await exportTransactionsCsv(testDb);
    expect(csv).toContain("Proyek");

    const restoredV2Db = new ArthaLocalDB(`artha_restore_v2_${crypto.randomUUID()}`);
    const countsV2 = await restoreFromBackup(backupV3, restoredV2Db);
    expect(countsV2.pockets).toBe(3);
    expect((await restoredV2Db.pockets.get("pocket-operasional"))?.balance).toBe(3_000_000);

    // Backward-compatible v1 restore
    const v1Payload = {
      schemaVersion: 1,
      appName: "ARTHA",
      exportedAt: "2026-12-15T00:00:00.000Z",
      data: {
        pockets: [
          {
            id: "pocket-operasional",
            name: "Operasional Harian",
            icon: "wallet",
            balance: 1_500_000,
            targetAmount: null,
            isDefault: true,
            sortOrder: 1,
            createdAt: "2026-12-15T00:00:00.000Z",
          },
        ],
        transactions: [],
        debts: [],
        settings: [],
      },
    };
    const restoredV1Db = new ArthaLocalDB(`artha_restore_v1_${crypto.randomUUID()}`);
    await restoreFromBackup(v1Payload, restoredV1Db);
    expect((await restoredV1Db.pockets.get("pocket-operasional"))?.kind).toBe("WALLET");
  });

  it("reconciles OPENING_BALANCE -> TRANSFER -> EXPENSE across monthly summary and allocation breakdown (v1.3.1)", async () => {
    await recordTransaction(
      {
        type: "OPENING_BALANCE",
        amount: 5_000_000,
        category: "Saldo Awal",
        pocketId: "pocket-operasional",
        occurredAt: "2026-12-01T08:00:00.000Z",
      },
      testDb
    );

    await recordTransaction(
      {
        type: "TRANSFER",
        amount: 1_000_000,
        category: "Pindah Kantong",
        pocketId: "pocket-operasional",
        targetPocketId: "pocket-tunai",
        occurredAt: "2026-12-02T09:00:00.000Z",
      },
      testDb
    );

    await recordTransaction(
      {
        type: "TRANSFER",
        amount: 1_000_000,
        category: "Nabung Darurat",
        pocketId: "pocket-operasional",
        targetPocketId: "pocket-dana-darurat",
        occurredAt: "2026-12-03T09:00:00.000Z",
      },
      testDb
    );

    await recordTransaction(
      {
        type: "EXPENSE",
        amount: 250_000,
        category: "Makan",
        pocketId: "pocket-tunai",
        occurredAt: "2026-12-04T12:00:00.000Z",
      },
      testDb
    );

    const allocation = await getAllocationBreakdown(testDb);
    expect(allocation.totalBalance).toBe(4_750_000);
    expect(allocation.walletBalance).toBe(3_750_000);
    expect(allocation.savingsBalance).toBe(1_000_000);
    expect(allocation.items[0]?.id).toBe("pocket-operasional");
    expect(allocation.items[0]?.balance).toBe(3_000_000);
    expect(allocation.items[0]?.sharePercent).toBe(63);

    const summaries = await getMonthlySummaries(
      2026,
      testDb,
      new Date("2026-12-15T00:00:00Z")
    );
    expect(summaries).toHaveLength(1);
    expect(summaries[0]).toEqual({
      yearMonth: "2026-12",
      openingBalance: 5_000_000,
      totalIncome: 0,
      totalExpense: 250_000,
      availableFunds: 5_000_000,
      remaining: 4_750_000,
      ratio: 95,
      badge: "Aktif",
    });
  });
});
