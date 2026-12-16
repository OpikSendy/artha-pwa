import Dexie, { type Table } from "dexie";

export type PocketKind = "WALLET" | "SAVINGS";
export type TransactionType =
  | "INCOME"
  | "EXPENSE"
  | "TRANSFER"
  | "DEBT_PAYMENT"
  | "DEBT_ORIGIN"
  | "OPENING_BALANCE";
export type DebtKind = "PAYABLE" | "RECEIVABLE";
export type DebtStatus = "OPEN" | "PARTIAL" | "PAID";
export type AuthProvider = "LOCAL" | "GOOGLE";
export type CardTier = "MAPLE" | "TEAK" | "WALNUT" | "EBONY";
export type CardStatus = "ACTIVE" | "FROZEN";
export type PhysicalSimulationStatus = "NONE" | "REQUESTED";

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  authProvider: AuthProvider;
  passwordHash: string | null;
  pinHash: string | null;
  recoveryCode: string;
  cycleStartDay: 1 | 25 | 28;
  monthlyTargetRemaining: number | null;
  createdAt: string;
}

export interface Pocket {
  id: string;
  name: string;
  kind: PocketKind;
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
  cardId?: string | null;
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

export interface Budget {
  id: string;
  category: string;
  yearMonth: string;
  limitAmount: number;
  createdAt: string;
}

export interface AppSetting {
  key: string;
  value: string;
}

export interface DigitalCard {
  id: string;
  name: string;
  tier: CardTier;
  networkLabel: "DEBIT" | "CREDIT";
  last4: string;
  expiryThru: string;
  pocketId: string;
  monthlyLimit: number | null;
  status: CardStatus;
  physicalSimulationStatus: PhysicalSimulationStatus;
  sortOrder: number;
  createdAt: string;
}

export class ArthaLocalDB extends Dexie {
  pockets!: Table<Pocket, string>;
  transactions!: Table<Transaction, string>;
  debts!: Table<Debt, string>;
  budgets!: Table<Budget, string>;
  profiles!: Table<UserProfile, string>;
  settings!: Table<AppSetting, string>;
  cards!: Table<DigitalCard, string>;

  constructor(name = "artha_local_db") {
    super(name);
    this.version(1).stores({
      pockets: "id, sortOrder, isDefault",
      transactions: "id, type, pocketId, targetPocketId, debtId, yearMonth, occurredAt",
      debts: "id, kind, status, dueDate",
      settings: "key",
    });

    this.version(2)
      .stores({
        pockets: "id, kind, sortOrder, isDefault",
        transactions: "id, type, pocketId, targetPocketId, debtId, yearMonth, occurredAt",
        debts: "id, kind, status, dueDate",
        budgets: "id, category, yearMonth, [category+yearMonth]",
        settings: "key",
      })
      .upgrade(async (tx) => {
        await tx
          .table("pockets")
          .toCollection()
          .modify((pocket: Partial<Pocket>) => {
            if (!pocket.kind) {
              pocket.kind = pocket.isDefault ? "WALLET" : "SAVINGS";
            }
          });
      });

    this.version(3).stores({
      pockets: "id, kind, sortOrder, isDefault",
      transactions: "id, type, pocketId, targetPocketId, debtId, yearMonth, occurredAt",
      debts: "id, kind, status, dueDate",
      budgets: "id, category, yearMonth, [category+yearMonth]",
      profiles: "id, email",
      settings: "key",
    });

    this.version(4).stores({
      pockets: "id, kind, sortOrder, isDefault",
      transactions:
        "id, type, pocketId, targetPocketId, debtId, cardId, yearMonth, occurredAt",
      debts: "id, kind, status, dueDate",
      budgets: "id, category, yearMonth, [category+yearMonth]",
      profiles: "id, email",
      settings: "key",
      cards: "id, pocketId, tier, status, sortOrder",
    });
  }
}

export const db = new ArthaLocalDB();
