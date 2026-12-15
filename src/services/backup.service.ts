import {
  db,
  type AppSetting,
  type ArthaLocalDB,
  type Debt,
  type Pocket,
  type Transaction,
} from "../db/dexie";

export interface ArthaBackupPayload {
  schemaVersion: 1;
  appName: "ARTHA";
  exportedAt: string;
  data: {
    pockets: Pocket[];
    transactions: Transaction[];
    debts: Debt[];
    settings: AppSetting[];
  };
}

/**
 * Export all local tables into a portable JSON backup payload.
 */
export async function exportBackupPayload(
  database: ArthaLocalDB = db
): Promise<ArthaBackupPayload> {
  const [pockets, transactions, debts, settings] = await Promise.all([
    database.pockets.toArray(),
    database.transactions.toArray(),
    database.debts.toArray(),
    database.settings.toArray(),
  ]);

  const exportedAt = new Date().toISOString();
  await database.settings.put({ key: "lastBackupAt", value: exportedAt });

  return {
    schemaVersion: 1,
    appName: "ARTHA",
    exportedAt,
    data: {
      pockets,
      transactions,
      debts,
      settings,
    },
  };
}

/**
 * Validate and atomically restore a backup payload into IndexedDB.
 */
export async function restoreFromBackup(
  rawPayload: unknown,
  database: ArthaLocalDB = db
): Promise<{ pockets: number; transactions: number; debts: number }> {
  if (!rawPayload || typeof rawPayload !== "object") {
    throw new Error("Format file cadangan tidak valid.");
  }
  const payload = rawPayload as Partial<ArthaBackupPayload>;
  if (payload.schemaVersion !== 1 || payload.appName !== "ARTHA" || !payload.data) {
    throw new Error("File cadangan bukan format ARTHA v1 yang valid.");
  }

  const { pockets, transactions, debts, settings } = payload.data;
  if (
    !Array.isArray(pockets) ||
    !Array.isArray(transactions) ||
    !Array.isArray(debts) ||
    !Array.isArray(settings)
  ) {
    throw new Error("Struktur data cadangan tidak lengkap.");
  }

  await database.transaction(
    "rw",
    [database.pockets, database.transactions, database.debts, database.settings],
    async () => {
      await Promise.all([
        database.pockets.clear(),
        database.transactions.clear(),
        database.debts.clear(),
        database.settings.clear(),
      ]);
      if (pockets.length) await database.pockets.bulkAdd(pockets);
      if (transactions.length) await database.transactions.bulkAdd(transactions);
      if (debts.length) await database.debts.bulkAdd(debts);
      if (settings.length) await database.settings.bulkAdd(settings);
    }
  );

  return {
    pockets: pockets.length,
    transactions: transactions.length,
    debts: debts.length,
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
