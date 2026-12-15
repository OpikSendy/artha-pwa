"use client";

export function RegisterWizardView({
  onBackToLogin,
}: {
  onBackToLogin: () => void;
  onSuccess: () => void;
}) {
  return (
    <main
      data-testid="register-view"
      className="safe-top safe-bottom mx-auto flex min-h-dvh max-w-[430px] flex-col items-center justify-center bg-[#F7F3EC] px-6 text-center"
    >
      <h1 className="text-[22px] font-bold text-[#1F1915]">Buat Akun Baru</h1>
      <p className="mt-1 text-xs font-medium text-[#574C43]">
        Wizard Daftar 3 Langkah lengkap dibangun di Milestone 7C.
      </p>
      <button
        type="button"
        onClick={onBackToLogin}
        className="mt-6 min-h-12 w-full rounded-2xl border border-[#C9A25D] bg-[#FFFDF9] text-sm font-bold text-[#1F1915]"
      >
        Kembali ke Halaman Masuk
      </button>
    </main>
  );
}
