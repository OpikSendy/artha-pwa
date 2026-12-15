"use client";

import { useState } from "react";
import { Delete } from "lucide-react";
import { loginWithPin } from "@/services/auth.service";

interface PinUnlockViewProps {
  fullName: string;
  onSuccess: () => void;
  onSwitchToPassword: () => void;
}

export function PinUnlockView({
  fullName,
  onSuccess,
  onSwitchToPassword,
}: PinUnlockViewProps) {
  const [pin, setPin] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [checking, setChecking] = useState(false);

  const firstName = fullName.split(" ")[0] || "Pengguna";

  async function handleDigit(digit: string) {
    if (checking || pin.length >= 6) return;
    setErrorMsg("");
    const next = pin + digit;
    setPin(next);

    if (next.length === 6) {
      setChecking(true);
      try {
        await loginWithPin(next);
        onSuccess();
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "PIN salah.");
        setPin("");
      } finally {
        setChecking(false);
      }
    }
  }

  return (
    <section
      data-testid="pin-unlock-view"
      className="safe-top safe-bottom mx-auto flex min-h-dvh max-w-[430px] flex-col items-center justify-between bg-[#F7F3EC] px-6 py-10"
    >
      <div className="flex flex-col items-center text-center">
        <img
          src="/icons/artha-emblem.webp"
          alt="Logo ARTHA"
          width={68}
          height={68}
          className="size-[68px] rounded-2xl shadow-md"
        />
        <h1 className="mt-4 text-xl font-bold text-[#1F1915]">
          Halo, {firstName}
        </h1>
        <p className="mt-1 text-xs font-medium text-[#574C43]">
          Masukkan PIN 6 digit untuk membuka ARTHA
        </p>

        <div className="mt-7 flex items-center gap-3.5" aria-label="Indikator PIN">
          {Array.from({ length: 6 }).map((_, idx) => {
            const filled = idx < pin.length;
            return (
              <span
                key={idx}
                className={`size-3.5 rounded-full border transition-all ${
                  filled
                    ? "scale-110 border-[#8C6223] bg-[#8C6223]"
                    : "border-[#C9A25D] bg-[#FFFDF9]"
                }`}
              />
            );
          })}
        </div>

        {errorMsg ? (
          <p role="alert" className="mt-4 text-xs font-bold text-[#9E3329]">
            {errorMsg}
          </p>
        ) : (
          <div className="mt-4 h-4" />
        )}
      </div>

      <div className="w-full max-w-[290px] space-y-5">
        <div className="grid grid-cols-3 gap-3.5">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
            <button
              key={d}
              type="button"
              data-testid={`pin-key-${d}`}
              onClick={() => handleDigit(d)}
              className="flex min-h-14 items-center justify-center rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] text-xl font-bold text-[#1F1915] tabular-nums shadow-sm active:scale-95 active:bg-[#EFE8DC]"
            >
              {d}
            </button>
          ))}
          <div />
          <button
            type="button"
            data-testid="pin-key-0"
            onClick={() => handleDigit("0")}
            className="flex min-h-14 items-center justify-center rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] text-xl font-bold text-[#1F1915] tabular-nums shadow-sm active:scale-95 active:bg-[#EFE8DC]"
          >
            0
          </button>
          <button
            type="button"
            aria-label="Hapus digit PIN"
            onClick={() => {
              setErrorMsg("");
              setPin((p) => p.slice(0, -1));
            }}
            className="flex min-h-14 items-center justify-center rounded-2xl border border-[#E2D7C5] bg-[#EFE8DC]/70 text-[#574C43] active:scale-95"
          >
            <Delete className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          data-testid="pin-switch-password-btn"
          onClick={onSwitchToPassword}
          className="min-h-11 w-full text-center text-xs font-bold text-[#8C6223]"
        >
          Masuk dengan Kata Sandi
        </button>
      </div>
    </section>
  );
}
