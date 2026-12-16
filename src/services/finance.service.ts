import {
  db,
  type ArthaLocalDB,
  type Pocket,
  type PocketKind,
  type Transaction,
  type TransactionType,
} from "../db/dexie";
import { formatRupiah } from "../utils/currency";
import { toDateKey, toYearMonth } from "../utils/date";

export interface RecordTransactionInput {
  type: "INCOME" | "EXPENSE" | "TRANSFER" | "OPENING_BALANCE";
  amount: number;
  category: string;
  note?: string;
  pocketId: string;
  targetPocketId?: string | null;
  cardId?: string | null;
  occurredAt: string;
}

export interface MonthlySummary {
  yearMonth: string;
  openingBalance: number;
  totalIncome: number;
  totalExpense: number;
  availableFunds: number;
  remaining: number;
  ratio: number; // 0 - 100
  badge: "Aktif" | "Hemat" | "Defisit";
}

export interface AllocationItem {
  id: string;
  name: string;
  kind: PocketKind;
  icon: string;
  balance: number;
  targetAmount: number | null;
  sharePercent: number;
}

export interface AllocationBreakdown {
  totalBalance: number;
  walletBalance: number;
  savingsBalance: number;
  items: AllocationItem[];
}

function assertPositiveInteger(amount: number, field = "amount"): number {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error(`${field} harus berupa bilangan bulat positif.`);
  }
  return amount;
}

export function assertNotFutureDate(
  occurredAt: string,
  now: Date = new Date()
): void {
  const txDay = toDateKey(occurredAt);
  const today = toDateKey(now);
  if (txDay > today) {
    throw new Error("Tanggal transaksi tidak boleh melebihi hari ini.");
  }
}

async function assertCardCanTransact(
  database: ArthaLocalDB,
  cardId: string | null | undefined,
  type: TransactionType,
  amount: number,
  yearMonth: string,
  excludeTxId?: string
): Promise<void> {
  if (!cardId) return;
  const card = await database.cards.get(cardId);
  if (!card) {
    throw new Error("Kartu digital tidak ditemukan.");
  }
  if (card.status === "FROZEN") {
    throw new Error(
      `Kartu ${card.name} sedang dibekukan. Buka bekukan terlebih dahulu.`
    );
  }
  if (type === "EXPENSE" && card.monthlyLimit !== null && card.monthlyLimit > 0) {
    const cardTxs = await database.transactions.where("cardId").equals(cardId).toArray();
    const spentThisMonth = cardTxs.reduce((sum, tx) => {
      if (tx.id === excludeTxId) return sum;
      if (tx.type === "EXPENSE" && tx.yearMonth === yearMonth) {
        return sum + tx.amount;
      }
      return sum;
    }, 0);
    if (spentThisMonth + amount > card.monthlyLimit) {
      throw new Error(
        `Transaksi melebihi limit bulanan kartu ${card.name} (${formatRupiah(card.monthlyLimit)}).`
      );
    }
  }
}

export async function applyPocketDelta(
  database: ArthaLocalDB,
  pocketId: string,
  delta: number
): Promise<Pocket> {
  const pocket = await database.pockets.get(pocketId);
  if (!pocket) {
    throw new Error(`Kantong tidak ditemukan: ${pocketId}`);
  }
  const nextBalance = pocket.balance + delta;
  if (nextBalance < 0) {
    throw new Error(
      `Saldo ${pocket.name} (${formatRupiah(pocket.balance)}) tidak cukup.`
    );
  }
  const updated: Pocket = {
    ...pocket,
    balance: nextBalance,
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
  if (tx.type === "INCOME" || tx.type === "OPENING_BALANCE") {
    updatedPockets.push(
      await applyPocketDelta(database, tx.pocketId, tx.amount * direction)
    );
  } else if (tx.type === "EXPENSE") {
    updatedPockets.push(
      await applyPocketDelta(database, tx.pocketId, -tx.amount * direction)
    );
  } else if (tx.type === "TRANSFER" && tx.targetPocketId) {
    if (direction === 1) {
      updatedPockets.push(await applyPocketDelta(database, tx.pocketId, -tx.amount));
      updatedPockets.push(
        await applyPocketDelta(database, tx.targetPocketId, tx.amount)
      );
    } else {
      // Reverse transfer: deduct from target first, then return to source
      updatedPockets.push(
        await applyPocketDelta(database, tx.targetPocketId, -tx.amount)
      );
      updatedPockets.push(await applyPocketDelta(database, tx.pocketId, tx.amount));
    }
  }
  return updatedPockets;
}

/**
 * Record INCOME, EXPENSE, OPENING_BALANCE, or internal TRANSFER atomically.
 * Enforces zero-negative balance on all outflows.
 */
export async function recordTransaction(
  input: RecordTransactionInput,
  database: ArthaLocalDB = db
): Promise<{ transaction: Transaction; updatedPockets: Pocket[] }> {
  const amount = assertPositiveInteger(input.amount, "Nominal");

  if (
    input.type === "INCOME" ||
    input.type === "EXPENSE" ||
    input.type === "TRANSFER"
  ) {
    assertNotFutureDate(input.occurredAt);
  }

  if (input.type === "TRANSFER") {
    if (!input.targetPocketId) {
      throw new Error("Kantong tujuan wajib dipilih untuk pindah kantong.");
    }
    if (input.targetPocketId === input.pocketId) {
      throw new Error("Kantong asal dan tujuan tidak boleh sama.");
    }
  }

  const profile = await database.profiles.toCollection().first();
  const cycleStartDay = profile?.cycleStartDay ?? 1;

  const now = new Date().toISOString();
  const txRecord: Transaction = {
    id: crypto.randomUUID(),
    type: input.type,
    amount,
    category:
      input.category.trim() ||
      (input.type === "TRANSFER"
        ? "Pindah Kantong"
        : input.type === "OPENING_BALANCE"
          ? "Saldo Awal"
          : "Umum"),
    note: (input.note ?? "").trim(),
    pocketId: input.pocketId,
    targetPocketId: input.type === "TRANSFER" ? (input.targetPocketId ?? null) : null,
    debtId: null,
    cardId: input.cardId ?? null,
    occurredAt: input.occurredAt,
    yearMonth: toYearMonth(input.occurredAt, cycleStartDay),
    createdAt: now,
  };

  let updatedPockets: Pocket[] = [];

  await database.transaction(
    "rw",
    [database.pockets, database.transactions, database.cards],
    async () => {
      await assertCardCanTransact(
        database,
        txRecord.cardId,
        txRecord.type,
        txRecord.amount,
        txRecord.yearMonth
      );
      updatedPockets = await applyTransactionEffect(database, txRecord, 1);
      await database.transactions.add(txRecord);
    }
  );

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

  if (
    input.type === "INCOME" ||
    input.type === "EXPENSE" ||
    input.type === "TRANSFER"
  ) {
    assertNotFutureDate(input.occurredAt);
  }

  if (input.type === "TRANSFER") {
    if (!input.targetPocketId) {
      throw new Error("Kantong tujuan wajib dipilih untuk pindah kantong.");
    }
    if (input.targetPocketId === input.pocketId) {
      throw new Error("Kantong asal dan tujuan tidak boleh sama.");
    }
  }

  const profile = await database.profiles.toCollection().first();
  const cycleStartDay = profile?.cycleStartDay ?? 1;

  let updatedTx!: Transaction;
  let updatedPockets: Pocket[] = [];

  await database.transaction(
    "rw",
    [database.pockets, database.transactions, database.cards],
    async () => {
      const existing = await database.transactions.get(transactionId);
      if (!existing) {
        throw new Error("Transaksi tidak ditemukan.");
      }
      if (existing.type === "DEBT_PAYMENT" || existing.type === "DEBT_ORIGIN") {
        throw new Error("Transaksi utang/piutang tidak dapat diubah langsung.");
      }

      const resolvedCardId =
        input.cardId !== undefined ? input.cardId : (existing.cardId ?? null);
      const nextYearMonth = toYearMonth(input.occurredAt, cycleStartDay);

      await assertCardCanTransact(
        database,
        resolvedCardId,
        input.type,
        amount,
        nextYearMonth,
        existing.id
      );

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
        cardId: resolvedCardId,
        occurredAt: input.occurredAt,
        yearMonth: nextYearMonth,
      };

      updatedPockets = await applyTransactionEffect(database, updatedTx, 1);
      await database.transactions.put(updatedTx);
    }
  );

  return { transaction: updatedTx, updatedPockets };
}

/**
 * Delete a transaction and reverse its pocket balance effect atomically.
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
      } else if (existing.type === "DEBT_ORIGIN" && existing.debtId) {
        const debt = await database.debts.get(existing.debtId);
        if (debt) {
          const pocketDelta = debt.kind === "RECEIVABLE" ? existing.amount : -existing.amount;
          await applyPocketDelta(database, existing.pocketId, pocketDelta);
          await database.debts.delete(debt.id);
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
 * Aggregate monthly cashflow & available funds cards for a given year (respecting cycleStartDay).
 * Tracks OPENING_BALANCE separately from pure INCOME so starting balances populate the active
 * month card without inflating salary/income metrics.
 */
export async function getMonthlySummaries(
  year: number,
  database: ArthaLocalDB = db,
  referenceNow: Date = new Date()
): Promise<MonthlySummary[]> {
  const profile = await database.profiles.toCollection().first();
  const cycleStartDay = profile?.cycleStartDay ?? 1;

  // Query wide enough range when cycleStartDay > 1 (Dec prev year to Dec target year)
  const startBound = cycleStartDay > 1 ? `${year - 1}-11` : `${year}-01`;
  const endBound = `${year}-12\uffff`;

  const txs = await database.transactions
    .where("yearMonth")
    .between(startBound, endBound, true, true)
    .toArray();

  const buckets = new Map<
    string,
    { openingBalance: number; income: number; expense: number }
  >();

  for (const tx of txs) {
    if (
      tx.type !== "OPENING_BALANCE" &&
      tx.type !== "INCOME" &&
      tx.type !== "EXPENSE"
    ) {
      continue;
    }
    const billingYm = toYearMonth(tx.occurredAt, cycleStartDay);
    if (!billingYm.startsWith(`${year}-`)) continue;

    const current = buckets.get(billingYm) ?? {
      openingBalance: 0,
      income: 0,
      expense: 0,
    };
    if (tx.type === "OPENING_BALANCE") {
      current.openingBalance += tx.amount;
    } else if (tx.type === "INCOME") {
      current.income += tx.amount;
    } else {
      current.expense += tx.amount;
    }
    buckets.set(billingYm, current);
  }

  const activeYearMonth = toYearMonth(referenceNow, cycleStartDay);

  return Array.from(buckets.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([yearMonth, { openingBalance, income, expense }]) => {
      const availableFunds = openingBalance + income;
      const remaining = availableFunds - expense;
      const ratio =
        availableFunds > 0
          ? Math.max(0, Math.min(100, Math.round((remaining / availableFunds) * 100)))
          : 0;

      let badge: MonthlySummary["badge"] = "Hemat";
      if (yearMonth === activeYearMonth) {
        badge = remaining < 0 ? "Defisit" : "Aktif";
      } else if (remaining < 0) {
        badge = "Defisit";
      }

      return {
        yearMonth,
        openingBalance,
        totalIncome: income,
        totalExpense: expense,
        availableFunds,
        remaining,
        ratio,
        badge,
      };
    });
}

/**
 * Return reconciled balance allocation across all Wallets and Savings pockets.
 */
export async function getAllocationBreakdown(
  database: ArthaLocalDB = db
): Promise<AllocationBreakdown> {
  const pockets = await database.pockets.orderBy("sortOrder").toArray();
  let walletBalance = 0;
  let savingsBalance = 0;

  for (const p of pockets) {
    if (p.kind === "WALLET") {
      walletBalance += p.balance;
    } else {
      savingsBalance += p.balance;
    }
  }

  const totalBalance = walletBalance + savingsBalance;
  const items: AllocationItem[] = pockets
    .slice()
    .sort((a, b) => b.balance - a.balance || a.sortOrder - b.sortOrder)
    .map((p) => ({
      id: p.id,
      name: p.name,
      kind: p.kind,
      icon: p.icon,
      balance: p.balance,
      targetAmount: p.targetAmount,
      sharePercent:
        totalBalance > 0 ? Math.round((p.balance / totalBalance) * 100) : 0,
    }));

  return {
    totalBalance,
    walletBalance,
    savingsBalance,
    items,
  };
}
