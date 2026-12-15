import { db, type ArthaLocalDB, type Debt, type DebtKind, type Transaction } from "../db/dexie";
import { toYearMonth } from "../utils/date";
import { applyPocketDelta } from "./finance.service";

export interface CreateDebtInput {
  kind: DebtKind;
  personName: string;
  totalAmount: number;
  pocketId?: string | null;
  isCashLoan?: boolean;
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
 * Create a new payable (utang) or receivable (piutang) record,
 * syncing wallet balance atomically for receivables and cash loans.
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

  const needsWalletMove =
    input.kind === "RECEIVABLE" || (input.kind === "PAYABLE" && input.isCashLoan === true);

  if (needsWalletMove && !input.pocketId) {
    throw new Error("Pilih dompet/kantong terkait untuk mutasi dana.");
  }

  const profile = await database.profiles.toCollection().first();
  const cycleStartDay = profile?.cycleStartDay ?? 1;
  const now = new Date().toISOString();

  const debt: Debt = {
    id: crypto.randomUUID(),
    kind: input.kind,
    personName,
    totalAmount: input.totalAmount,
    remainingAmount: input.totalAmount,
    dueDate: input.dueDate ?? null,
    status: "OPEN",
    note: (input.note ?? "").trim(),
    createdAt: now,
  };

  await database.transaction(
    "rw",
    [database.debts, database.pockets, database.transactions],
    async () => {
      if (needsWalletMove && input.pocketId) {
        const delta = input.kind === "RECEIVABLE" ? -input.totalAmount : input.totalAmount;
        await applyPocketDelta(database, input.pocketId, delta);

        const originTx: Transaction = {
          id: crypto.randomUUID(),
          type: "DEBT_ORIGIN",
          amount: input.totalAmount,
          category:
            input.kind === "RECEIVABLE" ? "Piutang Diberikan" : "Pinjaman Diterima",
          note: `${personName}${debt.note ? ` - ${debt.note}` : ""}`,
          pocketId: input.pocketId,
          targetPocketId: null,
          debtId: debt.id,
          occurredAt: now,
          yearMonth: toYearMonth(now, cycleStartDay),
          createdAt: now,
        };
        await database.transactions.add(originTx);
      }

      await database.debts.add(debt);
    }
  );

  return debt;
}

/**
 * Record a partial or full debt settlement atomically, enforcing zero-negative balance
 * when paying off a payable.
 */
export async function settleDebt(
  input: SettleDebtInput,
  database: ArthaLocalDB = db
): Promise<{ debt: Debt; transaction: Transaction }> {
  if (!Number.isInteger(input.amount) || input.amount <= 0) {
    throw new Error("Nominal pembayaran harus bilangan bulat positif.");
  }

  const profile = await database.profiles.toCollection().first();
  const cycleStartDay = profile?.cycleStartDay ?? 1;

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

      const delta = debt.kind === "PAYABLE" ? -input.amount : input.amount;
      await applyPocketDelta(database, input.pocketId, delta);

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
        yearMonth: toYearMonth(input.occurredAt, cycleStartDay),
        createdAt: new Date().toISOString(),
      };
      await database.transactions.add(txRecord);
    }
  );

  return { debt: updatedDebt, transaction: txRecord };
}
