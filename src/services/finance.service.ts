import { db, type ArthaLocalDB, type Pocket, type Transaction } from "../db/dexie";
import { toYearMonth } from "../utils/date";

export interface RecordTransactionInput {
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  amount: number;
  category: string;
  note?: string;
  pocketId: string;
  targetPocketId?: string | null;
  occurredAt: string;
}

export interface MonthlySummary {
  yearMonth: string;
  totalIncome: number;
  totalExpense: number;
  remaining: number;
  ratio: number; // 0 - 100
  badge: "Aktif" | "Hemat" | "Defisit";
}

function assertPositiveInteger(amount: number, field = "amount"): number {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error(`${field} harus berupa bilangan bulat positif.`);
  }
  return amount;
}

async function applyPocketDelta(
  database: ArthaLocalDB,
  pocketId: string,
  delta: number
): Promise<Pocket> {
  const pocket = await database.pockets.get(pocketId);
  if (!pocket) {
    throw new Error(`Kantong tidak ditemukan: ${pocketId}`);
  }
  const updated: Pocket = {
    ...pocket,
    balance: pocket.balance + delta,
  };
  await database.pockets.put(updated);
  return updated;
}

/**
 * Record INCOME, EXPENSE, or internal TRANSFER atomically and update pocket balances.
 */
export async function recordTransaction(
  input: RecordTransactionInput,
  database: ArthaLocalDB = db
): Promise<{ transaction: Transaction; updatedPockets: Pocket[] }> {
  const amount = assertPositiveInteger(input.amount, "Nominal");

  if (input.type === "TRANSFER") {
    if (!input.targetPocketId) {
      throw new Error("Kantong tujuan wajib dipilih untuk pindah kantong.");
    }
    if (input.targetPocketId === input.pocketId) {
      throw new Error("Kantong asal dan tujuan tidak boleh sama.");
    }
  }

  const now = new Date().toISOString();
  const txRecord: Transaction = {
    id: crypto.randomUUID(),
    type: input.type,
    amount,
    category: input.category.trim() || (input.type === "TRANSFER" ? "Pindah Kantong" : "Umum"),
    note: (input.note ?? "").trim(),
    pocketId: input.pocketId,
    targetPocketId: input.type === "TRANSFER" ? (input.targetPocketId ?? null) : null,
    debtId: null,
    occurredAt: input.occurredAt,
    yearMonth: toYearMonth(input.occurredAt),
    createdAt: now,
  };

  const updatedPockets: Pocket[] = [];

  await database.transaction("rw", [database.pockets, database.transactions], async () => {
    if (input.type === "INCOME") {
      updatedPockets.push(await applyPocketDelta(database, input.pocketId, amount));
    } else if (input.type === "EXPENSE") {
      updatedPockets.push(await applyPocketDelta(database, input.pocketId, -amount));
    } else if (input.type === "TRANSFER" && input.targetPocketId) {
      updatedPockets.push(await applyPocketDelta(database, input.pocketId, -amount));
      updatedPockets.push(await applyPocketDelta(database, input.targetPocketId, amount));
    }
    await database.transactions.add(txRecord);
  });

  return { transaction: txRecord, updatedPockets };
}

/**
 * Delete a transaction and reverse its pocket balance effect atomically.
 * Note: DEBT_PAYMENT reversal also restores the linked debt's remainingAmount.
 */
export async function deleteTransaction(
  transactionId: string,
  database: ArthaLocalDB = db
): Promise<void> {
  await database.transaction(
    "rw",
    [database.pockets, database.transactions, database.debts],
    async () => {
      const existing = await database.transactions.get(transactionId);
      if (!existing) {
        throw new Error("Transaksi tidak ditemukan.");
      }

      if (existing.type === "INCOME") {
        await applyPocketDelta(database, existing.pocketId, -existing.amount);
      } else if (existing.type === "EXPENSE") {
        await applyPocketDelta(database, existing.pocketId, existing.amount);
      } else if (existing.type === "TRANSFER" && existing.targetPocketId) {
        await applyPocketDelta(database, existing.pocketId, existing.amount);
        await applyPocketDelta(database, existing.targetPocketId, -existing.amount);
      } else if (existing.type === "DEBT_PAYMENT" && existing.debtId) {
        const debt = await database.debts.get(existing.debtId);
        if (debt) {
          const pocketDelta = debt.kind === "PAYABLE" ? existing.amount : -existing.amount;
          await applyPocketDelta(database, existing.pocketId, pocketDelta);
          const restoredRemaining = Math.min(
            debt.totalAmount,
            debt.remainingAmount + existing.amount
          );
          await database.debts.put({
            ...debt,
            remainingAmount: restoredRemaining,
            status: restoredRemaining >= debt.totalAmount ? "OPEN" : "PARTIAL",
          });
        }
      }

      await database.transactions.delete(transactionId);
    }
  );
}

/**
 * Create a new savings pocket.
 */
export async function createPocket(
  input: { name: string; icon?: string; targetAmount?: number | null },
  database: ArthaLocalDB = db
): Promise<Pocket> {
  const trimmedName = input.name.trim();
  if (!trimmedName) {
    throw new Error("Nama kantong tidak boleh kosong.");
  }

  const count = await database.pockets.count();
  const pocket: Pocket = {
    id: crypto.randomUUID(),
    name: trimmedName,
    icon: input.icon ?? "wallet",
    balance: 0,
    targetAmount:
      input.targetAmount && input.targetAmount > 0 ? Math.trunc(input.targetAmount) : null,
    isDefault: false,
    sortOrder: count + 1,
    createdAt: new Date().toISOString(),
  };

  await database.pockets.add(pocket);
  return pocket;
}

/**
 * Aggregate monthly INCOME vs EXPENSE cards for a given year (sorted newest month first).
 */
export async function getMonthlySummaries(
  year: number,
  database: ArthaLocalDB = db,
  referenceNow: Date = new Date()
): Promise<MonthlySummary[]> {
  const prefix = `${year}-`;
  const txs = await database.transactions
    .where("yearMonth")
    .between(prefix, `${year}-\uffff`, true, true)
    .toArray();

  const buckets = new Map<string, { income: number; expense: number }>();

  for (const tx of txs) {
    if (tx.type !== "INCOME" && tx.type !== "EXPENSE") continue;
    const current = buckets.get(tx.yearMonth) ?? { income: 0, expense: 0 };
    if (tx.type === "INCOME") {
      current.income += tx.amount;
    } else {
      current.expense += tx.amount;
    }
    buckets.set(tx.yearMonth, current);
  }

  const activeYearMonth = toYearMonth(referenceNow);

  return Array.from(buckets.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([yearMonth, { income, expense }]) => {
      const remaining = income - expense;
      const ratio =
        income > 0 ? Math.max(0, Math.min(100, Math.round((remaining / income) * 100))) : 0;

      let badge: MonthlySummary["badge"] = "Hemat";
      if (yearMonth === activeYearMonth) {
        badge = remaining < 0 ? "Defisit" : "Aktif";
      } else if (remaining < 0) {
        badge = "Defisit";
      }

      return {
        yearMonth,
        totalIncome: income,
        totalExpense: expense,
        remaining,
        ratio,
        badge,
      };
    });
}
