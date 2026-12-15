import {
  db,
  type AppSetting,
  type ArthaLocalDB,
  type Budget,
  type Debt,
  type Pocket,
  type Transaction,
} from "../db/dexie";

export interface ArthaBackupPayload {
  schemaVersion: 2;
  appName: "ARTHA";
  exportedAt: string;
  data: {
    pockets: Pocket[];
    transactions: Transaction[];
    debts: Debt[];
    budgets: Budget[];
    settings: AppSetting[];
  };
}

/**
 * Export all local tables into a portable JSON backup payload (schema v2).
 */
export async function exportBackupPayload(
  database: ArthaLocalDB = db
): Promise<ArthaBackupPayload> {
  const [pockets, transactions, debts, budgets, settings] = await Promise.all([
    database.pockets.toArray(),
    database.transactions.toArray(),
    database.debts.toArray(),
    database.budgets.toArray(),
    database.settings.toArray(),
  ]);

  const exportedAt = new Date().toISOString();
  await database.settings.put({ key: "lastBackupAt", value: exportedAt });

  return {
    schemaVersion: 2,
    appName: "ARTHA",
    exportedAt,
    data: {
      pockets,
      transactions,
      debts,
      budgets,
      settings,
    },
  };
}

/**
 * Validate and atomically restore a v1 or v2 backup payload into IndexedDB.
 */
export async function restoreFromBackup(
  rawPayload: unknown,
  database: ArthaLocalDB = db
): Promise<{ pockets: number; transactions: number; debts: number; budgets: number }> {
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
      settings?: AppSetting[];
    };
  };

  if (
    (payload.schemaVersion !== 1 && payload.schemaVersion !== 2) ||
    payload.appName !== "ARTHA" ||
    !payload.data
  ) {
    throw new Error("File cadangan bukan format ARTHA yang valid.");
  }

  const { pockets, transactions, debts, budgets = [], settings } = payload.data;
  if (
    !Array.isArray(pockets) ||
    !Array.isArray(transactions) ||
    !Array.isArray(debts) ||
    !Array.isArray(budgets) ||
    !Array.isArray(settings)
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
      database.settings,
    ],
    async () => {
      await Promise.all([
        database.pockets.clear(),
        database.transactions.clear(),
        database.debts.clear(),
        database.budgets.clear(),
        database.settings.clear(),
      ]);
      if (normalizedPockets.length) await database.pockets.bulkAdd(normalizedPockets);
      if (transactions.length) await database.transactions.bulkAdd(transactions);
      if (debts.length) await database.debts.bulkAdd(debts);
      if (budgets.length) await database.budgets.bulkAdd(budgets);
      if (settings.length) await database.settings.bulkAdd(settings);
    }
  );

  return {
    pockets: normalizedPockets.length,
    transactions: transactions.length,
    debts: debts.length,
    budgets: budgets.length,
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
