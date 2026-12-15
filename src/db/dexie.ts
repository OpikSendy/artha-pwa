import Dexie, { type Table } from "dexie";

export type TransactionType = "INCOME" | "EXPENSE" | "TRANSFER" | "DEBT_PAYMENT";
export type DebtKind = "PAYABLE" | "RECEIVABLE";
export type DebtStatus = "OPEN" | "PARTIAL" | "PAID";

export interface Pocket {
  id: string;
  name: string;
  icon: string;
  balance: number;
  targetAmount: number | null;
  isDefault: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  note: string;
  pocketId: string;
  targetPocketId: string | null;
  debtId: string | null;
  occurredAt: string;
  yearMonth: string;
  createdAt: string;
}

export interface Debt {
  id: string;
  kind: DebtKind;
  personName: string;
  totalAmount: number;
  remainingAmount: number;
  dueDate: string | null;
  status: DebtStatus;
  note: string;
  createdAt: string;
}

export interface AppSetting {
  key: string;
  value: string;
}

export class ArthaLocalDB extends Dexie {
  pockets!: Table<Pocket, string>;
  transactions!: Table<Transaction, string>;
  debts!: Table<Debt, string>;
  settings!: Table<AppSetting, string>;

  constructor(name = "artha_local_db") {
    super(name);
    this.version(1).stores({
      pockets: "id, sortOrder, isDefault",
      transactions: "id, type, pocketId, targetPocketId, debtId, yearMonth, occurredAt",
      debts: "id, kind, status, dueDate",
      settings: "key",
    });
  }
}

export const db = new ArthaLocalDB();
