"use client";

import { useState } from "react";
import { Eye, EyeOff, Upload } from "lucide-react";
import {
  loginWithGoogleProfile,
  loginWithPassword,
  resetPasswordWithRecovery,
} from "@/services/auth.service";
import { restoreFromBackup } from "@/services/backup.service";
import { BottomSheet } from "@/components/ui/BottomSheet";

interface LoginViewProps {
  onGotoRegister: () => void;
  onSuccess: () => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: { access_token?: string; error?: string }) => void;
          }) => { requestAccessToken: () => void };
        };
      };
    };
  }
}

async function loadGisScript(): Promise<void> {
  if (window.google?.accounts?.oauth2) return;
  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Gagal memuat Google Sign-In.")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Gagal memuat Google Sign-In."));
    document.head.appendChild(script);
  });
}

export function LoginView({ onGotoRegister, onSuccess }: LoginViewProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  // Forgot password sheet
  const [forgotOpen, setForgotOpen] = useState(false);
  const [verifier, setVerifier] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [forgotError, setForgotError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    const nextErrors: { email?: string; password?: string } = {};
    if (!email.trim()) {
      nextErrors.email = "Email wajib diisi.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Format email belum valid.";
    }
    if (!password) {
      nextErrors.password = "Kata sandi wajib diisi.";
    }
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setLoading(true);
    try {
      await loginWithPassword(email, password);
      onSuccess();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal masuk.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setErrorMsg("");
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setErrorMsg(
        "Sedang offline. Gunakan Email & Kata Sandi atau Pulihkan dari Cadangan (.json)."
      );
      return;
    }
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId) {
      setErrorMsg(
        "Masuk dengan Google belum tersedia saat ini. Gunakan Email & Kata Sandi atau Pulihkan Cadangan (.json)."
      );
      return;
    }

    setLoading(true);
    try {
      await loadGisScript();
      const tokenClient = window.google?.accounts?.oauth2?.initTokenClient({
        client_id: clientId,
        scope: "openid email profile",
        callback: async (resp) => {
          if (resp.error || !resp.access_token) {
            setErrorMsg("Login Google dibatalkan atau gagal.");
            setLoading(false);
            return;
          }
          try {
            const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
              headers: { Authorization: `Bearer ${resp.access_token}` },
            });
            const info = (await res.json()) as { email?: string; name?: string };
            if (!info.email) throw new Error("Email Google tidak ditemukan.");
            await loginWithGoogleProfile({
              email: info.email,
              fullName: info.name ?? info.email.split("@")[0],
            });
            onSuccess();
          } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "Gagal memproses profil Google.");
          } finally {
            setLoading(false);
          }
        },
      });
      tokenClient?.requestAccessToken();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal memuat Google Sign-In.");
      setLoading(false);
    }
  }

  async function handleRestoreJson(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setErrorMsg("");
    try {
      const parsed = JSON.parse(await file.text());
      await restoreFromBackup(parsed);
      onSuccess();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "File cadangan tidak valid.");
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setForgotError("");
    try {
      await resetPasswordWithRecovery({ verifier, newPassword });
      setForgotOpen(false);
      onSuccess();
    } catch (err) {
      setForgotError(err instanceof Error ? err.message : "Gagal mereset sandi.");
    }
  }

  return (
    <main
      data-testid="login-view"
      className="safe-top safe-bottom mx-auto flex min-h-dvh max-w-[430px] flex-col justify-between bg-[#F7F3EC] px-6 py-8"
    >
      <div className="space-y-6">
        <header className="flex flex-col items-center text-center">
          <img
            src="/icons/artha-emblem.webp"
            alt="Logo ARTHA"
            width={76}
            height={76}
            className="size-[76px] rounded-2xl shadow-[0_8px_20px_rgba(33,19,10,0.18)]"
          />
          <p className="font-brand mt-3 text-xl font-bold tracking-[0.06em] text-[#8C6223]">
            ARTHA
          </p>
          <p className="text-[11px] font-medium text-[#574C43]">
            Kelola Keuangan Pribadi
          </p>
          <h1 className="mt-4 text-[22px] font-bold tracking-[-0.02em] text-[#1F1915]">
            Selamat Datang
          </h1>
          <p className="mt-0.5 text-xs font-medium text-[#574C43]">
            Masuk untuk kelola keuanganmu
          </p>
        </header>

        <form noValidate onSubmit={handleLogin} className="space-y-3.5">
          <div>
            <label
              htmlFor="login-email-input"
              className="mb-1 block text-xs font-semibold text-[#574C43]"
            >
              Email
            </label>
            <input
              id="login-email-input"
              data-testid="login-email-input"
              type="email"
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
              }}
              className={`min-h-11 w-full rounded-xl border bg-[#FFFDF9] px-3.5 text-base font-medium text-[#1F1915] outline-none ${
                fieldErrors.email
                  ? "border-[#9E3329]"
                  : "border-[#E2D7C5] focus:border-[#8C6223]"
              }`}
            />
            {fieldErrors.email ? (
              <p className="mt-1 text-xs font-semibold text-[#9E3329]">
                {fieldErrors.email}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="login-password-input"
              className="mb-1 block text-xs font-semibold text-[#574C43]"
            >
              Kata Sandi
            </label>
            <div className="relative flex items-center">
              <input
                id="login-password-input"
                data-testid="login-password-input"
                type={showPass ? "text" : "password"}
                placeholder="Masukkan kata sandi"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                }}
                className={`min-h-11 w-full rounded-xl border bg-[#FFFDF9] px-3.5 pr-12 text-base font-medium text-[#1F1915] outline-none ${
                  fieldErrors.password
                    ? "border-[#9E3329]"
                    : "border-[#E2D7C5] focus:border-[#8C6223]"
                }`}
              />
              <button
                type="button"
                aria-label={showPass ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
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
            {fieldErrors.password ? (
              <p className="mt-1 text-xs font-semibold text-[#9E3329]">
                {fieldErrors.password}
              </p>
            ) : null}
            <div className="mt-1 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setVerifier("");
                  setNewPassword("");
                  setForgotError("");
                  setForgotOpen(true);
                }}
                className="min-h-11 px-1 text-xs font-semibold text-[#8C6223]"
              >
                Lupa Kata Sandi?
              </button>
            </div>
          </div>

          {errorMsg ? (
            <p
              role="alert"
              className="rounded-xl bg-[#F8EAE8] px-3 py-2 text-xs font-semibold text-[#9E3329]"
            >
              {errorMsg}
            </p>
          ) : null}

          <button
            type="submit"
            data-testid="login-submit-btn"
            disabled={loading}
            className="walnut-card min-h-12 w-full rounded-2xl text-sm font-bold text-[#FFFDF9] active:scale-[0.98] disabled:opacity-60"
          >
            {loading ? "Memeriksa..." : "Masuk"}
          </button>
        </form>

        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E2D7C5]" />
          <span className="text-xs font-medium text-[#75685C]">atau</span>
          <div className="h-px flex-1 bg-[#E2D7C5]" />
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            data-testid="login-google-btn"
            disabled={loading}
            onClick={handleGoogleLogin}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-2xl border border-[#C9A25D] bg-[#FFFDF9] px-4 text-sm font-bold text-[#1F1915] active:scale-[0.98]"
          >
            <svg className="size-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            Masuk dengan Google
          </button>

          <label
            data-testid="login-restore-btn"
            className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] px-4 text-xs font-bold text-[#574C43]"
          >
            <Upload className="size-4" strokeWidth={1.75} aria-hidden="true" />
            Pulihkan dari File Cadangan (.json)
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleRestoreJson}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      <footer className="pt-6 text-center text-xs font-medium text-[#574C43]">
        Belum punya akun?{" "}
        <button
          type="button"
          data-testid="goto-register-btn"
          onClick={onGotoRegister}
          className="min-h-11 px-1 font-bold text-[#8C6223]"
        >
          Daftar
        </button>
      </footer>

      <BottomSheet
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Kata Sandi Lokal"
        subtitle="Verifikasi menggunakan PIN 6 Digit atau Kode Pemulihan"
        testId="forgot-password-sheet"
      >
        <form noValidate onSubmit={handleResetPassword} className="space-y-4">
          <div>
            <label
              htmlFor="reset-verifier-input"
              className="mb-1 block text-xs font-semibold text-[#574C43]"
            >
              PIN 6 Digit atau Kode Pemulihan (8 huruf/angka)
            </label>
            <input
              id="reset-verifier-input"
              type="text"
              required
              placeholder="Contoh: 250826 atau A7K9M2P4"
              value={verifier}
              onChange={(e) => setVerifier(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3 text-base font-medium text-[#1F1915]"
            />
          </div>

          <div>
            <label
              htmlFor="reset-new-password"
              className="mb-1 block text-xs font-semibold text-[#574C43]"
            >
              Kata Sandi Baru (min. 8 karakter, huruf &amp; angka)
            </label>
            <input
              id="reset-new-password"
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3 text-base font-medium text-[#1F1915]"
            />
          </div>

          {forgotError ? (
            <p role="alert" className="rounded-xl bg-[#F8EAE8] px-3 py-2 text-xs font-semibold text-[#9E3329]">
              {forgotError}
            </p>
          ) : null}

          <button
            type="submit"
            className="walnut-card min-h-12 w-full rounded-2xl text-sm font-bold text-[#FFFDF9]"
          >
            Simpan Sandi Baru
          </button>
        </form>
      </BottomSheet>
    </main>
  );
}
