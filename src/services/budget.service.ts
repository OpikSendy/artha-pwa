import { db, type ArthaLocalDB, type Budget } from "../db/dexie";
import { toYearMonth } from "../utils/date";

export interface UpsertBudgetInput {
  category: string;
  yearMonth: string;
  limitAmount: number;
}

export interface BudgetStatus {
  budget: Budget;
  spent: number;
  remaining: number;
  usagePercent: number;
  isWarning: boolean;
  isExceeded: boolean;
}

export interface CategoryReport {
  yearMonth: string;
  totalIncome: number;
  totalExpense: number;
  savingsRatePercent: number;
  categories: Array<{
    category: string;
    amount: number;
    percent: number;
  }>;
}

/**
 * Create or update a monthly spending budget for a category.
 */
export async function upsertBudget(
  input: UpsertBudgetInput,
  database: ArthaLocalDB = db
): Promise<Budget> {
  const category = input.category.trim();
  if (!category) {
    throw new Error("Kategori anggaran wajib diisi.");
  }
  if (!Number.isInteger(input.limitAmount) || input.limitAmount <= 0) {
    throw new Error("Batas anggaran harus bilangan bulat positif.");
  }

  const existing = await database.budgets
    .where("[category+yearMonth]")
    .equals([category, input.yearMonth])
    .first();

  const record: Budget = existing
    ? { ...existing, limitAmount: input.limitAmount }
    : {
        id: crypto.randomUUID(),
        category,
        yearMonth: input.yearMonth,
        limitAmount: input.limitAmount,
        createdAt: new Date().toISOString(),
      };

  await database.budgets.put(record);
  return record;
}

/**
 * Compute monthly spending progress against defined category budgets (respecting cycleStartDay).
 */
export async function getBudgetStatuses(
  yearMonth: string,
  database: ArthaLocalDB = db
): Promise<BudgetStatus[]> {
  const profile = await database.profiles.toCollection().first();
  const cycleStartDay = profile?.cycleStartDay ?? 1;

  const [budgets, allTxs] = await Promise.all([
    database.budgets.where("yearMonth").equals(yearMonth).toArray(),
    cycleStartDay === 1
      ? database.transactions.where("yearMonth").equals(yearMonth).toArray()
      : database.transactions.where("type").equals("EXPENSE").toArray(),
  ]);

  const spentByCategory = new Map<string, number>();
  for (const tx of allTxs) {
    if (tx.type !== "EXPENSE") continue;
    if (toYearMonth(tx.occurredAt, cycleStartDay) !== yearMonth) continue;
    spentByCategory.set(
      tx.category,
      (spentByCategory.get(tx.category) ?? 0) + tx.amount
    );
  }

  return budgets.map((budget) => {
    const spent = spentByCategory.get(budget.category) ?? 0;
    const remaining = budget.limitAmount - spent;
    const usagePercent = Math.round((spent / budget.limitAmount) * 100);
    return {
      budget,
      spent,
      remaining,
      usagePercent,
      isWarning: usagePercent >= 85 && spent <= budget.limitAmount,
      isExceeded: spent > budget.limitAmount,
    };
  });
}

/**
 * Generate a monthly expense composition and savings rate report (respecting cycleStartDay).
 */
export async function getCategoryReport(
  yearMonth: string,
  database: ArthaLocalDB = db
): Promise<CategoryReport> {
  const profile = await database.profiles.toCollection().first();
  const cycleStartDay = profile?.cycleStartDay ?? 1;

  const txs =
    cycleStartDay === 1
      ? await database.transactions.where("yearMonth").equals(yearMonth).toArray()
      : await database.transactions
          .where("type")
          .anyOf("INCOME", "EXPENSE")
          .toArray();

  let totalIncome = 0;
  let totalExpense = 0;
  const byCategory = new Map<string, number>();

  for (const tx of txs) {
    if (tx.type !== "INCOME" && tx.type !== "EXPENSE") continue;
    if (toYearMonth(tx.occurredAt, cycleStartDay) !== yearMonth) continue;

    if (tx.type === "INCOME") totalIncome += tx.amount;
    if (tx.type === "EXPENSE") {
      totalExpense += tx.amount;
      byCategory.set(tx.category, (byCategory.get(tx.category) ?? 0) + tx.amount);
    }
  }

  const savingsRatePercent =
    totalIncome > 0
      ? Math.round(((totalIncome - totalExpense) / totalIncome) * 100)
      : 0;

  const categories = Array.from(byCategory.entries())
    .sort(([, a], [, b]) => b - a)
    .map(([category, amount]) => ({
      category,
      amount,
      percent: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0,
    }));

  return {
    yearMonth,
    totalIncome,
    totalExpense,
    savingsRatePercent,
    categories,
  };
}
