import { db, type ArthaLocalDB, type Pocket } from "./dexie";

/**
 * Seed default wallets and savings pockets on first launch if the local database is empty.
 */
export async function ensureInitialSeed(database: ArthaLocalDB = db): Promise<void> {
  const existingCount = await database.pockets.count();
  if (existingCount > 0) return;

  const now = new Date().toISOString();
  const initialPockets: Pocket[] = [
    {
      id: "pocket-operasional",
      name: "Rekening Utama",
      kind: "WALLET",
      icon: "wallet",
      balance: 0,
      targetAmount: null,
      isDefault: true,
      sortOrder: 1,
      createdAt: now,
    },
    {
      id: "pocket-tunai",
      name: "Dompet Tunai",
      kind: "WALLET",
      icon: "banknote",
      balance: 0,
      targetAmount: null,
      isDefault: false,
      sortOrder: 2,
      createdAt: now,
    },
    {
      id: "pocket-dana-darurat",
      name: "Dana Darurat",
      kind: "SAVINGS",
      icon: "shield",
      balance: 0,
      targetAmount: 10_000_000,
      isDefault: false,
      sortOrder: 3,
      createdAt: now,
    },
  ];

  await database.transaction("rw", database.pockets, async () => {
    const countInsideTx = await database.pockets.count();
    if (countInsideTx === 0) {
      await database.pockets.bulkAdd(initialPockets);
    }
  });
}
