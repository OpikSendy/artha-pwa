import {
  db,
  type ArthaLocalDB,
  type CardTier,
  type DigitalCard,
} from "../db/dexie";
import { formatRupiah } from "../utils/currency";
import { toYearMonth } from "../utils/date";

export interface CardTierMeta {
  tier: CardTier;
  badge: "CLASSIC" | "GOLD" | "PLATINUM" | "PRIORITY";
  displayName: string;
  woodName: string;
  materialLabel: string;
  defaultNetwork: "DEBIT" | "CREDIT";
  minAssets: number;
}

export const CARD_TIER_ORDER: CardTier[] = ["MAPLE", "TEAK", "WALNUT", "EBONY"];

export const CARD_TIER_META: Record<CardTier, CardTierMeta> = {
  MAPLE: {
    tier: "MAPLE",
    badge: "CLASSIC",
    displayName: "Classic (Maple)",
    woodName: "Maple",
    materialLabel: "Kayu Maple + Inti Perak",
    defaultNetwork: "DEBIT",
    minAssets: 0,
  },
  TEAK: {
    tier: "TEAK",
    badge: "GOLD",
    displayName: "Gold (Teak)",
    woodName: "Teak",
    materialLabel: "Kayu Jati + Inti Emas",
    defaultNetwork: "DEBIT",
    minAssets: 20_000_000,
  },
  WALNUT: {
    tier: "WALNUT",
    badge: "PLATINUM",
    displayName: "Platinum (Walnut)",
    woodName: "Walnut",
    materialLabel: "Kayu Walnut + Inti Logam",
    defaultNetwork: "CREDIT",
    minAssets: 100_000_000,
  },
  EBONY: {
    tier: "EBONY",
    badge: "PRIORITY",
    displayName: "Priority Black (Ebony)",
    woodName: "Ebony",
    materialLabel: "Kayu Ebony + Inti Emas Murni",
    defaultNetwork: "CREDIT",
    minAssets: 1_000_000_000,
  },
};

export interface TierProgressSummary {
  currentTier: CardTier;
  totalAssets: number;
  nextTier: CardTier | null;
  nextThreshold: number | null;
  progressPercent: number;
  unlockedTiers: CardTier[];
}

export interface CreateDigitalCardInput {
  name: string;
  tier: CardTier;
  pocketId: string;
  monthlyLimit?: number | null;
  networkLabel?: "DEBIT" | "CREDIT";
}

export interface DigitalCardWithSummary extends DigitalCard {
  pocketName: string;
  pocketBalance: number;
  spentThisMonth: number;
}

export function computeTierProgress(totalAssets: number): TierProgressSummary {
  const safeAssets = Math.max(0, Math.floor(totalAssets));
  const unlockedTiers = CARD_TIER_ORDER.filter(
    (tier) => safeAssets >= CARD_TIER_META[tier].minAssets
  );
  const currentTier = unlockedTiers[unlockedTiers.length - 1] ?? "MAPLE";
  const currentIdx = CARD_TIER_ORDER.indexOf(currentTier);
  const nextTier =
    currentIdx >= 0 && currentIdx < CARD_TIER_ORDER.length - 1
      ? (CARD_TIER_ORDER[currentIdx + 1] ?? null)
      : null;
  const nextThreshold = nextTier ? CARD_TIER_META[nextTier].minAssets : null;
  const progressPercent =
    nextThreshold === null
      ? 100
      : Math.min(100, Math.max(0, Math.round((safeAssets / nextThreshold) * 100)));

  return {
    currentTier,
    totalAssets: safeAssets,
    nextTier,
    nextThreshold,
    progressPercent,
    unlockedTiers,
  };
}

export async function getTierProgress(
  database: ArthaLocalDB = db
): Promise<TierProgressSummary> {
  const pockets = await database.pockets.toArray();
  const totalAssets = pockets.reduce((sum, p) => sum + p.balance, 0);
  return computeTierProgress(totalAssets);
}

function buildExpiryThru(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const year2 = String((now.getFullYear() + 5) % 100).padStart(2, "0");
  return `${month}/${year2}`;
}

function generateLast4(): string {
  const num = 1000 + Math.floor(Math.random() * 9000);
  return String(num);
}

/**
 * Idempotently seeds an initial "Kartu Harian" (Classic Maple) linked to the default wallet
 * when the user has pockets but zero cards yet.
 */
export async function ensureDefaultCard(
  database: ArthaLocalDB = db
): Promise<DigitalCard | null> {
  const existingCount = await database.cards.count();
  if (existingCount > 0) {
    const first = await database.cards.orderBy("sortOrder").first();
    return first ?? null;
  }

  const pockets = await database.pockets.orderBy("sortOrder").toArray();
  if (pockets.length === 0) return null;

  const defaultPocket =
    pockets.find((p) => p.isDefault) ??
    pockets.find((p) => p.kind === "WALLET") ??
    pockets[0]!;

  const now = new Date();
  const defaultCard: DigitalCard = {
    id: "card-default-harian",
    name: "Kartu Harian",
    tier: "MAPLE",
    networkLabel: "DEBIT",
    last4: "1024",
    expiryThru: buildExpiryThru(now),
    pocketId: defaultPocket.id,
    monthlyLimit: null,
    status: "ACTIVE",
    physicalSimulationStatus: "NONE",
    sortOrder: 1,
    createdAt: now.toISOString(),
  };

  await database.cards.put(defaultCard);
  return defaultCard;
}

export async function createDigitalCard(
  input: CreateDigitalCardInput,
  database: ArthaLocalDB = db
): Promise<DigitalCard> {
  const cleanName = input.name.trim();
  if (!cleanName) {
    throw new Error("Nama kartu tidak boleh kosong.");
  }

  const pocket = await database.pockets.get(input.pocketId);
  if (!pocket) {
    throw new Error("Sumber dana (dompet/kantong) tidak ditemukan.");
  }

  let normalizedLimit: number | null = null;
  if (input.monthlyLimit !== null && input.monthlyLimit !== undefined) {
    if (!Number.isInteger(input.monthlyLimit) || input.monthlyLimit <= 0) {
      throw new Error("Limit bulanan harus berupa bilangan bulat positif.");
    }
    normalizedLimit = input.monthlyLimit;
  }

  const tierProgress = await getTierProgress(database);
  if (!tierProgress.unlockedTiers.includes(input.tier)) {
    const meta = CARD_TIER_META[input.tier];
    throw new Error(
      `Tier ${meta.displayName} masih terkunci. Minimal total aset ${formatRupiah(meta.minAssets)}.`
    );
  }

  const count = await database.cards.count();
  const now = new Date();
  const meta = CARD_TIER_META[input.tier];

  const card: DigitalCard = {
    id: crypto.randomUUID(),
    name: cleanName,
    tier: input.tier,
    networkLabel: input.networkLabel ?? meta.defaultNetwork,
    last4: generateLast4(),
    expiryThru: buildExpiryThru(now),
    pocketId: pocket.id,
    monthlyLimit: normalizedLimit,
    status: "ACTIVE",
    physicalSimulationStatus: "NONE",
    sortOrder: count + 1,
    createdAt: now.toISOString(),
  };

  await database.cards.add(card);
  return card;
}

export async function toggleFreezeCard(
  cardId: string,
  database: ArthaLocalDB = db
): Promise<DigitalCard> {
  const card = await database.cards.get(cardId);
  if (!card) {
    throw new Error("Kartu digital tidak ditemukan.");
  }
  const updated: DigitalCard = {
    ...card,
    status: card.status === "FROZEN" ? "ACTIVE" : "FROZEN",
  };
  await database.cards.put(updated);
  return updated;
}

export async function updateCardMonthlyLimit(
  cardId: string,
  monthlyLimit: number | null,
  database: ArthaLocalDB = db
): Promise<DigitalCard> {
  if (
    monthlyLimit !== null &&
    (!Number.isInteger(monthlyLimit) || monthlyLimit <= 0)
  ) {
    throw new Error("Limit bulanan harus berupa bilangan bulat positif.");
  }
  const card = await database.cards.get(cardId);
  if (!card) {
    throw new Error("Kartu digital tidak ditemukan.");
  }
  const updated: DigitalCard = {
    ...card,
    monthlyLimit,
  };
  await database.cards.put(updated);
  return updated;
}

export async function requestPhysicalCardSimulation(
  cardId: string,
  database: ArthaLocalDB = db
): Promise<DigitalCard> {
  const card = await database.cards.get(cardId);
  if (!card) {
    throw new Error("Kartu digital tidak ditemukan.");
  }
  const updated: DigitalCard = {
    ...card,
    physicalSimulationStatus: "REQUESTED",
  };
  await database.cards.put(updated);
  return updated;
}

export async function getCardsWithSummary(
  database: ArthaLocalDB = db,
  referenceDate: Date = new Date()
): Promise<DigitalCardWithSummary[]> {
  await ensureDefaultCard(database);
  const [cards, pockets, profile] = await Promise.all([
    database.cards.orderBy("sortOrder").toArray(),
    database.pockets.toArray(),
    database.profiles.toCollection().first(),
  ]);

  const cycleStartDay = profile?.cycleStartDay ?? 1;
  const activeYm = toYearMonth(referenceDate, cycleStartDay);
  const monthTxs = await database.transactions
    .where("yearMonth")
    .equals(activeYm)
    .toArray();

  const pocketMap = new Map(pockets.map((p) => [p.id, p]));
  const spendByCard = new Map<string, number>();

  for (const tx of monthTxs) {
    if (tx.type === "EXPENSE" && tx.cardId) {
      spendByCard.set(tx.cardId, (spendByCard.get(tx.cardId) ?? 0) + tx.amount);
    }
  }

  return cards.map((card) => {
    const pocket = pocketMap.get(card.pocketId);
    return {
      ...card,
      pocketName: pocket?.name ?? "Dompet Utama",
      pocketBalance: pocket?.balance ?? 0,
      spentThisMonth: spendByCard.get(card.id) ?? 0,
    };
  });
}
