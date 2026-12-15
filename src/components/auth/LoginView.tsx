"use client";

export function LoginView({
  onGotoRegister,
}: {
  onGotoRegister: () => void;
  onSuccess: () => void;
}) {
  return (
    <main
      data-testid="login-view"
      className="safe-top safe-bottom mx-auto flex min-h-dvh max-w-[430px] flex-col items-center justify-center bg-[#F7F3EC] px-6 text-center"
    >
      <img
        src="/icons/artha-emblem.webp"
        alt="Logo ARTHA"
        width={76}
        height={76}
        className="size-[76px] rounded-2xl shadow-md"
      />
      <h1 className="mt-4 text-[22px] font-bold text-[#1F1915]">Selamat Datang</h1>
      <p className="mt-1 text-xs font-medium text-[#574C43]">
        Halaman Masuk lengkap (Email, Google GIS &amp; Restore JSON) dibangun di Milestone 7C.
      </p>
      <button
        type="button"
        data-testid="goto-register-btn"
        onClick={onGotoRegister}
        className="walnut-card mt-6 min-h-12 w-full rounded-2xl text-sm font-bold text-[#FFFDF9]"
      >
        Daftar Akun Baru
      </button>
    </main>
  );
}
