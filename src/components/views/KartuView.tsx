"use client";

import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Check,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  Lock,
  Plus,
  SlidersHorizontal,
  Trophy,
  Unlock,
} from "lucide-react";
import { db, type CardTier } from "@/db/dexie";
import { arthaKeys, invalidateArthaQueries } from "@/lib/query";
import {
  CARD_TIER_META,
  CARD_TIER_ORDER,
  createDigitalCard,
  getCardsWithSummary,
  getTierProgress,
  requestPhysicalCardSimulation,
  toggleFreezeCard,
  updateCardMonthlyLimit,
  type DigitalCardWithSummary,
} from "@/services/card.service";
import { formatRupiah, parseRupiahInput } from "@/utils/currency";
import { TabunganSubNav } from "@/components/navigation/TabunganSubNav";
import { ArthaCardVisual } from "@/components/cards/ArthaCardVisual";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { ArthaSelect } from "@/components/ui/ArthaSelect";

const SWATCH_BG: Record<CardTier, string> = {
  MAPLE: "linear-gradient(135deg, #E8D6BC 0%, #C9AA82 100%)",
  TEAK: "linear-gradient(135deg, #B9844A 0%, #7A4B20 100%)",
  WALNUT: "linear-gradient(135deg, #4E3220 0%, #24150C 100%)",
  EBONY: "linear-gradient(135deg, #23201E 0%, #0B0A0A 100%)",
};

function exportCardPng(card: DigitalCardWithSummary, holderName: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 952;
  canvas.height = 600;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const palettes: Record<CardTier, { bg1: string; bg2: string; text: string; gold: string }> = {
    MAPLE: { bg1: "#E8D6BC", bg2: "#C9AA82", text: "#3B2618", gold: "#7A5222" },
    TEAK: { bg1: "#B9844A", bg2: "#7A4B20", text: "#FFF7E6", gold: "#F5DC9F" },
    WALNUT: { bg1: "#4E3220", bg2: "#24150C", text: "#F5E2B8", gold: "#E7C37A" },
    EBONY: { bg1: "#23201E", bg2: "#0B0A0A", text: "#F3DFA8", gold: "#E7C37A" },
  };
  const p = palettes[card.tier];
  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  grad.addColorStop(0, p.bg1);
  grad.addColorStop(1, p.bg2);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(12, 12, canvas.width - 24, canvas.height - 24, 36);
  ctx.fill();

  ctx.strokeStyle = p.gold;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = p.gold;
  ctx.font = "bold 40px Georgia, serif";
  ctx.fillText("ARTHA", 64, 96);

  ctx.fillStyle = p.text;
  ctx.font = "bold 26px sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(CARD_TIER_META[card.tier].badge, canvas.width - 64, 92);

  ctx.textAlign = "left";
  ctx.fillStyle = p.gold;
  ctx.beginPath();
  ctx.roundRect(64, 210, 96, 72, 12);
  ctx.fill();

  ctx.fillStyle = p.text;
  ctx.font = "600 38px monospace";
  ctx.fillText(`4520  ••••  ••••  ${card.last4}`, 64, 390);

  ctx.font = "bold 28px sans-serif";
  ctx.fillText((holderName || "PENGGUNA ARTHA").toUpperCase(), 64, 515);

  ctx.textAlign = "right";
  ctx.fillText(card.networkLabel, canvas.width - 64, 515);

  const link = document.createElement("a");
  link.download = `artha-card-${card.tier.toLowerCase()}-${card.last4}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export function KartuView() {
  const [subTab, setSubTab] = useState<"cards" | "tiers">("cards");
  const [activeIndex, setActiveIndex] = useState(0);
  const [showDetail, setShowDetail] = useState(false);

  // Modals
  const [createOpen, setCreateOpen] = useState(false);
  const [limitOpen, setLimitOpen] = useState(false);
  const [physicalOpen, setPhysicalOpen] = useState(false);

  // Create form state
  const [cardName, setCardName] = useState("");
  const [selectedTier, setSelectedTier] = useState<CardTier>("MAPLE");
  const [monthlyLimitInput, setMonthlyLimitInput] = useState(0);
  const [selectedPocketId, setSelectedPocketId] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Limit edit state
  const [editLimitAmount, setEditLimitAmount] = useState(0);
  const [limitError, setLimitError] = useState("");

  // Physical sim feedback
  const [physicalSaved, setPhysicalSaved] = useState(false);

  const carouselRef = useRef<HTMLDivElement | null>(null);

  const { data: pockets = [] } = useQuery({
    queryKey: arthaKeys.pockets,
    queryFn: () => db.pockets.orderBy("sortOrder").toArray(),
  });

  const { data: profile } = useQuery({
    queryKey: arthaKeys.authState,
    queryFn: () => db.profiles.toCollection().first(),
  });

  const { data: cards = [] } = useQuery({
    queryKey: arthaKeys.cards,
    queryFn: () => getCardsWithSummary(),
  });

  const { data: tierProgress } = useQuery({
    queryKey: arthaKeys.tierProgress,
    queryFn: () => getTierProgress(),
  });

  const walletBalance = pockets
    .filter((p) => p.kind === "WALLET")
    .reduce((acc, p) => acc + p.balance, 0);
  const savingsBalance = pockets
    .filter((p) => p.kind === "SAVINGS")
    .reduce((acc, p) => acc + p.balance, 0);

  const holderName = profile?.fullName || "PENGGUNA ARTHA";
  const safeIndex = Math.min(activeIndex, Math.max(0, cards.length - 1));
  const activeCard = cards[safeIndex] ?? null;

  function selectCarouselCard(idx: number) {
    setActiveIndex(idx);
    const el = carouselRef.current;
    if (!el) return;
    const child = el.children[idx] as HTMLElement | undefined;
    if (child) {
      child.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }

  function handleCarouselScroll() {
    const el = carouselRef.current;
    if (!el || cards.length === 0) return;
    const center = el.scrollLeft + el.clientWidth / 2;
    let closest = 0;
    let bestDist = Infinity;
    Array.from(el.children).forEach((child, idx) => {
      const htmlEl = child as HTMLElement;
      const childCenter = htmlEl.offsetLeft + htmlEl.offsetWidth / 2;
      const dist = Math.abs(center - childCenter);
      if (dist < bestDist) {
        bestDist = dist;
        closest = idx;
      }
    });
    if (closest !== activeIndex) {
      setActiveIndex(closest);
    }
  }

  function openCreateSheet() {
    setCardName("");
    setSelectedTier(tierProgress?.currentTier ?? "MAPLE");
    setMonthlyLimitInput(0);
    setSelectedPocketId(pockets[0]?.id ?? "");
    setFormError("");
    setCreateOpen(true);
  }

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setSubmitting(true);
    try {
      await createDigitalCard({
        name: cardName,
        tier: selectedTier,
        pocketId: selectedPocketId || pockets[0]?.id || "",
        monthlyLimit: monthlyLimitInput > 0 ? monthlyLimitInput : null,
      });
      await invalidateArthaQueries();
      setCreateOpen(false);
      setActiveIndex(cards.length);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Gagal membuat kartu.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleFreeze() {
    if (!activeCard) return;
    await toggleFreezeCard(activeCard.id);
    await invalidateArthaQueries();
  }

  function openLimitSheet() {
    if (!activeCard) return;
    setEditLimitAmount(activeCard.monthlyLimit ?? 0);
    setLimitError("");
    setLimitOpen(true);
  }

  async function handleSaveLimit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeCard) return;
    setLimitError("");
    try {
      await updateCardMonthlyLimit(
        activeCard.id,
        editLimitAmount > 0 ? editLimitAmount : null
      );
      await invalidateArthaQueries();
      setLimitOpen(false);
    } catch (err) {
      setLimitError(err instanceof Error ? err.message : "Gagal menyimpan limit.");
    }
  }

  async function handleConfirmPhysicalSimulation() {
    if (!activeCard) return;
    await requestPhysicalCardSimulation(activeCard.id);
    await invalidateArthaQueries();
    setPhysicalSaved(true);
  }

  return (
    <div data-testid="kartu-view" className="space-y-5 pt-2">
      <TabunganSubNav
        activeTab="kartu"
        walletBalance={walletBalance}
        savingsBalance={savingsBalance}
      />

      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-brand text-[26px] font-bold leading-tight tracking-[-0.01em] text-[#1F1915]">
            {subTab === "cards" ? "Kartu Saya" : "Tingkatan ARTHA"}
          </h1>
          <p className="text-xs font-medium text-[#574C43]">
            {subTab === "cards"
              ? "Kelola kartu virtual kayu & limit sumber dana"
              : "Tier terbuka otomatis sesuai total kekayaanmu"}
          </p>
        </div>

        <button
          type="button"
          data-testid="add-card-btn"
          onClick={openCreateSheet}
          disabled={pockets.length === 0}
          className="inline-flex min-h-11 items-center gap-1 rounded-full border border-[#C9A25D] bg-[#FFFDF9] px-3.5 text-xs font-bold text-[#5A391E] shadow-xs active:scale-95 disabled:opacity-50"
        >
          <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
          Tambah
        </button>
      </header>

      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-1">
        <button
          type="button"
          data-testid="kartu-tab-saya"
          onClick={() => setSubTab("cards")}
          className={`min-h-10 rounded-xl text-xs font-bold transition-colors ${
            subTab === "cards"
              ? "bg-[#F3EAD8] text-[#5A391E]"
              : "text-[#574C43]"
          }`}
        >
          Kartu Saya ({cards.length})
        </button>
        <button
          type="button"
          data-testid="kartu-tab-tier"
          onClick={() => setSubTab("tiers")}
          className={`min-h-10 rounded-xl text-xs font-bold transition-colors ${
            subTab === "tiers"
              ? "bg-[#F3EAD8] text-[#5A391E]"
              : "text-[#574C43]"
          }`}
        >
          Tingkatan ARTHA
        </button>
      </div>

      {subTab === "cards" ? (
        <div className="space-y-5">
          {/* Carousel */}
          {cards.length > 0 ? (
            <div className="space-y-3">
              <div
                ref={carouselRef}
                data-testid="card-carousel"
                onScroll={handleCarouselScroll}
                className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-6 py-1"
              >
                {cards.map((card, idx) => (
                  <div
                    key={card.id}
                    onClick={() => selectCarouselCard(idx)}
                    className="w-[88%] shrink-0 snap-center cursor-pointer"
                  >
                    <ArthaCardVisual
                      tier={card.tier}
                      holderName={holderName}
                      last4={card.last4}
                      cardName={card.name}
                      expiryThru={card.expiryThru}
                      networkLabel={card.networkLabel}
                      status={card.status}
                      showDetail={showDetail && idx === safeIndex}
                    />
                  </div>
                ))}
              </div>

              {cards.length > 1 ? (
                <div className="flex items-center justify-center gap-1.5">
                  {cards.map((card, idx) => (
                    <button
                      key={card.id}
                      type="button"
                      aria-label={`Pilih ${card.name}`}
                      onClick={() => selectCarouselCard(idx)}
                      className={`h-2 rounded-full transition-all ${
                        idx === safeIndex
                          ? "w-5 bg-[#8C6223]"
                          : "w-2 bg-[#D9CCB7]"
                      }`}
                    />
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* 4 Circular Gold Action Buttons */}
          {activeCard ? (
            <section
              aria-label="Aksi cepat kartu"
              className="grid grid-cols-4 gap-2 text-center"
            >
              <button
                type="button"
                data-testid="card-action-detail"
                onClick={() => setShowDetail((v) => !v)}
                className="flex flex-col items-center gap-1.5 active:scale-95"
              >
                <span className="medallion-idle flex size-12 items-center justify-center rounded-full text-[#5A391E]">
                  {showDetail ? (
                    <EyeOff className="size-5" strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <Eye className="size-5" strokeWidth={1.75} aria-hidden="true" />
                  )}
                </span>
                <span className="text-[11px] font-semibold text-[#1F1915]">
                  {showDetail ? "Tutup" : "Detail"}
                </span>
              </button>

              <button
                type="button"
                data-testid="card-action-limit"
                onClick={openLimitSheet}
                className="flex flex-col items-center gap-1.5 active:scale-95"
              >
                <span className="medallion-idle flex size-12 items-center justify-center rounded-full text-[#5A391E]">
                  <SlidersHorizontal className="size-5" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="text-[11px] font-semibold text-[#1F1915]">Limit</span>
              </button>

              <button
                type="button"
                data-testid="card-action-freeze"
                onClick={handleToggleFreeze}
                className="flex flex-col items-center gap-1.5 active:scale-95"
              >
                <span
                  className={`flex size-12 items-center justify-center rounded-full ${
                    activeCard.status === "FROZEN"
                      ? "medallion-active text-[#FFFDF9]"
                      : "medallion-idle text-[#5A391E]"
                  }`}
                >
                  {activeCard.status === "FROZEN" ? (
                    <Unlock className="size-5" strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <Lock className="size-5" strokeWidth={1.75} aria-hidden="true" />
                  )}
                </span>
                <span className="text-[11px] font-semibold text-[#1F1915]">
                  {activeCard.status === "FROZEN" ? "Buka" : "Bekukan"}
                </span>
              </button>

              <button
                type="button"
                data-testid="card-action-physical"
                onClick={() => {
                  setPhysicalSaved(activeCard.physicalSimulationStatus === "REQUESTED");
                  setPhysicalOpen(true);
                }}
                className="flex flex-col items-center gap-1.5 active:scale-95"
              >
                <span className="medallion-idle flex size-12 items-center justify-center rounded-full text-[#5A391E]">
                  <CreditCard className="size-5" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="text-[11px] font-semibold text-[#1F1915]">
                  Cetak Fisik
                </span>
              </button>
            </section>
          ) : null}

          {/* Detail panel when Eye is toggled */}
          {activeCard && showDetail ? (
            <section className="rounded-2xl border border-[#C9A25D]/60 bg-[#FFFDF9] p-4 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-[#574C43]">Sumber Dana</span>
                <span className="font-bold text-[#1F1915]">{activeCard.pocketName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#574C43]">Saldo Sumber Dana</span>
                <span className="font-bold text-[#8C6223] tabular-nums">
                  {formatRupiah(activeCard.pocketBalance)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#574C43]">Terpakai Bulan Ini</span>
                <span className="font-bold text-[#1F1915] tabular-nums">
                  {formatRupiah(activeCard.spentThisMonth)}
                  {activeCard.monthlyLimit
                    ? ` / ${formatRupiah(activeCard.monthlyLimit)}`
                    : " (Tanpa limit)"}
                </span>
              </div>
            </section>
          ) : null}

          {/* Active Cards List */}
          <section data-testid="active-cards-list" className="space-y-2.5">
            <h2 className="text-sm font-bold tracking-[-0.01em] text-[#1F1915]">
              Kartu Aktif ({cards.length})
            </h2>

            <div className="space-y-2.5">
              {cards.map((card, idx) => {
                const isSelected = idx === safeIndex;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => selectCarouselCard(idx)}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border bg-[#FFFDF9] p-3.5 text-left transition-colors ${
                      isSelected ? "border-[#C9A25D]" : "border-[#E2D7C5]"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <ArthaCardVisual
                        tier={card.tier}
                        holderName={holderName}
                        last4={card.last4}
                        size="mini"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-sm font-bold text-[#1F1915]">
                            {card.name}
                          </p>
                          {card.status === "FROZEN" ? (
                            <span className="rounded-full bg-[#F8EAE8] px-2 py-0.5 text-[10px] font-bold text-[#9E3329]">
                              Beku
                            </span>
                          ) : null}
                        </div>
                        <p className="truncate text-[11px] font-medium text-[#574C43]">
                          {card.pocketName} · {CARD_TIER_META[card.tier].woodName}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold text-[#1F1915] tabular-nums">
                        {formatRupiah(card.pocketBalance)}
                      </p>
                      {card.monthlyLimit ? (
                        <p className="text-[10px] font-medium text-[#75685C] tabular-nums">
                          Limit {formatRupiah(card.monthlyLimit)}
                        </p>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        /* Layar 2: Tingkatan ARTHA */
        <div className="space-y-4">
          <section
            data-testid="tier-progress-banner"
            className="walnut-card rounded-2xl p-5 text-[#FFFDF9]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-[#DECBB3] uppercase">
                  Tier Saat Ini
                </p>
                <p className="mt-1 text-2xl font-bold tracking-wide text-[#E7C37A]">
                  {CARD_TIER_META[tierProgress?.currentTier ?? "MAPLE"].badge}
                </p>
              </div>
              <span className="flex size-11 items-center justify-center rounded-xl bg-[#FFFDF9]/10 text-[#E7C37A]">
                <Trophy className="size-6" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </div>

            <div className="mt-4 space-y-1.5">
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#FFFDF9]/15">
                <div
                  className="walnut-bar-fill h-full rounded-full transition-all"
                  style={{ width: `${tierProgress?.progressPercent ?? 0}%` }}
                />
              </div>
              <p className="text-xs font-medium text-[#DECBB3] tabular-nums">
                {tierProgress?.nextTier && tierProgress.nextThreshold !== null
                  ? `${formatRupiah(tierProgress.totalAssets)} / ${formatRupiah(
                      tierProgress.nextThreshold
                    )} menuju ${CARD_TIER_META[tierProgress.nextTier].displayName}`
                  : `${formatRupiah(tierProgress?.totalAssets ?? 0)} · Tier Tertinggi Terbuka`}
              </p>
            </div>
          </section>

          <section className="space-y-2.5">
            {CARD_TIER_ORDER.map((tier) => {
              const meta = CARD_TIER_META[tier];
              const unlocked = tierProgress?.unlockedTiers.includes(tier) ?? tier === "MAPLE";
              const isCurrent = tierProgress?.currentTier === tier;

              return (
                <article
                  key={tier}
                  className={`flex items-center justify-between gap-3 rounded-2xl border bg-[#FFFDF9] p-3.5 ${
                    isCurrent ? "border-[#C9A25D] shadow-xs" : "border-[#E2D7C5]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <ArthaCardVisual
                      tier={tier}
                      holderName={holderName}
                      last4="9999"
                      size="mini"
                    />
                    <div>
                      <h2 className="text-sm font-bold text-[#1F1915]">
                        {meta.displayName}
                      </h2>
                      <p className="text-[11px] font-medium text-[#574C43] tabular-nums">
                        {meta.minAssets === 0
                          ? "Terbuka otomatis"
                          : `Minimal total aset ${formatRupiah(meta.minAssets)}`}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                      isCurrent
                        ? "bg-[#3B2516] text-[#E7C37A]"
                        : unlocked
                          ? "bg-[#F3EAD8] text-[#8C6223]"
                          : "bg-[#EFE8DC] text-[#75685C]"
                    }`}
                  >
                    {isCurrent
                      ? "Aktif · Tier Kamu"
                      : unlocked
                        ? "Terbuka"
                        : "Terkunci"}
                  </span>
                </article>
              );
            })}
          </section>
        </div>
      )}

      {/* Layar 3: Buat Kartu Baru Sheet */}
      <BottomSheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Buat Kartu Baru"
        subtitle="Pratinjau langsung kartu kayu & sumber danamu"
        testId="create-card-sheet"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <ArthaCardVisual
            tier={selectedTier}
            holderName={holderName}
            last4="2840"
            cardName={cardName.trim() || "Kartu Baru"}
          />

          <div>
            <p className="mb-2 text-xs font-semibold text-[#574C43]">
              Pilih Bahan Kayu (Tier)
            </p>
            <div className="grid grid-cols-4 gap-2 text-center">
              {CARD_TIER_ORDER.map((tier) => {
                const meta = CARD_TIER_META[tier];
                const unlocked =
                  tierProgress?.unlockedTiers.includes(tier) ?? tier === "MAPLE";
                const isSelected = selectedTier === tier;

                return (
                  <button
                    key={tier}
                    type="button"
                    data-testid={`card-material-${tier.toLowerCase()}`}
                    disabled={!unlocked}
                    onClick={() => setSelectedTier(tier)}
                    className="flex flex-col items-center gap-1.5 disabled:opacity-55"
                  >
                    <span
                      style={{ background: SWATCH_BG[tier] }}
                      className={`relative flex size-12 items-center justify-center rounded-full border-2 transition-transform ${
                        isSelected
                          ? "scale-105 border-[#8C6223] ring-2 ring-[#C9A25D]/40"
                          : "border-[#E2D7C5]"
                      }`}
                    >
                      {!unlocked ? (
                        <Lock
                          className="size-4 text-[#FFFDF9]"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      ) : isSelected ? (
                        <Check
                          className="size-4 text-[#FFFDF9] drop-shadow"
                          strokeWidth={2.5}
                          aria-hidden="true"
                        />
                      ) : null}
                    </span>
                    <span className="text-[11px] font-semibold text-[#1F1915]">
                      {meta.woodName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="card-name-input"
              className="mb-1 block text-xs font-semibold text-[#574C43]"
            >
              Nama Kartu
            </label>
            <input
              id="card-name-input"
              type="text"
              placeholder="Contoh: Kartu Liburan, Kartu Belanja"
              value={cardName}
              onChange={(e) => setCardName(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3 text-base font-medium text-[#1F1915]"
            />
          </div>

          <div>
            <label
              htmlFor="card-limit-input"
              className="mb-1 block text-xs font-semibold text-[#574C43]"
            >
              Limit Bulanan (Opsional)
            </label>
            <input
              id="card-limit-input"
              type="text"
              inputMode="numeric"
              placeholder="Contoh: 3.000.000"
              value={
                monthlyLimitInput > 0
                  ? monthlyLimitInput.toLocaleString("id-ID")
                  : ""
              }
              onChange={(e) =>
                setMonthlyLimitInput(parseRupiahInput(e.target.value))
              }
              className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3 text-base font-semibold text-[#1F1915]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#574C43]">
              Sumber Dana
            </label>
            <ArthaSelect
              ariaLabel="Sumber Dana"
              value={selectedPocketId || (pockets[0]?.id ?? "")}
              onChange={setSelectedPocketId}
              options={pockets.map((p) => ({
                value: p.id,
                label: `${p.name} (${formatRupiah(p.balance)})`,
              }))}
            />
          </div>

          {formError ? (
            <p
              role="alert"
              className="rounded-xl bg-[#F8EAE8] px-3 py-2 text-xs font-semibold text-[#9E3329]"
            >
              {formError}
            </p>
          ) : null}

          <button
            type="submit"
            data-testid="create-card-submit-btn"
            disabled={submitting}
            className="walnut-card min-h-12 w-full rounded-2xl text-sm font-bold text-[#FFFDF9] disabled:opacity-50"
          >
            {submitting ? "Membuat Kartu..." : "Buat Kartu Digital"}
          </button>
        </form>
      </BottomSheet>

      {/* Edit Monthly Limit Sheet */}
      <BottomSheet
        open={limitOpen}
        onClose={() => setLimitOpen(false)}
        title="Atur Limit Bulanan"
        subtitle={activeCard ? activeCard.name : undefined}
        testId="card-limit-sheet"
      >
        <form onSubmit={handleSaveLimit} className="space-y-4">
          <div>
            <label
              htmlFor="edit-card-limit-input"
              className="mb-1 block text-xs font-semibold text-[#574C43]"
            >
              Batas Pengeluaran Bulanan (Rp)
            </label>
            <input
              id="edit-card-limit-input"
              type="text"
              inputMode="numeric"
              placeholder="Kosongkan / 0 untuk tanpa limit"
              value={
                editLimitAmount > 0 ? editLimitAmount.toLocaleString("id-ID") : ""
              }
              onChange={(e) => setEditLimitAmount(parseRupiahInput(e.target.value))}
              className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3 text-base font-semibold text-[#1F1915]"
            />
          </div>
          {limitError ? (
            <p className="rounded-xl bg-[#F8EAE8] px-3 py-2 text-xs font-semibold text-[#9E3329]">
              {limitError}
            </p>
          ) : null}
          <button
            type="submit"
            className="walnut-card min-h-12 w-full rounded-2xl text-sm font-bold text-[#FFFDF9]"
          >
            Simpan Limit Kartu
          </button>
        </form>
      </BottomSheet>

      {/* Layar 4: Pratinjau & Simulasi Kartu Fisik */}
      <BottomSheet
        open={physicalOpen && activeCard !== null}
        onClose={() => setPhysicalOpen(false)}
        title="Pratinjau Kartu Fisik"
        subtitle="Simulasi konsep PWA offline & ekspor kartu digital"
        testId="physical-card-preview"
      >
        {activeCard ? (
          <div className="space-y-4">
            <div className="px-2 pt-2">
              <ArthaCardVisual
                tier={activeCard.tier}
                holderName={holderName}
                last4={activeCard.last4}
                cardName={activeCard.name}
                networkLabel={activeCard.networkLabel}
                tilted
              />
            </div>

            <div className="flex justify-center">
              <span className="rounded-full border border-[#C9A25D]/70 bg-[#F3EAD8] px-3 py-1 text-[11px] font-bold text-[#5A391E]">
                Kayu {CARD_TIER_META[activeCard.tier].woodName} · NFC Ready
              </span>
            </div>

            <div className="space-y-2 rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-4 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-[#574C43]">Nama di Kartu</span>
                <span className="font-bold text-[#1F1915]">{holderName.toUpperCase()}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#574C43]">Material</span>
                <span className="font-bold text-[#1F1915]">
                  {CARD_TIER_META[activeCard.tier].materialLabel}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#574C43]">Mode Layanan</span>
                <span className="font-bold text-[#8C6223]">
                  {physicalSaved
                    ? "Simulasi Tersimpan Lokal"
                    : "Simulasi Konsep (Tanpa Kurir)"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                data-testid="physical-card-confirm-btn"
                onClick={handleConfirmPhysicalSimulation}
                className="walnut-card min-h-12 w-full rounded-2xl text-sm font-bold text-[#FFFDF9]"
              >
                {physicalSaved
                  ? "Simulasi Kartu Tersimpan ✓"
                  : "Konfirmasi & Simpan Simulasi"}
              </button>
              <button
                type="button"
                onClick={() => exportCardPng(activeCard, holderName)}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-[#C9A25D] bg-[#FFFDF9] text-xs font-bold text-[#5A391E]"
              >
                <Download className="size-4" strokeWidth={1.75} aria-hidden="true" />
                Unduh Kartu Digital (PNG)
              </button>
            </div>
          </div>
        ) : null}
      </BottomSheet>
    </div>
  );
}
