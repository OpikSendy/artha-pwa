"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface ArthaSelectOption {
  value: string;
  label: string;
}

interface ArthaSelectProps {
  value: string;
  options: ArthaSelectOption[];
  onChange: (value: string) => void;
  ariaLabel: string;
  testId?: string;
  variant?: "gold" | "ivory";
}

export function ArthaSelect({
  value,
  options,
  onChange,
  ariaLabel,
  testId = "artha-select",
  variant = "ivory",
}: ArthaSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const currentLabel =
    options.find((o) => o.value === value)?.label ?? value;

  const triggerClass =
    variant === "gold"
      ? "border-[#C9A25D] bg-gradient-to-b from-[#DFC082] to-[#B88E46] text-[#1F1915]"
      : "border-[#E2D7C5] bg-[#FFFDF9] text-[#1F1915]";

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        data-testid={testId}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex min-h-11 shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold tabular-nums transition-transform active:scale-95 ${triggerClass}`}
      >
        <span>{currentLabel}</span>
        <ChevronDown
          className={`size-4 transition-transform duration-150 ${
            open ? "rotate-180" : "rotate-0"
          }`}
          strokeWidth={2}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <ul
          role="listbox"
          aria-label={ariaLabel}
          className="absolute right-0 z-40 mt-2 min-w-[160px] overflow-hidden rounded-2xl border border-[#C9A25D]/80 bg-[#FFFDF9] p-1.5 shadow-[0_12px_28px_rgba(31,25,21,0.16)]"
        >
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <li key={opt.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 text-left text-xs font-semibold tabular-nums transition-colors ${
                    selected
                      ? "bg-[#3B2516] text-[#FFFDF9]"
                      : "text-[#1F1915] hover:bg-[#F7F3EC]"
                  }`}
                >
                  <span>{opt.label}</span>
                  {selected ? (
                    <Check
                      className="size-3.5 text-[#E7C37A]"
                      strokeWidth={2.5}
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
