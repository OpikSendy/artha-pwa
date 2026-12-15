import { db, type ArthaLocalDB, type Debt, type DebtKind, type Transaction } from "../db/dexie";
import { toYearMonth } from "../utils/date";

export interface CreateDebtInput {
  kind: DebtKind;
  personName: string;
  totalAmount: number;
  dueDate?: string | null;
  note?: string;
}

export interface SettleDebtInput {
  debtId: string;
  amount: number;
  pocketId: string;
  occurredAt: string;
}

/**
 * Create a new payable (utang) or receivable (piutang) record.
 */
export async function createDebt(
  input: CreateDebtInput,
  database: ArthaLocalDB = db
): Promise<Debt> {
  const personName = input.personName.trim();
  if (!personName) {
    throw new Error("Nama pihak wajib diisi.");
  }
  if (!Number.isInteger(input.totalAmount) || input.totalAmount <= 0) {
    throw new Error("Nominal utang/piutang harus bilangan bulat positif.");
  }

  const debt: Debt = {
    id: crypto.randomUUID(),
    kind: input.kind,
    personName,
    totalAmount: input.totalAmount,
    remainingAmount: input.totalAmount,
    dueDate: input.dueDate ?? null,
    status: "OPEN",
    note: (input.note ?? "").trim(),
    createdAt: new Date().toISOString(),
  };

  await database.debts.add(debt);
  return debt;
}

/**
 * Record a partial or full debt settlement atomically, updating debt status,
 * pocket balance, and inserting a DEBT_PAYMENT transaction log.
 */
export async function settleDebt(
  input: SettleDebtInput,
  database: ArthaLocalDB = db
): Promise<{ debt: Debt; transaction: Transaction }> {
  if (!Number.isInteger(input.amount) || input.amount <= 0) {
    throw new Error("Nominal pembayaran harus bilangan bulat positif.");
  }

  let updatedDebt!: Debt;
  let txRecord!: Transaction;

  await database.transaction(
    "rw",
    [database.debts, database.pockets, database.transactions],
    async () => {
      const debt = await database.debts.get(input.debtId);
      if (!debt) {
        throw new Error("Catatan utang/piutang tidak ditemukan.");
      }
      if (debt.status === "PAID" || debt.remainingAmount <= 0) {
        throw new Error("Utang/piutang ini sudah lunas.");
      }
      if (input.amount > debt.remainingAmount) {
        throw new Error("Nominal melebihi sisa tagihan.");
      }

      const pocket = await database.pockets.get(input.pocketId);
      if (!pocket) {
        throw new Error("Kantong tidak ditemukan.");
      }

      const delta = debt.kind === "PAYABLE" ? -input.amount : input.amount;
      await database.pockets.put({
        ...pocket,
        balance: pocket.balance + delta,
      });

      const nextRemaining = debt.remainingAmount - input.amount;
      updatedDebt = {
        ...debt,
        remainingAmount: nextRemaining,
        status: nextRemaining === 0 ? "PAID" : "PARTIAL",
      };
      await database.debts.put(updatedDebt);

      txRecord = {
        id: crypto.randomUUID(),
        type: "DEBT_PAYMENT",
        amount: input.amount,
        category: debt.kind === "PAYABLE" ? "Bayar Utang" : "Terima Piutang",
        note: `${debt.personName}${debt.note ? ` - ${debt.note}` : ""}`,
        pocketId: input.pocketId,
        targetPocketId: null,
        debtId: debt.id,
        occurredAt: input.occurredAt,
        yearMonth: toYearMonth(input.occurredAt),
        createdAt: new Date().toISOString(),
      };
      await database.transactions.add(txRecord);
    }
  );

  return { debt: updatedDebt, transaction: txRecord };
}
