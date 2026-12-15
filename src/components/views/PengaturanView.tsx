"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, Upload, FileSpreadsheet, Smartphone } from "lucide-react";
import { db } from "@/db/dexie";
import {
  exportBackupPayload,
  exportTransactionsCsv,
  restoreFromBackup,
} from "@/services/backup.service";
import { arthaKeys, invalidateArthaQueries } from "@/lib/query";
import { toDateKey } from "@/utils/date";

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
    </div>
  );
}
