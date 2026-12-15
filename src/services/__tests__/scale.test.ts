import { indexedDB, IDBKeyRange } from "fake-indexeddb";
import Dexie from "dexie";
import { describe, expect, it } from "bun:test";
import { ArthaLocalDB, type Transaction } from "../../db/dexie";

Dexie.dependencies.indexedDB = indexedDB;
Dexie.dependencies.IDBKeyRange = IDBKeyRange;

import { ensureInitialSeed } from "../../db/seed";
import { getMonthlySummaries } from "../finance.service";
import { getBudgetStatuses, getCategoryReport, upsertBudget } from "../budget.service";

describe("ARTHA Scale & Stress Benchmark (100,000 Mock Transactions)", () => {
  it("handles 100,000 transactions with fast indexed queries", async () => {
    const scaleDb = new ArthaLocalDB(`artha_scale_${crypto.randomUUID()}`);
    await ensureInitialSeed(scaleDb);

    const TOTAL = 100_000;
    const BATCH = 10_000;
    const categories = ["Makan", "Belanja", "Transport", "Tagihan", "Hiburan"];
    const years = [2024, 2025, 2026];

    const seedStart = performance.now();
    for (let offset = 0; offset < TOTAL; offset += BATCH) {
      const rows: Transaction[] = new Array(BATCH);
      for (let i = 0; i < BATCH; i++) {
        const idx = offset + i;
        const year = years[Math.floor(idx / 12) % 3];
        const month = String((idx % 12) + 1).padStart(2, "0");
        const day = String((idx % 28) + 1).padStart(2, "0");
        const isIncome = idx % 10 === 0;
        const ym = `${year}-${month}`;
        rows[i] = {
          id: `tx-${idx}`,
          type: isIncome ? "INCOME" : "EXPENSE",
          amount: isIncome ? 5_000_000 : 75_000,
          category: isIncome ? "Gaji" : categories[idx % categories.length],
          note: "",
          pocketId: "pocket-operasional",
          targetPocketId: null,
          debtId: null,
          occurredAt: `${ym}-${day}T12:00:00.000Z`,
          yearMonth: ym,
          createdAt: "2026-12-15T00:00:00.000Z",
        };
      }
      await scaleDb.transactions.bulkAdd(rows);
    }
    const seedMs = Math.round(performance.now() - seedStart);

    await upsertBudget(
      { category: "Makan", yearMonth: "2026-12", limitAmount: 50_000_000 },
      scaleDb
    );

    const t1 = performance.now();
    const summaries = await getMonthlySummaries(
      2026,
      scaleDb,
      new Date("2026-12-15T00:00:00Z")
    );
    const monthlyMs = Math.round(performance.now() - t1);

    const t2 = performance.now();
    const report = await getCategoryReport("2026-12", scaleDb);
    const reportMs = Math.round(performance.now() - t2);

    const t3 = performance.now();
    const budgets = await getBudgetStatuses("2026-12", scaleDb);
    const budgetMs = Math.round(performance.now() - t3);

    const t4 = performance.now();
    const page1 = await scaleDb.transactions
      .orderBy("occurredAt")
      .reverse()
      .limit(40)
      .toArray();
    const pageMs = Math.round(performance.now() - t4);

    console.log(
      `[SCALE_100K] seed=${seedMs}ms monthly2026=${monthlyMs}ms reportDec=${reportMs}ms budgetDec=${budgetMs}ms page40=${pageMs}ms`
    );

    expect(summaries).toHaveLength(12);
    expect(report.categories.length).toBeGreaterThan(0);
    expect(budgets).toHaveLength(1);
    expect(page1).toHaveLength(40);
    expect(monthlyMs).toBeLessThan(3000);
    expect(pageMs).toBeLessThan(1000);
  }, 30_000);
});
