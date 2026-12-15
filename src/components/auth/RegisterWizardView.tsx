"use client";

import { useState } from "react";
import { ArrowLeft, Check, Eye, EyeOff } from "lucide-react";
import {
  registerLocalAccount,
  validatePasswordStrength,
} from "@/services/auth.service";
import { formatRupiah, parseRupiahInput } from "@/utils/currency";

interface RegisterWizardViewProps {
  onBackToLogin: () => void;
  onSuccess: () => void;
}

const INITIAL_CHIPS = [
  { label: "+500rb", value: 500_000 },
  { label: "+1jt", value: 1_000_000 },
  { label: "+5jt", value: 5_000_000 },
];

export function RegisterWizardView({
  onBackToLogin,
  onSuccess,
}: RegisterWizardViewProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [agreed, setAgreed] = useState(false);

  // Step 2
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [pinEnabled, setPinEnabled] = useState(true);
  const [pin, setPin] = useState("");

  // Step 3
  const [initialBalance, setInitialBalance] = useState(0);
  const [cycleStartDay, setCycleStartDay] = useState<1 | 25 | 28>(25);
  const [monthlyTarget, setMonthlyTarget] = useState(0);

  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const strength = validatePasswordStrength(password);

  function handleBack() {
    setErrorMsg("");
    if (step === 1) onBackToLogin();
    else setStep((s) => (s === 3 ? 2 : 1));
  }

  function handleNextStep1(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    if (!fullName.trim()) {
      setErrorMsg("Nama lengkap wajib diisi.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg("Masukkan alamat email yang valid.");
      return;
    }
    if (!agreed) {
      setErrorMsg("Centang persetujuan penyimpanan data lokal terlebih dahulu.");
      return;
    }
    setStep(2);
  }

  function handleNextStep2(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    if (!strength.valid) {
      setErrorMsg("Kata sandi minimal 8 karakter dengan huruf dan angka.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Konfirmasi kata sandi tidak cocok.");
      return;
    }
    if (pinEnabled && !/^\d{6}$/.test(pin)) {
      setErrorMsg("Masukkan 6 digit angka untuk PIN akses cepat.");
      return;
    }
    setStep(3);
  }

  async function finalizeRegistration(skipWalletSetup: boolean) {
    setErrorMsg("");
    setSaving(true);
    try {
      await registerLocalAccount({
        fullName,
        email,
        phone,
        password,
        pin: pinEnabled ? pin : null,
        initialBalance: skipWalletSetup ? 0 : initialBalance,
        cycleStartDay: skipWalletSetup ? 1 : cycleStartDay,
        monthlyTargetRemaining:
          skipWalletSetup || monthlyTarget <= 0 ? null : monthlyTarget,
      });
      onSuccess();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal mendaftar.");
    } finally {
      setSaving(false);
    }
  }

  const progressPct = step === 1 ? 33 : step === 2 ? 66 : 100;

  return (
    <main
      data-testid="register-view"
      className="safe-top safe-bottom mx-auto flex min-h-dvh max-w-[430px] flex-col bg-[#F7F3EC] px-6 py-5"
    >
      <header className="space-y-3">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handleBack}
            aria-label="Kembali"
            className="flex min-h-11 min-w-11 -ml-2 items-center justify-center rounded-full text-[#1F1915]"
          >
            <ArrowLeft className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <span
            data-testid="reg-step-indicator"
            className="text-xs font-semibold text-[#75685C] tabular-nums"
          >
            Langkah {step} dari 3
          </span>
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFE8DC]">
          <div
            className="walnut-bar-fill h-full rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {step === 1 ? (
        <form
          onSubmit={handleNextStep1}
          className="mt-6 flex flex-1 flex-col justify-between"
        >
          <div className="space-y-4">
            <div>
              <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#1F1915]">
                Buat Akun Baru
              </h1>
              <p className="mt-0.5 text-xs font-medium text-[#574C43]">
                Masukkan data dasarmu terlebih dahulu.
              </p>
            </div>

            <div>
              <label
                htmlFor="reg-name-input"
                className="mb-1 block text-xs font-semibold text-[#574C43]"
              >
                Nama Lengkap
              </label>
              <input
                id="reg-name-input"
                data-testid="reg-name-input"
                type="text"
                placeholder="Contoh: Bagus Tri Wicaksono"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3.5 text-base font-medium text-[#1F1915]"
              />
            </div>

            <div>
              <label
                htmlFor="reg-email-input"
                className="mb-1 block text-xs font-semibold text-[#574C43]"
              >
                Email
              </label>
              <input
                id="reg-email-input"
                data-testid="reg-email-input"
                type="email"
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3.5 text-base font-medium text-[#1F1915]"
              />
            </div>

            <div>
              <label
                htmlFor="reg-phone-input"
                className="mb-1 block text-xs font-semibold text-[#574C43]"
              >
                Nomor HP (Opsional)
              </label>
              <input
                id="reg-phone-input"
                type="tel"
                inputMode="tel"
                placeholder="0812-xxxx-xxxx"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3.5 text-base font-medium text-[#1F1915]"
              />
            </div>

            <label className="flex min-h-11 cursor-pointer items-center gap-3 pt-1">
              <input
                type="checkbox"
                data-testid="reg-agree-checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="size-5 rounded border-[#C9A25D] accent-[#8C6223]"
              />
              <span className="text-xs font-medium text-[#574C43]">
                Saya menyetujui penyimpanan data keuangan secara lokal di perangkat ini.
              </span>
            </label>

            {errorMsg ? (
              <p role="alert" className="rounded-xl bg-[#F8EAE8] px-3 py-2 text-xs font-semibold text-[#9E3329]">
                {errorMsg}
              </p>
            ) : null}
          </div>

          <button
            type="submit"
            data-testid="reg-step1-next-btn"
            className="walnut-card mt-6 min-h-12 w-full rounded-2xl text-sm font-bold text-[#FFFDF9]"
          >
            Lanjut
          </button>
        </form>
      ) : step === 2 ? (
        <form
          onSubmit={handleNextStep2}
          className="mt-6 flex flex-1 flex-col justify-between"
        >
          <div className="space-y-4">
            <div>
              <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#1F1915]">
                Amankan Akunmu
              </h1>
              <p className="mt-0.5 text-xs font-medium text-[#574C43]">
                Buat kata sandi yang kuat untuk akunmu.
              </p>
            </div>

            <div>
              <label
                htmlFor="reg-password-input"
                className="mb-1 block text-xs font-semibold text-[#574C43]"
              >
                Kata Sandi
              </label>
              <div className="relative flex items-center">
                <input
                  id="reg-password-input"
                  data-testid="reg-password-input"
                  type={showPass ? "text" : "password"}
                  placeholder="Minimal 8 karakter"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3.5 pr-12 text-base font-medium text-[#1F1915]"
                />
                <button
                  type="button"
                  aria-label="Tampilkan kata sandi"
                  onClick={() => setShowPass((p) => !p)}
                  className="absolute right-0 flex min-h-11 min-w-11 items-center justify-center text-[#574C43]"
                >
                  {showPass ? (
                    <EyeOff className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-confirm-input"
                className="mb-1 block text-xs font-semibold text-[#574C43]"
              >
                Konfirmasi Kata Sandi
              </label>
              <input
                id="reg-confirm-input"
                data-testid="reg-confirm-input"
                type={showPass ? "text" : "password"}
                placeholder="Ulangi kata sandi"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3.5 text-base font-medium text-[#1F1915]"
              />
            </div>

            <div className="space-y-1.5 rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-3.5">
              <p
                className={`flex items-center gap-2 text-xs font-semibold ${
                  strength.hasMinLength ? "text-[#1E6B43]" : "text-[#75685C]"
                }`}
              >
                <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
                Minimal 8 karakter
              </p>
              <p
                className={`flex items-center gap-2 text-xs font-semibold ${
                  strength.hasLetterAndNumber ? "text-[#1E6B43]" : "text-[#75685C]"
                }`}
              >
                <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
                Kombinasi huruf dan angka
              </p>
            </div>

            <div className="space-y-3 rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#1F1915]">
                    Aktifkan PIN 6 Digit
                  </p>
                  <p className="text-[11px] font-medium text-[#574C43]">
                    Untuk akses cepat dan aman offline
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={pinEnabled}
                  data-testid="reg-pin-toggle"
                  onClick={() => setPinEnabled((p) => !p)}
                  className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                    pinEnabled ? "bg-[#C9A25D]" : "bg-[#E2D7C5]"
                  }`}
                >
                  <span
                    className={`block size-5 translate-y-0 rounded-full bg-[#FFFDF9] shadow transition-transform ${
                      pinEnabled ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              {pinEnabled ? (
                <input
                  data-testid="reg-pin-input"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Masukkan 6 digit PIN angka"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D+/g, "").slice(0, 6))}
                  className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#F7F3EC] px-3.5 text-base font-bold tracking-widest text-[#1F1915] tabular-nums"
                />
              ) : null}
            </div>

            {errorMsg ? (
              <p role="alert" className="rounded-xl bg-[#F8EAE8] px-3 py-2 text-xs font-semibold text-[#9E3329]">
                {errorMsg}
              </p>
            ) : null}
          </div>

          <button
            type="submit"
            data-testid="reg-step2-next-btn"
            className="walnut-card mt-6 min-h-12 w-full rounded-2xl text-sm font-bold text-[#FFFDF9]"
          >
            Lanjut
          </button>
        </form>
      ) : (
        <div className="mt-6 flex flex-1 flex-col justify-between">
          <div className="space-y-5">
            <div>
              <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#1F1915]">
                Atur Dompet Awal
              </h1>
              <p className="mt-0.5 text-xs font-medium text-[#574C43]">
                Siapkan saldo untuk kartu bulananmu.
              </p>
            </div>

            <div className="rounded-2xl border border-[#C9A25D] bg-[#FFFDF9] p-4 text-center shadow-sm">
              <label
                htmlFor="reg-initial-balance-input"
                className="block text-xs font-semibold text-[#574C43]"
              >
                Saldo Awal Bulan Ini
              </label>
              <p className="mt-1 text-[28px] font-bold tracking-[-0.02em] text-[#8C6223] tabular-nums">
                {formatRupiah(initialBalance)}
              </p>
              <input
                id="reg-initial-balance-input"
                data-testid="reg-initial-balance-input"
                type="text"
                inputMode="numeric"
                placeholder="Ketik saldo awal (mis. 5000000)"
                value={initialBalance > 0 ? initialBalance.toLocaleString("id-ID") : ""}
                onChange={(e) => setInitialBalance(parseRupiahInput(e.target.value))}
                className="mt-2 min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#F7F3EC] px-3 text-center text-base font-semibold text-[#1F1915]"
              />
              <div className="mt-3 grid grid-cols-3 gap-2">
                {INITIAL_CHIPS.map((c) => (
                  <button
                    key={c.label}
                    type="button"
                    onClick={() => setInitialBalance((p) => p + c.value)}
                    className="min-h-11 rounded-xl border border-[#C9A25D]/70 bg-[#FFFDF9] text-xs font-bold text-[#574C43] tabular-nums"
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-[#574C43]">
                Tanggal Mulai Bulanan
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {([1, 25, 28] as const).map((day) => {
                  const selected = cycleStartDay === day;
                  return (
                    <button
                      key={day}
                      type="button"
                      data-testid={`reg-cycle-day-${day}`}
                      onClick={() => setCycleStartDay(day)}
                      className={`min-h-11 rounded-full border text-xs font-bold tabular-nums ${
                        selected
                          ? "border-[#8C6223] bg-[#8C6223] text-[#FFFDF9]"
                          : "border-[#E2D7C5] bg-[#FFFDF9] text-[#574C43]"
                      }`}
                    >
                      Tgl {day}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-target-remaining"
                className="mb-1 block text-xs font-semibold text-[#574C43]"
              >
                Target Sisa Bulanan (Opsional)
              </label>
              <input
                id="reg-target-remaining"
                type="text"
                inputMode="numeric"
                placeholder="Contoh: 1500000"
                value={monthlyTarget > 0 ? monthlyTarget.toLocaleString("id-ID") : ""}
                onChange={(e) => setMonthlyTarget(parseRupiahInput(e.target.value))}
                className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3.5 text-base font-semibold text-[#1F1915]"
              />
            </div>

            {errorMsg ? (
              <p role="alert" className="rounded-xl bg-[#F8EAE8] px-3 py-2 text-xs font-semibold text-[#9E3329]">
                {errorMsg}
              </p>
            ) : null}
          </div>

          <div className="mt-6 space-y-2">
            <button
              type="button"
              data-testid="register-finish-btn"
              disabled={saving}
              onClick={() => finalizeRegistration(false)}
              className="walnut-card min-h-12 w-full rounded-2xl text-sm font-bold text-[#FFFDF9] disabled:opacity-60"
            >
              {saving ? "Menyiapkan Akun..." : "Selesai & Mulai"}
            </button>
            <button
              type="button"
              data-testid="register-skip-setup-btn"
              disabled={saving}
              onClick={() => finalizeRegistration(true)}
              className="min-h-11 w-full text-center text-xs font-bold text-[#8C6223]"
            >
              Atur Nanti
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
