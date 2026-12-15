"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Download,
  Upload,
  FileSpreadsheet,
  Smartphone,
  Lock,
  Pencil,
} from "lucide-react";
import { db } from "@/db/dexie";
import { lockSession, updateProfile } from "@/services/auth.service";
import {
  exportBackupPayload,
  exportTransactionsCsv,
  restoreFromBackup,
} from "@/services/backup.service";
import { arthaKeys, invalidateArthaQueries } from "@/lib/query";
import { formatRupiah, parseRupiahInput } from "@/utils/currency";
import { toDateKey } from "@/utils/date";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { refreshArthaAuth } from "@/components/navigation/AppShell";

function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function PengaturanView() {
  const [statusMsg, setStatusMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editCycleDay, setEditCycleDay] = useState<1 | 25 | 28>(1);
  const [editTarget, setEditTarget] = useState(0);

  const { data: profile } = useQuery({
    queryKey: [...arthaKeys.authState, "profile"],
    queryFn: async () => (await db.profiles.toCollection().first()) ?? null,
  });

  const { data: lastBackupSetting } = useQuery({
    queryKey: [...arthaKeys.settings, "lastBackupAt"],
    queryFn: async () => (await db.settings.get("lastBackupAt")) ?? null,
  });

  const lastBackupText = lastBackupSetting?.value
    ? new Date(lastBackupSetting.value).toLocaleString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Belum pernah dicadangkan";

  function openEditProfile() {
    if (!profile) return;
    setEditName(profile.fullName);
    setEditCycleDay(profile.cycleStartDay);
    setEditTarget(profile.monthlyTargetRemaining ?? 0);
    setEditOpen(true);
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!editName.trim()) return;
    await updateProfile({
      fullName: editName,
      cycleStartDay: editCycleDay,
      monthlyTargetRemaining: editTarget > 0 ? editTarget : null,
    });
    await invalidateArthaQueries();
    setEditOpen(false);
    setStatusMsg({ type: "ok", text: "Profil dan siklus bulanan diperbarui." });
  }

  async function handleLockApp() {
    await lockSession();
    refreshArthaAuth();
  }

  async function handleExportJson() {
    setStatusMsg(null);
    try {
      const payload = await exportBackupPayload();
      await invalidateArthaQueries();
      const dateTag = toDateKey(new Date());
      triggerDownload(
        JSON.stringify(payload, null, 2),
        `artha-backup-${dateTag}.json`,
        "application/json"
      );
      setStatusMsg({
        type: "ok",
        text: "File cadangan JSON berhasil disiapkan. Simpan ke aplikasi Files iPhone.",
      });
    } catch {
      setStatusMsg({
        type: "err",
        text: "Gagal membuat file cadangan.",
      });
    }
  }

  async function handleImportJson(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setStatusMsg(null);

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const counts = await restoreFromBackup(parsed);
      await invalidateArthaQueries();
      refreshArthaAuth();
      setStatusMsg({
        type: "ok",
        text: `Data dipulihkan: ${counts.pockets} dompet/kantong, ${counts.transactions} transaksi, ${counts.debts} catatan utang/piutang.`,
      });
    } catch (err) {
      setStatusMsg({
        type: "err",
        text:
          err instanceof Error
            ? err.message
            : "File cadangan tidak dapat dibaca.",
      });
    }
  }

  async function handleExportCsv() {
    setStatusMsg(null);
    try {
      const csv = await exportTransactionsCsv();
      const dateTag = toDateKey(new Date());
      triggerDownload(csv, `artha-transaksi-${dateTag}.csv`, "text/csv;charset=utf-8");
      setStatusMsg({
        type: "ok",
        text: "Rekap CSV siap dibuka di Apple Numbers atau Excel.",
      });
    } catch {
      setStatusMsg({
        type: "err",
        text: "Gagal mengekspor laporan CSV.",
      });
    }
  }

  const initials = profile?.fullName
    ? profile.fullName
        .split(" ")
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? "")
        .join("")
    : "AR";

  return (
    <div className="space-y-5 pt-2">
      <header>
        <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#1F1915]">
          Akun &amp; Data
        </h1>
        <p className="text-xs font-medium text-[#574C43]">
          Seluruh catatan tersimpan pribadi di iPhone Anda
        </p>
      </header>

      {profile ? (
        <section
          data-testid="profile-summary-card"
          className="space-y-3 rounded-2xl border border-[#C9A25D]/70 bg-[#FFFDF9] p-4 shadow-sm"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#3B2516] text-sm font-bold text-[#E7C37A]">
                {initials}
              </span>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-bold text-[#1F1915]">
                  {profile.fullName}
                </h2>
                <p className="truncate text-xs font-medium text-[#574C43]">
                  {profile.email}
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Edit profil"
              onClick={openEditProfile}
              className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-[#E2D7C5] text-[#574C43]"
            >
              <Pencil className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 border-t border-[#E2D7C5] pt-3 text-xs">
            <div>
              <p className="font-medium text-[#75685C]">Siklus Bulanan</p>
              <p className="font-bold text-[#1F1915] tabular-nums">
                Mulai Tgl {profile.cycleStartDay}
              </p>
            </div>
            <div>
              <p className="font-medium text-[#75685C]">Target Sisa</p>
              <p className="font-bold text-[#1F1915] tabular-nums">
                {profile.monthlyTargetRemaining
                  ? formatRupiah(profile.monthlyTargetRemaining)
                  : "Belum diatur"}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-[#F7F3EC] px-3 py-2 text-xs">
            <span className="font-medium text-[#574C43]">Kode Pemulihan</span>
            <span className="font-bold tracking-wider text-[#8C6223] tabular-nums">
              {profile.recoveryCode}
            </span>
          </div>

          <button
            type="button"
            data-testid="lock-app-btn"
            onClick={handleLockApp}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#E2D7C5] bg-[#F7F3EC] text-xs font-bold text-[#574C43] active:scale-[0.98]"
          >
            <Lock className="size-3.5" strokeWidth={1.85} aria-hidden="true" />
            Kunci Aplikasi
          </button>
        </section>
      ) : null}

      {statusMsg ? (
        <p
          role="status"
          className={`rounded-2xl border px-4 py-3 text-xs font-semibold ${
            statusMsg.type === "ok"
              ? "border-[#1E6B43]/30 bg-[#E6F2EB] text-[#1E6B43]"
              : "border-[#9E3329]/30 bg-[#F8EAE8] text-[#9E3329]"
          }`}
        >
          {statusMsg.text}
        </p>
      ) : null}

      <section className="space-y-3 rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-4">
        <div>
          <h2 className="text-sm font-bold text-[#1F1915]">Cadangan Data</h2>
          <p className="mt-0.5 text-xs font-medium text-[#574C43]">
            Terakhir dicadangkan:{" "}
            <span className="font-semibold text-[#1F1915] tabular-nums">
              {lastBackupText}
            </span>
          </p>
        </div>

        <button
          type="button"
          data-testid="export-json-btn"
          onClick={handleExportJson}
          className="walnut-card inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl px-4 text-sm font-bold text-[#FFFDF9] active:scale-[0.98]"
        >
          <Download className="size-4" strokeWidth={1.75} aria-hidden="true" />
          Simpan Cadangan ke iPhone (.json)
        </button>

        <label className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#C9A25D] bg-[#F3EAD8]/50 px-4 text-sm font-bold text-[#574C43]">
          <Upload className="size-4" strokeWidth={1.75} aria-hidden="true" />
          Pulihkan dari File Cadangan
          <input
            type="file"
            data-testid="import-json-input"
            accept=".json,application/json"
            onChange={handleImportJson}
            className="sr-only"
          />
        </label>
      </section>

      <section className="space-y-3 rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-4">
        <div>
          <h2 className="text-sm font-bold text-[#1F1915]">Ekspor Laporan</h2>
          <p className="mt-0.5 text-xs font-medium text-[#574C43]">
            Unduh daftar transaksi untuk dibuka di Apple Numbers atau Excel
          </p>
        </div>

        <button
          type="button"
          data-testid="export-csv-btn"
          onClick={handleExportCsv}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-[#E2D7C5] bg-[#F7F3EC] px-4 text-sm font-bold text-[#1F1915] active:scale-[0.98]"
        >
          <FileSpreadsheet className="size-4" strokeWidth={1.75} aria-hidden="true" />
          Unduh Rekap Transaksi (.csv)
        </button>
      </section>

      <section className="space-y-2.5 rounded-2xl border border-[#E2D7C5] bg-[#FFFDF9] p-4">
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-xl bg-[#EFE8DC] text-[#574C43]">
            <Smartphone className="size-4" strokeWidth={1.65} aria-hidden="true" />
          </span>
          <h2 className="text-sm font-bold text-[#1F1915]">
            Pasang ke Home Screen iPhone
          </h2>
        </div>
        <ol className="list-inside list-decimal space-y-1.5 text-xs font-medium text-[#574C43]">
          <li>Buka alamat aplikasi ini lewat Safari di iPhone X Anda.</li>
          <li>Ketuk tombol Share (ikon kotak dengan panah ke atas) di bawah layar.</li>
          <li>Pilih Add to Home Screen lalu ketuk Add.</li>
        </ol>
      </section>

      <BottomSheet
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Profil & Siklus"
        subtitle="Sesuaikan nama dan siklus gajian bulanan"
        testId="edit-profile-sheet"
      >
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label
              htmlFor="edit-profile-name"
              className="mb-1 block text-xs font-semibold text-[#574C43]"
            >
              Nama Lengkap
            </label>
            <input
              id="edit-profile-name"
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3 text-base font-medium text-[#1F1915]"
            />
          </div>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-[#574C43]">
              Tanggal Mulai Bulanan
            </p>
            <div className="grid grid-cols-3 gap-2">
              {([1, 25, 28] as const).map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => setEditCycleDay(day)}
                  className={`min-h-11 rounded-full border text-xs font-bold tabular-nums ${
                    editCycleDay === day
                      ? "border-[#8C6223] bg-[#8C6223] text-[#FFFDF9]"
                      : "border-[#E2D7C5] bg-[#FFFDF9] text-[#574C43]"
                  }`}
                >
                  Tgl {day}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="edit-profile-target"
              className="mb-1 block text-xs font-semibold text-[#574C43]"
            >
              Target Sisa Bulanan
            </label>
            <input
              id="edit-profile-target"
              type="text"
              inputMode="numeric"
              value={editTarget > 0 ? editTarget.toLocaleString("id-ID") : ""}
              onChange={(e) => setEditTarget(parseRupiahInput(e.target.value))}
              className="min-h-11 w-full rounded-xl border border-[#E2D7C5] bg-[#FFFDF9] px-3 text-base font-semibold text-[#1F1915]"
            />
          </div>

          <button
            type="submit"
            className="walnut-card min-h-12 w-full rounded-2xl text-sm font-bold text-[#FFFDF9]"
          >
            Simpan Perubahan
          </button>
        </form>
      </BottomSheet>
    </div>
  );
}
