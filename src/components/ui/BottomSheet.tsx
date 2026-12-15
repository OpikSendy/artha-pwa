"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  testId?: string;
  children: ReactNode;
}

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  testId = "bottom-sheet",
  children,
}: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#140E0A]/45 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-testid={testId}
        onClick={(e) => e.stopPropagation()}
        className="safe-bottom w-full max-w-[430px] max-h-[88dvh] overflow-y-auto rounded-t-3xl border-t border-[#C9A25D]/60 bg-[#FFFDF9] px-5 pt-3 pb-6 shadow-[0_-12px_32px_rgba(31,25,21,0.18)]"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#E2D7C5]" aria-hidden="true" />
        <header className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-[-0.01em] text-[#1F1915]">
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-0.5 text-xs font-medium text-[#574C43]">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel"
            className="flex min-h-11 min-w-11 -mr-2 -mt-1 items-center justify-center rounded-full text-[#574C43] active:scale-95"
          >
            <X className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
