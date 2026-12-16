"use client";

import { Lock } from "lucide-react";
import type { CardStatus, CardTier } from "@/db/dexie";
import { CARD_TIER_META } from "@/services/card.service";

interface ArthaCardVisualProps {
  tier: CardTier;
  holderName: string;
  last4: string;
  cardName?: string;
  expiryThru?: string;
  networkLabel?: "DEBIT" | "CREDIT";
  status?: CardStatus;
  showDetail?: boolean;
  size?: "full" | "mini";
  tilted?: boolean;
  className?: string;
}

interface TierStyleTokens {
  surface: string;
  grain: string;
  borderColor: string;
  textPrimary: string;
  textMuted: string;
  chipFill: string;
  chipStroke: string;
  brandGold: string;
}

const TIER_STYLES: Record<CardTier, TierStyleTokens> = {
  MAPLE: {
    surface: "linear-gradient(135deg, #E8D6BC 0%, #D8BE9A 52%, #C9AA82 100%)",
    grain:
      "repeating-linear-gradient(6deg, rgba(105,69,34,0.05) 0px, rgba(105,69,34,0.05) 1px, transparent 1px, transparent 6px)",
    borderColor: "#B9A07D",
    textPrimary: "#3B2618",
    textMuted: "rgba(59, 38, 24, 0.74)",
    chipFill: "linear-gradient(135deg, #EAE8E3 0%, #C6C3BC 100%)",
    chipStroke: "#8C877D",
    brandGold: "#7A5222",
  },
  TEAK: {
    surface: "linear-gradient(135deg, #B9844A 0%, #94622F 52%, #7A4B20 100%)",
    grain:
      "repeating-linear-gradient(7deg, rgba(255,244,224,0.05) 0px, rgba(255,244,224,0.05) 1px, transparent 1px, transparent 5px)",
    borderColor: "#D9B263",
    textPrimary: "#FFF7E6",
    textMuted: "rgba(255, 247, 230, 0.82)",
    chipFill: "linear-gradient(135deg, #F4DA9B 0%, #C79948 100%)",
    chipStroke: "#8A6321",
    brandGold: "#F5DC9F",
  },
  WALNUT: {
    surface: "linear-gradient(135deg, #4E3220 0%, #362114 54%, #24150C 100%)",
    grain:
      "repeating-linear-gradient(8deg, rgba(255,245,230,0.035) 0px, rgba(255,245,230,0.035) 1px, transparent 1px, transparent 5px)",
    borderColor: "#C9A25D",
    textPrimary: "#F5E2B8",
    textMuted: "rgba(245, 226, 184, 0.78)",
    chipFill: "linear-gradient(135deg, #F3D998 0%, #C59545 100%)",
    chipStroke: "#7D591D",
    brandGold: "#E7C37A",
  },
  EBONY: {
    surface: "linear-gradient(135deg, #23201E 0%, #151312 55%, #0B0A0A 100%)",
    grain:
      "repeating-linear-gradient(7deg, rgba(231,195,122,0.03) 0px, rgba(231,195,122,0.03) 1px, transparent 1px, transparent 6px)",
    borderColor: "#D9B263",
    textPrimary: "#F3DFA8",
    textMuted: "rgba(243, 223, 168, 0.78)",
    chipFill: "linear-gradient(135deg, #F6DC9D 0%, #C99846 100%)",
    chipStroke: "#7A551B",
    brandGold: "#E7C37A",
  },
};

function EmvChip({ fill, stroke, mini }: { fill: string; stroke: string; mini?: boolean }) {
  return (
    <div
      aria-hidden="true"
      style={{ background: fill, borderColor: stroke }}
      className={
        mini
          ? "h-2.5 w-3.5 rounded-[3px] border"
          : "relative h-7 w-9 rounded-md border shadow-inner"
      }
    >
      {!mini ? (
        <svg viewBox="0 0 36 28" className="size-full opacity-55" fill="none">
          <path d="M12 1v26M24 1v26M1 9h11M24 9h11M1 19h11M24 19h11" stroke={stroke} strokeWidth="1.1" />
          <rect x="12" y="8" width="12" height="12" rx="2" stroke={stroke} strokeWidth="1.1" />
        </svg>
      ) : null}
    </div>
  );
}

function ContactlessWave({ color, mini }: { color: string; mini?: boolean }) {
  return (
    <svg
      width={mini ? 9 : 20}
      height={mini ? 9 : 20}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path d="M8.5 15.5a5 5 0 0 0 0-7" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
      <path d="M12 18a8.5 8.5 0 0 0 0-12" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
      <path d="M15.5 20.5a12 12 0 0 0 0-17" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

export function ArthaCardVisual({
  tier,
  holderName,
  last4,
  cardName,
  expiryThru = "12/31",
  networkLabel,
  status = "ACTIVE",
  showDetail = false,
  size = "full",
  tilted = false,
  className = "",
}: ArthaCardVisualProps) {
  const tokens = TIER_STYLES[tier];
  const meta = CARD_TIER_META[tier];
  const resolvedNetwork = networkLabel ?? meta.defaultNetwork;
  const cleanHolder = (holderName.trim() || "PENGGUNA ARTHA").toUpperCase();
  const maskedDigits = showDetail
    ? `4520  8814  3902  ${last4}`
    : `4520  ••••  ••••  ${last4}`;

  if (size === "mini") {
    return (
      <div
        style={{
          backgroundImage: `${tokens.grain}, ${tokens.surface}`,
          borderColor: tokens.borderColor,
          color: tokens.textPrimary,
        }}
        className={`relative flex h-9 w-14 shrink-0 flex-col justify-between overflow-hidden rounded-lg border p-1.5 shadow-sm ${className}`}
      >
        <div className="flex items-center justify-between">
          <span className="font-brand text-[7px] font-bold tracking-wider" style={{ color: tokens.brandGold }}>
            ARTHA
          </span>
          <span className="text-[5px] font-bold tracking-wider opacity-80">{meta.badge}</span>
        </div>
        <div className="flex items-center justify-between">
          <EmvChip fill={tokens.chipFill} stroke={tokens.chipStroke} mini />
          <span className="text-[6px] font-semibold tracking-wider tabular-nums opacity-85">
            •{last4}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        backgroundImage: `${tokens.grain}, ${tokens.surface}`,
        borderColor: tokens.borderColor,
        color: tokens.textPrimary,
        boxShadow:
          "inset 0 1px 0 rgba(255,255,255,0.22), 0 12px 26px rgba(31,25,21,0.18)",
        transform: tilted ? "perspective(900px) rotateY(-8deg) rotateX(4deg)" : undefined,
      }}
      className={`relative aspect-[1.586/1] w-full overflow-hidden rounded-2xl border-[1.5px] p-5 transition-transform duration-300 select-none ${className}`}
    >
      {/* Inner metallic frame line */}
      <div
        aria-hidden="true"
        style={{ borderColor: tokens.borderColor }}
        className="pointer-events-none absolute inset-1.5 rounded-[12px] border opacity-35"
      />

      <div className="relative z-10 flex h-full flex-col justify-between">
        {/* Top Row: ARTHA brand & Tier badge */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="font-brand text-lg font-bold tracking-[0.14em]"
              style={{ color: tokens.brandGold }}
            >
              ARTHA
            </span>
            {cardName ? (
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide"
                style={{
                  backgroundColor: "rgba(255,253,249,0.14)",
                  color: tokens.textPrimary,
                }}
              >
                {cardName}
              </span>
            ) : null}
          </div>
          <span
            className="text-[11px] font-bold tracking-[0.18em]"
            style={{ color: tokens.textMuted }}
          >
            {meta.badge}
          </span>
        </div>

        {/* Middle Row: EMV Chip + Contactless */}
        <div className="flex items-center justify-between">
          <EmvChip fill={tokens.chipFill} stroke={tokens.chipStroke} />
          <ContactlessWave color={tokens.textMuted} />
        </div>

        {/* Card Number + Expiry/CVV when Detail is open */}
        <div className="space-y-1">
          <p className="text-[15px] font-semibold tracking-[0.14em] tabular-nums sm:text-base">
            {maskedDigits}
          </p>
          {showDetail ? (
            <p
              className="text-[10px] font-semibold tracking-[0.12em] tabular-nums"
              style={{ color: tokens.textMuted }}
            >
              EXP {expiryThru} · CVV 742
            </p>
          ) : null}
        </div>

        {/* Bottom Row: Holder Name + DEBIT/CREDIT */}
        <div className="flex items-end justify-between gap-2">
          <p className="truncate text-[11px] font-semibold tracking-[0.12em]">
            {cleanHolder}
          </p>
          <span
            className="shrink-0 text-[10px] font-bold tracking-[0.14em]"
            style={{ color: tokens.textMuted }}
          >
            {resolvedNetwork}
          </span>
        </div>
      </div>

      {/* Frozen Overlay */}
      {status === "FROZEN" ? (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-1.5 bg-[#140E0A]/65 backdrop-blur-[2px]">
          <span className="flex size-10 items-center justify-center rounded-full border border-[#E7C37A]/70 bg-[#2B1A0E] text-[#E7C37A]">
            <Lock className="size-4" strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="rounded-full bg-[#2B1A0E]/90 px-3 py-0.5 text-[11px] font-bold tracking-wider text-[#E7C37A]">
            DIBEKUKAN
          </span>
        </div>
      ) : null}
    </div>
  );
}
