"use client";

import { useId } from "react";

export interface ArthaIconProps {
  className?: string;
  size?: number;
  active?: boolean;
}

const WALNUT = "#4A3121";
const WALNUT_LIGHT = "#6E4C36";
const MUTED = "#7A6A5C";
const MUTED_LIGHT = "#A69686";

function useGoldId(prefix: string) {
  const uid = useId().replace(/:/g, "");
  return `${prefix}-${uid}`;
}

export function IconCatat({ className = "", size = 24 }: ArthaIconProps) {
  const gid = useGoldId("artha-gold");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E6C682" />
          <stop offset="100%" stopColor="#B8893A" />
        </linearGradient>
      </defs>
      {/* Pencil body */}
      <path
        d="M14.8 3.6a1.8 1.8 0 0 1 2.55 0l1.85 1.85a1.8 1.8 0 0 1 0 2.55L9.1 18.1l-4.6 1.15 1.15-4.6L14.8 3.6Z"
        fill={WALNUT}
      />
      {/* Gold ferrule & tip */}
      <path d="m12.8 5.6 4.4 4.4-1.4 1.4-4.4-4.4 1.4-1.4Z" fill={`url(#${gid})`} />
      <path d="M5.65 14.65 8.15 17.15 4.5 19.25l1.15-4.6Z" fill={`url(#${gid})`} />
      {/* Gold + badge */}
      <circle cx="17.5" cy="17.5" r="4.5" fill={`url(#${gid})`} stroke="#FFFDF9" strokeWidth="1.2" />
      <path
        d="M17.5 15.6v3.8M15.6 17.5h3.8"
        stroke={WALNUT}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconTabungan({ className = "", size = 24 }: ArthaIconProps) {
  const gid = useGoldId("artha-gold");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E6C682" />
          <stop offset="100%" stopColor="#B8893A" />
        </linearGradient>
      </defs>
      {/* Dropping Gold Coin */}
      <circle cx="12" cy="4.4" r="2.7" fill={`url(#${gid})`} />
      <circle cx="12" cy="4.4" r="1.2" fill="#FFF4D6" fillOpacity="0.45" />
      {/* Piggy Body */}
      <path
        d="M18.6 11.4c-.3-2.6-2.9-4.5-6.6-4.5-3.4 0-6.2 1.8-6.7 4.4-.9.3-1.8.2-2.1-.4-.3-.5.2-1.1.7-1.1-.7-.6-1.9-.2-2 .9-.1 1 .8 1.9 2.2 1.9.3 0 .7-.1 1-.2.3 1.4 1.1 2.6 2.3 3.4l-.4 2.5a1 1 0 0 0 1 1.2h1.2a1 1 0 0 0 1-.8l.2-1.2c.5.1 1 .1 1.6.1s1.1 0 1.6-.1l.2 1.2a1 1 0 0 0 1 .8H16a1 1 0 0 0 1-1.2l-.4-2.4c1-.7 1.7-1.7 2-2.8h1.1c.7 0 1.3-.6 1.3-1.3v-.8c0-.7-.6-1.3-1.3-1.3h-1.1Z"
        fill={WALNUT}
      />
      {/* Coin slot */}
      <rect x="9.8" y="8.1" width="4.4" height="1.2" rx="0.6" fill={`url(#${gid})`} />
      {/* Eye */}
      <circle cx="16.2" cy="11.2" r="0.8" fill="#F7F3EC" />
    </svg>
  );
}

export function IconRiwayat({ className = "", size = 24 }: ArthaIconProps) {
  const gid = useGoldId("artha-gold");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E6C682" />
          <stop offset="100%" stopColor="#B8893A" />
        </linearGradient>
      </defs>
      <circle cx="12.5" cy="12" r="7.5" fill="#EFE6D7" />
      <path
        d="M5.2 9.2A8 8 0 1 1 6.3 17.5"
        stroke={WALNUT}
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M3.2 6.5 5 10.2l3.8-.9"
        stroke={WALNUT}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 8.2v4.1l2.8 1.8"
        stroke={`url(#${gid})`}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12.5" cy="12.3" r="1.2" fill={WALNUT} />
    </svg>
  );
}

export function IconLaporan({ className = "", size = 24 }: ArthaIconProps) {
  const gid = useGoldId("artha-gold");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E6C682" />
          <stop offset="100%" stopColor="#B8893A" />
        </linearGradient>
      </defs>
      {/* Bars */}
      <rect x="4" y="13" width="3.6" height="7" rx="1" fill={WALNUT_LIGHT} />
      <rect x="9.7" y="10" width="3.6" height="10" rx="1" fill={`url(#${gid})`} />
      <rect x="15.4" y="7" width="3.6" height="13" rx="1" fill={WALNUT} />
      {/* Rising trend arrow */}
      <path
        d="m4.5 9.8 5.2-3.4 3.4 2 5.4-4.2"
        stroke={`url(#${gid})`}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.6 3.8h3.3v3.3"
        stroke={`url(#${gid})`}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconAnggaran({ className = "", size = 24 }: ArthaIconProps) {
  const gid = useGoldId("artha-gold");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E6C682" />
          <stop offset="100%" stopColor="#B8893A" />
        </linearGradient>
      </defs>
      {/* Main Walnut Pie */}
      <path
        d="M11 4.2a7.8 7.8 0 1 0 7.8 7.8H11V4.2Z"
        fill={WALNUT}
      />
      {/* Popped Gold Slice */}
      <path
        d="M13.2 2.8a7.4 7.4 0 0 1 7.4 7.4h-7.4V2.8Z"
        fill={`url(#${gid})`}
      />
    </svg>
  );
}

export function IconTransfer({ className = "", size = 24 }: ArthaIconProps) {
  const gid = useGoldId("artha-gold");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E6C682" />
          <stop offset="100%" stopColor="#B8893A" />
        </linearGradient>
      </defs>
      {/* Top arrow right (Gold) */}
      <path
        d="M4.5 8.5h13.5m0 0-3.8-3.8m3.8 3.8-3.8 3.8"
        stroke={`url(#${gid})`}
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Bottom arrow left (Walnut) */}
      <path
        d="M19.5 15.5H6m0 0 3.8-3.8M6 15.5l3.8 3.8"
        stroke={WALNUT}
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconTagihan({ className = "", size = 24 }: ArthaIconProps) {
  const gid = useGoldId("artha-gold");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E6C682" />
          <stop offset="100%" stopColor="#B8893A" />
        </linearGradient>
      </defs>
      {/* Receipt */}
      <path
        d="M5 4.2A1.2 1.2 0 0 1 6.2 3h9.6A1.2 1.2 0 0 1 17 4.2V20l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4V4.2Z"
        fill={WALNUT}
      />
      <path
        d="M8 7.5h6M8 10.8h6M8 14.1h3.5"
        stroke="#F7F3EC"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Gold Coin Badge */}
      <circle cx="17.2" cy="15.8" r="4.3" fill={`url(#${gid})`} stroke="#FFFDF9" strokeWidth="1.2" />
      <path
        d="M17.2 13.7v4.2m-1.3-3.1c0-.5.6-.8 1.3-.8s1.3.3 1.3.8-.6.8-1.3.8-1.3.3-1.3.9.6.8 1.3.8 1.3-.3 1.3-.8"
        stroke={WALNUT}
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconDompet({ className = "", size = 24 }: ArthaIconProps) {
  const gid = useGoldId("artha-gold");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E6C682" />
          <stop offset="100%" stopColor="#B8893A" />
        </linearGradient>
      </defs>
      {/* Top flap */}
      <path d="M5 7.5A2.5 2.5 0 0 1 7.5 5h9A2 2 0 0 1 18.5 7v1.5H5V7.5Z" fill={WALNUT_LIGHT} />
      {/* Wallet body */}
      <rect x="3.5" y="7.5" width="16" height="12" rx="2.6" fill={WALNUT} />
      {/* Gold clasp */}
      <rect x="14.5" y="11.2" width="6" height="4.6" rx="1.6" fill={`url(#${gid})`} />
      <circle cx="16.8" cy="13.5" r="1" fill={WALNUT} />
    </svg>
  );
}

export function IconBulanan({ className = "", size = 24 }: ArthaIconProps) {
  const gid = useGoldId("artha-gold");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E6C682" />
          <stop offset="100%" stopColor="#B8893A" />
        </linearGradient>
      </defs>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.6" fill={WALNUT} />
      <path d="M3.5 7.6A2.6 2.6 0 0 1 6.1 5h11.8a2.6 2.6 0 0 1 2.6 2.6V9.8h-17V7.6Z" fill={`url(#${gid})`} />
      <path d="M8 3.2v3M16 3.2v3" stroke={WALNUT} strokeWidth="2" strokeLinecap="round" />
      <circle cx="8.5" cy="13.2" r="1.1" fill="#F7F3EC" />
      <circle cx="12" cy="13.2" r="1.1" fill="#F7F3EC" />
      <circle cx="15.5" cy="13.2" r="1.1" fill={`url(#${gid})`} />
      <circle cx="8.5" cy="16.6" r="1.1" fill="#F7F3EC" />
      <circle cx="12" cy="16.6" r="1.1" fill={`url(#${gid})`} />
    </svg>
  );
}

export function IconNavBeranda({ className = "", size = 20, active = false }: ArthaIconProps) {
  const gid = useGoldId("artha-nav-home");
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E6C682" />
          <stop offset="100%" stopColor="#B8893A" />
        </linearGradient>
      </defs>
      <path
        d="M4.2 10.6 12 4l7.8 6.6v8.2a1.6 1.6 0 0 1-1.6 1.6H5.8a1.6 1.6 0 0 1-1.6-1.6v-8.2Z"
        fill={active ? WALNUT : "none"}
        stroke={active ? WALNUT : MUTED}
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M9.6 20.4v-5.6a1.4 1.4 0 0 1 1.4-1.4h2a1.4 1.4 0 0 1 1.4 1.4v5.6"
        fill={active ? `url(#${gid})` : "none"}
        stroke={active ? `url(#${gid})` : MUTED_LIGHT}
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconNavTabungan({ className = "", size = 20, active = false }: ArthaIconProps) {
  const gid = useGoldId("artha-nav-save");
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E6C682" />
          <stop offset="100%" stopColor="#B8893A" />
        </linearGradient>
      </defs>
      <rect
        x="3.5"
        y="6.8"
        width="16.5"
        height="12.2"
        rx="2.5"
        fill={active ? WALNUT : "none"}
        stroke={active ? WALNUT : MUTED}
        strokeWidth="1.9"
      />
      <rect
        x="14.2"
        y="10.7"
        width="6.3"
        height="4.4"
        rx="1.5"
        fill={active ? `url(#${gid})` : "#FFFDF9"}
        stroke={active ? `url(#${gid})` : MUTED}
        strokeWidth="1.7"
      />
      <circle cx="16.4" cy="12.9" r="0.9" fill={active ? WALNUT : MUTED} />
    </svg>
  );
}

export function IconNavLaporan({ className = "", size = 20, active = false }: ArthaIconProps) {
  const gid = useGoldId("artha-nav-rep");
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E6C682" />
          <stop offset="100%" stopColor="#B8893A" />
        </linearGradient>
      </defs>
      <rect
        x="4.5"
        y="12.5"
        width="3.6"
        height="7.5"
        rx="1"
        fill={active ? WALNUT_LIGHT : "none"}
        stroke={active ? WALNUT_LIGHT : MUTED}
        strokeWidth="1.8"
      />
      <rect
        x="10.2"
        y="8.5"
        width="3.6"
        height="11.5"
        rx="1"
        fill={active ? `url(#${gid})` : "none"}
        stroke={active ? `url(#${gid})` : MUTED}
        strokeWidth="1.8"
      />
      <rect
        x="15.9"
        y="5"
        width="3.6"
        height="15"
        rx="1"
        fill={active ? WALNUT : "none"}
        stroke={active ? WALNUT : MUTED}
        strokeWidth="1.8"
      />
    </svg>
  );
}

export function IconNavAkun({ className = "", size = 20, active = false }: ArthaIconProps) {
  const gid = useGoldId("artha-nav-acc");
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E6C682" />
          <stop offset="100%" stopColor="#B8893A" />
        </linearGradient>
      </defs>
      <circle
        cx="12"
        cy="8.2"
        r="3.8"
        fill={active ? `url(#${gid})` : "none"}
        stroke={active ? `url(#${gid})` : MUTED}
        strokeWidth="1.9"
      />
      <path
        d="M5.2 19.6a6.8 6.8 0 0 1 13.6 0"
        fill={active ? WALNUT : "none"}
        stroke={active ? WALNUT : MUTED}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconDarurat({ className = "", size = 24 }: ArthaIconProps) {
  const gid = useGoldId("artha-shield");
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E6C682" />
          <stop offset="100%" stopColor="#B8893A" />
        </linearGradient>
      </defs>
      <path
        d="M12 2.8 4.8 5.8v5.8c0 4.6 3.1 8.6 7.2 9.8 4.1-1.2 7.2-5.2 7.2-9.8V5.8L12 2.8Z"
        fill={WALNUT}
      />
      <path
        d="M12 6.5a1 1 0 0 1 1 1v2.2h2.2a1 1 0 1 1 0 2H13v2.2a1 1 0 1 1-2 0v-2.2H8.8a1 1 0 1 1 0-2H11V7.5a1 1 0 0 1 1-1Z"
        fill={`url(#${gid})`}
      />
    </svg>
  );
}

export function IconGadget({ className = "", size = 24 }: ArthaIconProps) {
  const gid = useGoldId("artha-laptop");
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E6C682" />
          <stop offset="100%" stopColor="#B8893A" />
        </linearGradient>
      </defs>
      <rect x="4.5" y="5" width="15" height="10.5" rx="1.8" fill={WALNUT} />
      <rect x="6.5" y="7" width="11" height="6.5" rx="0.8" fill={`url(#${gid})`} />
      <path d="M2.5 17.5h19l-1.4 2H3.9l-1.4-2Z" fill={WALNUT_LIGHT} />
    </svg>
  );
}

export function IconLiburan({ className = "", size = 24 }: ArthaIconProps) {
  const gid = useGoldId("artha-plane");
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E6C682" />
          <stop offset="100%" stopColor="#B8893A" />
        </linearGradient>
      </defs>
      <path
        d="M20.6 4.4c.7.7.5 2-.5 3l-3.4 3.4 1.8 7.5-1.9 1.9-3.7-5.6-3.2 3.2.5 2.5-1.5 1.5-1.7-3.1-3.1-1.7 1.5-1.5 2.5.5 3.2-3.2-5.6-3.7 1.9-1.9 7.5 1.8 3.4-3.4c1-1 2.3-1.2 3-.5Z"
        fill={WALNUT}
      />
      <circle cx="17.8" cy="6.2" r="1.4" fill={`url(#${gid})`} />
    </svg>
  );
}

export function IconTunai({ className = "", size = 24 }: ArthaIconProps) {
  const gid = useGoldId("artha-cash");
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E6C682" />
          <stop offset="100%" stopColor="#B8893A" />
        </linearGradient>
      </defs>
      <rect x="2.8" y="6" width="18.4" height="12" rx="2.2" fill={WALNUT} />
      <rect x="5" y="8.2" width="14" height="7.6" rx="1" stroke={`url(#${gid})`} strokeWidth="1.2" />
      <circle cx="12" cy="12" r="2.5" fill={`url(#${gid})`} />
    </svg>
  );
}

export function IconEWallet({ className = "", size = 24 }: ArthaIconProps) {
  const gid = useGoldId("artha-ewallet");
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E6C682" />
          <stop offset="100%" stopColor="#B8893A" />
        </linearGradient>
      </defs>
      <rect x="6.5" y="2.8" width="11" height="18.4" rx="2.4" fill={WALNUT} />
      <rect x="8.3" y="5.5" width="7.4" height="11" rx="1" fill={`url(#${gid})`} />
      <circle cx="12" cy="18.6" r="0.9" fill="#F7F3EC" />
    </svg>
  );
}
