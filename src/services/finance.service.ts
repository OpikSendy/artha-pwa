import {
  db,
  type ArthaLocalDB,
  type Pocket,
  type PocketKind,
  type Transaction,
} from "../db/dexie";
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

async function applyTransactionEffect(
  database: ArthaLocalDB,
  tx: Pick<Transaction, "type" | "amount" | "pocketId" | "targetPocketId">,
  direction: 1 | -1
): Promise<Pocket[]> {
  const updatedPockets: Pocket[] = [];
  if (tx.type === "INCOME") {
    updatedPockets.push(
      await applyPocketDelta(database, tx.pocketId, tx.amount * direction)
    );
  } else if (tx.type === "EXPENSE") {
    updatedPockets.push(
      await applyPocketDelta(database, tx.pocketId, -tx.amount * direction)
    );
  } else if (tx.type === "TRANSFER" && tx.targetPocketId) {
    updatedPockets.push(
      await applyPocketDelta(database, tx.pocketId, -tx.amount * direction)
    );
    updatedPockets.push(
      await applyPocketDelta(database, tx.targetPocketId, tx.amount * direction)
    );
  }
  return updatedPockets;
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
    category:
      input.category.trim() ||
      (input.type === "TRANSFER" ? "Pindah Kantong" : "Umum"),
    note: (input.note ?? "").trim(),
    pocketId: input.pocketId,
    targetPocketId: input.type === "TRANSFER" ? (input.targetPocketId ?? null) : null,
    debtId: null,
    occurredAt: input.occurredAt,
    yearMonth: toYearMonth(input.occurredAt),
    createdAt: now,
  };

  let updatedPockets: Pocket[] = [];

  await database.transaction("rw", [database.pockets, database.transactions], async () => {
    updatedPockets = await applyTransactionEffect(database, txRecord, 1);
    await database.transactions.add(txRecord);
  });

  return { transaction: txRecord, updatedPockets };
}

/**
 * Atomically update an existing INCOME, EXPENSE, or TRANSFER transaction,
 * reversing its previous balance effect before applying the new one.
 */
export async function updateTransaction(
  transactionId: string,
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

  let updatedTx!: Transaction;
  let updatedPockets: Pocket[] = [];

  await database.transaction("rw", [database.pockets, database.transactions], async () => {
    const existing = await database.transactions.get(transactionId);
    if (!existing) {
      throw new Error("Transaksi tidak ditemukan.");
    }
    if (existing.type === "DEBT_PAYMENT") {
      throw new Error("Transaksi pelunasan utang tidak dapat diubah langsung.");
    }

    // Reverse old effect, then apply new effect
    await applyTransactionEffect(database, existing, -1);

    updatedTx = {
      ...existing,
      type: input.type,
      amount,
      category:
        input.category.trim() ||
        (input.type === "TRANSFER" ? "Pindah Kantong" : "Umum"),
      note: (input.note ?? "").trim(),
      pocketId: input.pocketId,
      targetPocketId: input.type === "TRANSFER" ? (input.targetPocketId ?? null) : null,
      occurredAt: input.occurredAt,
      yearMonth: toYearMonth(input.occurredAt),
    };

    updatedPockets = await applyTransactionEffect(database, updatedTx, 1);
    await database.transactions.put(updatedTx);
  });

  return { transaction: updatedTx, updatedPockets };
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

      if (existing.type === "DEBT_PAYMENT" && existing.debtId) {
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
      } else {
        await applyTransactionEffect(database, existing, -1);
      }

      await database.transactions.delete(transactionId);
    }
  );
}

/**
 * Create a new wallet or savings pocket.
 */
export async function createPocket(
  input: {
    name: string;
    kind?: PocketKind;
    icon?: string;
    targetAmount?: number | null;
  },
  database: ArthaLocalDB = db
): Promise<Pocket> {
  const trimmedName = input.name.trim();
  if (!trimmedName) {
    throw new Error("Nama kantong tidak boleh kosong.");
  }

  const kind: PocketKind = input.kind ?? "SAVINGS";
  const count = await database.pockets.count();
  const pocket: Pocket = {
    id: crypto.randomUUID(),
    name: trimmedName,
    kind,
    icon: input.icon ?? "wallet",
    balance: 0,
    targetAmount:
      kind === "SAVINGS" && input.targetAmount && input.targetAmount > 0
        ? Math.trunc(input.targetAmount)
        : null,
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
