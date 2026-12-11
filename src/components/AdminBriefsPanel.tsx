"use client";

import { useEffect, useState } from "react";
import { generateBriefPdfBytes } from "@/lib/brief-pdf";
import { buildBriefPdfFilename } from "@/lib/brief-validation";
import type { ProjectBriefRecord } from "@/types/brief";

interface AdminBriefsPanelProps {
  briefs: ProjectBriefRecord[];
  setupMissing: boolean;
  errorMessage?: string | null;
  deletingBriefId: number | null;
  onRequestDeleteBrief: (brief: ProjectBriefRecord) => void;
  onRefreshBriefs: () => Promise<void>;
}

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(date);
  } catch {
    return iso.slice(0, 10);
  }
}

function triggerPdfDownload(bytes: Uint8Array, filename: string) {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function formatBriefProjectType(type: ProjectBriefRecord["jenis_proyek"]): string {
  return type === "komersial" ? "Komersial" : "Residensial (Arsip)";
}

function EmailStatusBadge({
  status,
  method,
}: {
  status: ProjectBriefRecord["email_status"];
  method: ProjectBriefRecord["tujuan_kirim"];
}) {
  if (status === "sent") {
    return (
      <span className="inline-flex rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
        Email Terkirim
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span className="inline-flex rounded-md bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700">
        Email Gagal
      </span>
    );
  }
  return (
    <span className="inline-flex rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
      {method === "whatsapp" ? "Via WhatsApp" : "SMTP Nonaktif"}
    </span>
  );
}

export default function AdminBriefsPanel({
  briefs,
  setupMissing,
  errorMessage = null,
  deletingBriefId,
  onRequestDeleteBrief,
  onRefreshBriefs,
}: AdminBriefsPanelProps) {
  const [search, setSearch] = useState("");
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedBrief, setSelectedBrief] =
    useState<ProjectBriefRecord | null>(null);

  useEffect(() => {
    if (!selectedBrief) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setSelectedBrief(null);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedBrief]);

  async function handleDownload(brief: ProjectBriefRecord) {
    if (downloadingId === brief.id) return;
    setDownloadingId(brief.id);
    try {
      const bytes = await generateBriefPdfBytes(brief, {
        referenceCode: brief.reference_code,
        submittedAt: brief.created_at,
      });
      triggerPdfDownload(bytes, buildBriefPdfFilename(brief));
    } finally {
      setDownloadingId(null);
    }
  }

  async function handleRefresh() {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await onRefreshBriefs();
    } finally {
      setRefreshing(false);
    }
  }

  const normalizedSearch = search.trim().toLowerCase();
  const filteredBriefs = briefs.filter((brief) => {
    if (normalizedSearch) {
      const haystack = [
        brief.reference_code,
        brief.nama,
        brief.email,
        brief.telepon,
        brief.lokasi_proyek,
        brief.anggaran,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(normalizedSearch)) {
        return false;
      }
    }
    return true;
  });

  if (setupMissing) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-800">
          Setup Database Diperlukan
        </p>
        <h3 className="mt-1.5 text-lg font-semibold text-neutral-900">
          Tabel arsip brief proyek belum dibuat di Supabase
        </h3>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-600">
          Jalankan file <code>supabase-briefs-setup.sql</code> melalui{" "}
          <strong>Supabase Dashboard &rarr; SQL Editor</strong> untuk
          mengaktifkan penyimpanan arsip brief masuk dan tautan PDF online.
        </p>
        <button
          type="button"
          disabled={refreshing}
          onClick={handleRefresh}
          className="mt-5 rounded-lg bg-black px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
        >
          {refreshing ? "Memeriksa..." : "Coba Muat Ulang"}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Brief Klien Masuk</h2>
          <p className="text-sm text-neutral-500">
            Total {briefs.length} formulir informasi klien tersimpan.
          </p>
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={handleRefresh}
          className="rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-xs font-medium text-neutral-800 hover:bg-neutral-100 disabled:opacity-50 cursor-pointer"
        >
          {refreshing ? "Memuat..." : "Muat Ulang"}
        </button>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {errorMessage}
        </div>
      )}

      {briefs.length > 0 && (
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <div>
            <label
              htmlFor="admin-brief-search"
              className="mb-1 block text-xs font-medium text-neutral-600"
            >
              Cari Brief Klien
            </label>
            <div className="relative">
              <input
                id="admin-brief-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, email, telepon, lokasi proyek, atau kode ref..."
                className="min-h-[42px] w-full rounded-lg border border-neutral-300 bg-white py-2 pl-3.5 pr-9 text-sm text-neutral-900 placeholder:text-neutral-500 focus:border-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900/12"
              />
              {search.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Hapus pencarian brief"
                  className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-xs font-medium text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-neutral-200 bg-white shadow-sm">
        {briefs.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <h3 className="text-base font-semibold text-neutral-900">
              Belum ada brief klien masuk
            </h3>
            <p className="mt-1.5 text-sm text-neutral-500">
              Setiap formulir yang dikirim pengunjung melalui halaman{" "}
              <code>/brief</code> akan tersimpan otomatis di sini.
            </p>
          </div>
        ) : filteredBriefs.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <h3 className="text-base font-semibold text-neutral-900">
              Tidak ada brief yang cocok
            </h3>
            <button
              type="button"
              onClick={() => setSearch("")}
              className="mt-4 rounded-lg border border-neutral-300 px-4 py-2 text-xs font-medium text-neutral-800 hover:bg-neutral-100 cursor-pointer"
            >
              Reset Pencarian
            </button>
          </div>
        ) : (
          <>
            <div className="divide-y divide-neutral-200 md:hidden">
              {filteredBriefs.map((brief) => (
                <article key={brief.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-mono text-neutral-500">
                        {brief.reference_code} ·{" "}
                        {formatShortDate(brief.created_at)}
                      </p>
                      <h3 className="mt-0.5 break-words text-sm font-semibold text-neutral-900">
                        {brief.nama}
                      </h3>
                      <p className="break-words text-xs text-neutral-500">
                        {brief.telepon} · {brief.email}
                      </p>
                    </div>
                    <EmailStatusBadge
                      status={brief.email_status}
                      method={brief.tujuan_kirim}
                    />
                  </div>

                  <dl className="grid grid-cols-2 gap-3 rounded-xl border border-neutral-100 bg-neutral-50 p-3 text-xs">
                    <div>
                      <dt className="text-[11px] uppercase text-neutral-500">
                        Tipe
                      </dt>
                      <dd className="mt-0.5 font-medium text-neutral-900">
                        {formatBriefProjectType(brief.jenis_proyek)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] uppercase text-neutral-500">
                        Lokasi
                      </dt>
                      <dd className="mt-0.5 break-words font-medium text-neutral-900">
                        {brief.lokasi_proyek}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[11px] uppercase text-neutral-500">
                        Anggaran
                      </dt>
                      <dd className="mt-0.5 break-words font-medium text-neutral-900">
                        {brief.anggaran}
                      </dd>
                    </div>
                  </dl>

                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedBrief(brief)}
                      className="min-h-[38px] rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-100 cursor-pointer"
                    >
                      Lihat Detail
                    </button>
                    <button
                      type="button"
                      disabled={downloadingId === brief.id}
                      onClick={() => handleDownload(brief)}
                      className="min-h-[38px] rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
                    >
                      {downloadingId === brief.id
                        ? "Membuat PDF..."
                        : "Download PDF"}
                    </button>
                    <button
                      type="button"
                      disabled={deletingBriefId === brief.id}
                      onClick={() => onRequestDeleteBrief(brief)}
                      className="min-h-[38px] rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                    >
                      {deletingBriefId === brief.id ? "Menghapus..." : "Hapus"}
                    </button>
                  </div>
                </article>
              ))}
            </div>

            <div className="hidden overflow-x-auto rounded-2xl md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase text-neutral-500">
                  <tr>
                    <th className="px-3 py-3 lg:px-4">Klien</th>
                    <th className="px-3 py-3 whitespace-nowrap lg:px-4">
                      Jenis
                    </th>
                    <th className="px-3 py-3 lg:px-4">Lokasi &amp; Anggaran</th>
                    <th className="px-3 py-3 whitespace-nowrap lg:px-4">
                      Status
                    </th>
                    <th className="px-3 py-3 text-center lg:px-4">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {filteredBriefs.map((brief) => (
                    <tr key={brief.id} className="hover:bg-neutral-50">
                      <td className="px-3 py-3.5 lg:px-4">
                        <p className="font-mono text-[11px] text-neutral-500">
                          {brief.reference_code} ·{" "}
                          {formatShortDate(brief.created_at)}
                        </p>
                        <p className="font-medium text-neutral-900">
                          {brief.nama}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {brief.telepon} · {brief.email}
                        </p>
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap lg:px-4">
                        {formatBriefProjectType(brief.jenis_proyek)}
                      </td>
                      <td className="px-3 py-3.5 lg:px-4">
                        <p className="font-medium text-neutral-900">
                          {brief.lokasi_proyek}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {brief.luas_lahan} · {brief.anggaran}
                        </p>
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap lg:px-4">
                        <EmailStatusBadge
                          status={brief.email_status}
                          method={brief.tujuan_kirim}
                        />
                      </td>
                      <td className="px-3 py-3.5 text-center lg:px-4">
                        <div className="flex flex-col items-center justify-center gap-1.5 lg:inline-flex lg:flex-row lg:gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedBrief(brief)}
                            className="inline-flex min-w-[78px] items-center justify-center rounded-md border border-neutral-300 px-2.5 py-1 text-xs hover:bg-neutral-100 cursor-pointer lg:min-w-0"
                          >
                            Detail
                          </button>
                          <button
                            type="button"
                            disabled={downloadingId === brief.id}
                            onClick={() => handleDownload(brief)}
                            className="inline-flex min-w-[78px] items-center justify-center rounded-md bg-neutral-900 px-2.5 py-1 text-xs text-white hover:bg-neutral-800 disabled:opacity-50 cursor-pointer lg:min-w-0"
                          >
                            {downloadingId === brief.id ? "..." : "PDF"}
                          </button>
                          <button
                            type="button"
                            disabled={deletingBriefId === brief.id}
                            onClick={() => onRequestDeleteBrief(brief)}
                            className="inline-flex min-w-[78px] items-center justify-center rounded-md bg-red-600 px-2.5 py-1 text-xs text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer lg:min-w-0"
                          >
                            {deletingBriefId === brief.id ? "..." : "Hapus"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {selectedBrief && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="brief-detail-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedBrief(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/60 p-4 backdrop-blur-[2px]"
        >
          <div className="max-h-[calc(100dvh-2rem)] w-full max-w-2xl overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-start justify-between gap-4 border-b border-neutral-200 pb-4">
              <div>
                <p className="font-mono text-xs text-neutral-500">
                  {selectedBrief.reference_code} ·{" "}
                  {formatBriefProjectType(selectedBrief.jenis_proyek)}
                </p>
                <h3
                  id="brief-detail-title"
                  className="mt-1 text-lg font-semibold text-neutral-900"
                >
                  {selectedBrief.nama}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedBrief(null)}
                className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100 cursor-pointer"
              >
                Tutup
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm">
              <div className="grid gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-neutral-500">Telepon / Email</p>
                  <p className="font-medium text-neutral-900">
                    {selectedBrief.telepon}
                  </p>
                  <p className="text-xs text-neutral-700">
                    {selectedBrief.email}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-neutral-500">Alamat Klien</p>
                  <p className="text-xs leading-relaxed text-neutral-800">
                    {selectedBrief.alamat}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-neutral-500">Lokasi Proyek</p>
                  <p className="font-medium text-neutral-900">
                    {selectedBrief.lokasi_proyek}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-neutral-500">
                    Lahan &amp; Anggaran
                  </p>
                  <p className="font-medium text-neutral-900">
                    {selectedBrief.luas_lahan}
                    {selectedBrief.ukuran_lahan
                      ? ` (${selectedBrief.ukuran_lahan})`
                      : ""}
                  </p>
                  <p className="text-xs text-neutral-700">
                    {selectedBrief.anggaran}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <p className="text-xs font-semibold uppercase text-neutral-500">
                    Kapasitas Pengguna
                  </p>
                  <p className="mt-0.5 text-neutral-800">
                    Pengelola: {selectedBrief.kapasitas_pengelola || "-"} |
                    Non-Pengelola: {selectedBrief.kapasitas_non_pengelola || "-"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-neutral-500">
                    Gaya Arsitektur
                  </p>
                  <p className="mt-0.5 whitespace-pre-line text-neutral-800">
                    {selectedBrief.gaya_arsitektur}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-neutral-500">
                    Kebutuhan Ruang
                  </p>
                  <p className="mt-0.5 whitespace-pre-line text-neutral-800">
                    {selectedBrief.kebutuhan_ruang}
                  </p>
                </div>
                {selectedBrief.fasilitas && (
                  <div>
                    <p className="text-xs font-semibold uppercase text-neutral-500">
                      Fasilitas
                    </p>
                    <p className="mt-0.5 whitespace-pre-line text-neutral-800">
                      {selectedBrief.fasilitas}
                    </p>
                  </div>
                )}
                {(selectedBrief.target_market ||
                  selectedBrief.branding_bangunan ||
                  selectedBrief.kisaran_harga) && (
                  <div className="space-y-2 rounded-xl border border-neutral-200 p-3">
                    <p className="text-xs font-semibold uppercase text-neutral-500">
                      Target Market &amp; Branding
                    </p>
                    <p className="text-xs text-neutral-800">
                      <strong>Target Market:</strong>{" "}
                      {selectedBrief.target_market || "-"}
                    </p>
                    <p className="text-xs text-neutral-800">
                      <strong>Branding:</strong>{" "}
                      {selectedBrief.branding_bangunan || "-"}
                    </p>
                    <p className="text-xs text-neutral-800">
                      <strong>Kisaran Harga:</strong>{" "}
                      {selectedBrief.kisaran_harga || "-"}
                    </p>
                  </div>
                )}
                <div>
                  <p className="text-xs font-semibold uppercase text-neutral-500">
                    Harapan &amp; Catatan
                  </p>
                  <p className="mt-0.5 whitespace-pre-line text-neutral-800">
                    Nilai desain: {selectedBrief.nilai_desain}
                  </p>
                  {selectedBrief.aspek_khusus && (
                    <p className="mt-1 whitespace-pre-line text-neutral-800">
                      Aspek khusus: {selectedBrief.aspek_khusus}
                    </p>
                  )}
                  {selectedBrief.referensi_proyek && (
                    <p className="mt-1 whitespace-pre-line text-neutral-800">
                      Referensi: {selectedBrief.referensi_proyek}
                    </p>
                  )}
                  {selectedBrief.catatan_khusus && (
                    <p className="mt-1 whitespace-pre-line text-neutral-800">
                      Catatan: {selectedBrief.catatan_khusus}
                    </p>
                  )}
                </div>
                {selectedBrief.signature_data_url && (
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase text-neutral-500">
                      Tanda Tangan Klien
                    </p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={selectedBrief.signature_data_url}
                      alt={`Tanda tangan ${selectedBrief.nama}`}
                      className="h-24 rounded-lg border border-neutral-200 bg-white p-2 object-contain"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-2.5 border-t border-neutral-200 pt-4">
              <button
                type="button"
                disabled={downloadingId === selectedBrief.id}
                onClick={() => handleDownload(selectedBrief)}
                className="rounded-lg bg-neutral-900 px-4 py-2 text-xs font-medium text-white hover:bg-neutral-800 cursor-pointer"
              >
                {downloadingId === selectedBrief.id
                  ? "Membuat PDF..."
                  : "Download PDF"}
              </button>
              <button
                type="button"
                onClick={() => setSelectedBrief(null)}
                className="rounded-lg border border-neutral-300 px-4 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-100 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
