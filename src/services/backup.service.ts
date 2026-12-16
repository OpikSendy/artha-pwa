import {
  db,
  type AppSetting,
  type ArthaLocalDB,
  type Budget,
  type Debt,
  type DigitalCard,
  type Pocket,
  type Transaction,
  type UserProfile,
} from "../db/dexie";

export interface ArthaBackupPayload {
  schemaVersion: 4;
  appName: "ARTHA";
  exportedAt: string;
  data: {
    pockets: Pocket[];
    transactions: Transaction[];
    debts: Debt[];
    budgets: Budget[];
    profiles: UserProfile[];
    settings: AppSetting[];
    cards: DigitalCard[];
  };
}

/**
 * Export all local tables into a portable JSON backup payload (schema v4).
 */
export async function exportBackupPayload(
  database: ArthaLocalDB = db
): Promise<ArthaBackupPayload> {
  const [pockets, transactions, debts, budgets, profiles, settings, cards] =
    await Promise.all([
      database.pockets.toArray(),
      database.transactions.toArray(),
      database.debts.toArray(),
      database.budgets.toArray(),
      database.profiles.toArray(),
      database.settings.toArray(),
      database.cards.toArray(),
    ]);

  const exportedAt = new Date().toISOString();
  await database.settings.put({ key: "lastBackupAt", value: exportedAt });

  return {
    schemaVersion: 4,
    appName: "ARTHA",
    exportedAt,
    data: {
      pockets,
      transactions,
      debts,
      budgets,
      profiles,
      settings,
      cards,
    },
  };
}

/**
 * Validate and atomically restore a v1, v2, v3, or v4 backup payload into IndexedDB.
 */
export async function restoreFromBackup(
  rawPayload: unknown,
  database: ArthaLocalDB = db
): Promise<{
  pockets: number;
  transactions: number;
  debts: number;
  budgets: number;
  profiles: number;
  cards: number;
}> {
  if (!rawPayload || typeof rawPayload !== "object") {
    throw new Error("Format file cadangan tidak valid.");
  }
  const payload = rawPayload as {
    schemaVersion?: number;
    appName?: string;
    data?: {
      pockets?: Array<Partial<Pocket>>;
      transactions?: Transaction[];
      debts?: Debt[];
      budgets?: Budget[];
      profiles?: UserProfile[];
      settings?: AppSetting[];
      cards?: DigitalCard[];
    };
  };

  if (
    (payload.schemaVersion !== 1 &&
      payload.schemaVersion !== 2 &&
      payload.schemaVersion !== 3 &&
      payload.schemaVersion !== 4) ||
    payload.appName !== "ARTHA" ||
    !payload.data
  ) {
    throw new Error("File cadangan bukan format ARTHA yang valid.");
  }

  const {
    pockets,
    transactions,
    debts,
    budgets = [],
    profiles = [],
    settings,
    cards = [],
  } = payload.data;
  if (
    !Array.isArray(pockets) ||
    !Array.isArray(transactions) ||
    !Array.isArray(debts) ||
    !Array.isArray(budgets) ||
    !Array.isArray(profiles) ||
    !Array.isArray(settings) ||
    !Array.isArray(cards)
  ) {
    throw new Error("Struktur data cadangan tidak lengkap.");
  }

  const normalizedPockets: Pocket[] = pockets.map((p, idx) => ({
    id: String(p.id ?? crypto.randomUUID()),
    name: String(p.name ?? "Kantong"),
    kind: p.kind ?? (p.isDefault ? "WALLET" : "SAVINGS"),
    icon: String(p.icon ?? "wallet"),
    balance: Number(p.balance ?? 0),
    targetAmount: p.targetAmount ?? null,
    isDefault: Boolean(p.isDefault),
    sortOrder: Number(p.sortOrder ?? idx + 1),
    createdAt: String(p.createdAt ?? new Date().toISOString()),
  }));

  await database.transaction(
    "rw",
    [
      database.pockets,
      database.transactions,
      database.debts,
      database.budgets,
      database.profiles,
      database.settings,
      database.cards,
    ],
    async () => {
      await Promise.all([
        database.pockets.clear(),
        database.transactions.clear(),
        database.debts.clear(),
        database.budgets.clear(),
        database.profiles.clear(),
        database.settings.clear(),
        database.cards.clear(),
      ]);
      if (normalizedPockets.length) await database.pockets.bulkAdd(normalizedPockets);
      if (transactions.length) await database.transactions.bulkAdd(transactions);
      if (debts.length) await database.debts.bulkAdd(debts);
      if (budgets.length) await database.budgets.bulkAdd(budgets);
      if (profiles.length) await database.profiles.bulkAdd(profiles);
      if (settings.length) await database.settings.bulkAdd(settings);
      if (cards.length) await database.cards.bulkAdd(cards);
      // Unlock active session upon intentional restore
      await database.settings.put({ key: "sessionUnlocked", value: "true" });
      await database.settings.put({ key: "onboardingSeen", value: "true" });
    }
  );

  return {
    pockets: normalizedPockets.length,
    transactions: transactions.length,
    debts: debts.length,
    budgets: budgets.length,
    profiles: profiles.length,
    cards: cards.length,
  };
}

/**
 * Export transactions into a clean CSV string compatible with Apple Numbers and Excel.
 */
export async function exportTransactionsCsv(
  database: ArthaLocalDB = db
): Promise<string> {
  const [txs, pockets] = await Promise.all([
    database.transactions.orderBy("occurredAt").reverse().toArray(),
    database.pockets.toArray(),
  ]);
  const pocketMap = new Map(pockets.map((p) => [p.id, p.name]));

  const escapeCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const header = ["Tanggal", "Tipe", "Kategori", "Nominal", "Kantong", "Kantong Tujuan", "Catatan"];
  const rows = txs.map((tx) => [
    escapeCell(tx.occurredAt),
    escapeCell(tx.type),
    escapeCell(tx.category),
    String(tx.amount),
    escapeCell(pocketMap.get(tx.pocketId) ?? tx.pocketId),
    escapeCell(tx.targetPocketId ? (pocketMap.get(tx.targetPocketId) ?? tx.targetPocketId) : ""),
    escapeCell(tx.note),
  ]);

  return [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
}
