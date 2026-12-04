"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  KATEGORI_OPTIONS,
  formatKategoriLabel,
  type PortofolioMedia,
  type PortofolioWithMedias,
} from "@/types/portofolio";

interface AdminDashboardProps {
  initialProjects: PortofolioWithMedias[];
  userEmail: string;
}

interface FormState {
  nama_portofolio: string;
  deskripsi_portofolio: string;
  tahun_bangunan: string;
  tipe_bangunan: string;
  luas_bangunan: string;
  lokasi_bangunan: string;
  kategori_bangunan: string;
  foto_bangunan: string;
}

const EMPTY_FORM: FormState = {
  nama_portofolio: "",
  deskripsi_portofolio: "",
  tahun_bangunan: String(new Date().getFullYear()),
  tipe_bangunan: "",
  luas_bangunan: "",
  lokasi_bangunan: "",
  kategori_bangunan: "architecture",
  foto_bangunan: "",
};

const STORAGE_BUCKET = "portofolio";

function extractStoragePath(publicUrl: string): string | null {
  const marker = `/storage/v1/object/public/${STORAGE_BUCKET}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return publicUrl.slice(idx + marker.length);
}

export default function AdminDashboard({
  initialProjects,
  userEmail,
}: AdminDashboardProps) {
  const router = useRouter();
  const [projects, setProjects] =
    useState<PortofolioWithMedias[]>(initialProjects);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [existingMedias, setExistingMedias] = useState<PortofolioMedia[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function refreshProjects() {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("portofolios")
      .select("*, portofolio_medias(*)")
      .order("created_at", { ascending: false });

    if (!error && data) {
      setProjects(data as PortofolioWithMedias[]);
    }
    router.refresh();
  }

  async function uploadImage(file: File, folder: string): Promise<string> {
    const supabase = createClient();
    const ext = file.name.split(".").pop() || "jpg";
    const safeName = `${folder}/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}.${ext}`;

    const { error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(safeName, file, { upsert: false });

    if (error) {
      throw new Error(`Gagal upload ${file.name}: ${error.message}`);
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(safeName);

    return publicUrl;
  }

  function openCreateForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setCoverFile(null);
    setGalleryFiles([]);
    setExistingMedias([]);
    setErrorMessage("");
    setStatusMessage("");
    setFormOpen(true);
  }

  function openEditForm(project: PortofolioWithMedias) {
    setEditingId(project.id);
    setForm({
      nama_portofolio: project.nama_portofolio,
      deskripsi_portofolio: project.deskripsi_portofolio,
      tahun_bangunan: project.tahun_bangunan,
      tipe_bangunan: project.tipe_bangunan,
      luas_bangunan: project.luas_bangunan,
      lokasi_bangunan: project.lokasi_bangunan,
      kategori_bangunan: project.kategori_bangunan,
      foto_bangunan: project.foto_bangunan,
    });
    setCoverFile(null);
    setGalleryFiles([]);
    setExistingMedias(project.portofolio_medias ?? []);
    setErrorMessage("");
    setStatusMessage("");
    setFormOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage("");
    setStatusMessage("");

    try {
      const supabase = createClient();
      let coverUrl = form.foto_bangunan.trim();

      if (coverFile) {
        coverUrl = await uploadImage(coverFile, "covers");
      }

      if (!coverUrl) {
        throw new Error("Foto utama proyek wajib diupload atau diisi URL.");
      }

      let projectId = editingId;

      if (editingId === null) {
        const { data: inserted, error: insertError } = await supabase
          .from("portofolios")
          .insert({
            ...form,
            foto_bangunan: coverUrl,
          })
          .select("id")
          .single();

        if (insertError || !inserted) {
          throw new Error(
            insertError?.message || "Gagal menambahkan portofolio."
          );
        }
        projectId = inserted.id;
      } else {
        const { error: updateError } = await supabase
          .from("portofolios")
          .update({
            ...form,
            foto_bangunan: coverUrl,
            updated_at: new Date().toISOString(),
          })
          .eq("id", editingId);

        if (updateError) {
          throw new Error(updateError.message);
        }
      }

      if (projectId && galleryFiles.length > 0) {
        const uploadedUrls = await Promise.all(
          galleryFiles.map((file) => uploadImage(file, "gallery"))
        );

        const mediaRows = uploadedUrls.map((url) => ({
          id_portofolios: projectId,
          media: url,
        }));

        const { error: mediaError } = await supabase
          .from("portofolio_medias")
          .insert(mediaRows);

        if (mediaError) {
          throw new Error(
            `Proyek tersimpan, namun gagal simpan galeri: ${mediaError.message}`
          );
        }
      }

      await refreshProjects();
      setFormOpen(false);
      setStatusMessage(
        editingId === null
          ? "Proyek berhasil ditambahkan."
          : "Proyek berhasil diperbarui."
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteMedia(media: PortofolioMedia) {
    if (!confirm("Hapus foto galeri ini?")) return;
    setErrorMessage("");

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("portofolio_medias")
        .delete()
        .eq("id", media.id);

      if (error) throw new Error(error.message);

      const path = extractStoragePath(media.media);
      if (path) {
        await supabase.storage.from(STORAGE_BUCKET).remove([path]);
      }

      setExistingMedias((prev) => prev.filter((item) => item.id !== media.id));
      await refreshProjects();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Gagal menghapus foto galeri."
      );
    }
  }

  async function handleDeleteProject(project: PortofolioWithMedias) {
    if (!confirm(`Hapus proyek "${project.nama_portofolio}"?`)) return;
    setErrorMessage("");
    setStatusMessage("");

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("portofolios")
        .delete()
        .eq("id", project.id);

      if (error) throw new Error(error.message);

      const pathsToRemove = [
        extractStoragePath(project.foto_bangunan),
        ...(project.portofolio_medias ?? []).map((m) =>
          extractStoragePath(m.media)
        ),
      ].filter((p): p is string => Boolean(p));

      if (pathsToRemove.length > 0) {
        await supabase.storage.from(STORAGE_BUCKET).remove(pathsToRemove);
      }

      await refreshProjects();
      setStatusMessage("Proyek berhasil dihapus.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Gagal menghapus proyek."
      );
    }
  }

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-xl font-semibold">Admin Dashboard</h1>
            <p className="text-xs text-neutral-500">Login sebagai {userEmail}</p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-100"
            >
              Lihat Website
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm text-white hover:bg-neutral-700 cursor-pointer"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Daftar Portofolio</h2>
            <p className="text-sm text-neutral-500">
              Total {projects.length} proyek tersimpan di Supabase.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateForm}
            className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 cursor-pointer"
          >
            + Tambah Proyek
          </button>
        </div>

        {statusMessage && (
          <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {statusMessage}
          </div>
        )}

        {errorMessage && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {errorMessage}
          </div>
        )}

        {formOpen && (
          <div className="mb-8 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold">
                {editingId === null ? "Tambah Proyek Baru" : "Edit Proyek"}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="text-sm text-neutral-500 hover:text-black cursor-pointer"
              >
                Tutup
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Nama Portofolio
                  </label>
                  <input
                    type="text"
                    required
                    value={form.nama_portofolio}
                    onChange={(e) =>
                      setForm({ ...form, nama_portofolio: e.target.value })
                    }
                    placeholder="Rumah Subsidi Pemerintah"
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Kategori Bangunan
                  </label>
                  <select
                    value={form.kategori_bangunan}
                    onChange={(e) =>
                      setForm({ ...form, kategori_bangunan: e.target.value })
                    }
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  >
                    {KATEGORI_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Tahun Bangunan
                  </label>
                  <input
                    type="text"
                    required
                    value={form.tahun_bangunan}
                    onChange={(e) =>
                      setForm({ ...form, tahun_bangunan: e.target.value })
                    }
                    placeholder="2025"
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Tipe Bangunan
                  </label>
                  <input
                    type="text"
                    required
                    value={form.tipe_bangunan}
                    onChange={(e) =>
                      setForm({ ...form, tipe_bangunan: e.target.value })
                    }
                    placeholder="House / Villa / Pavilion"
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Luas Bangunan
                  </label>
                  <input
                    type="text"
                    required
                    value={form.luas_bangunan}
                    onChange={(e) =>
                      setForm({ ...form, luas_bangunan: e.target.value })
                    }
                    placeholder="600 m2"
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Lokasi Bangunan
                  </label>
                  <input
                    type="text"
                    required
                    value={form.lokasi_bangunan}
                    onChange={(e) =>
                      setForm({ ...form, lokasi_bangunan: e.target.value })
                    }
                    placeholder="Bali, Indonesia"
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Deskripsi Portofolio
                </label>
                <textarea
                  rows={4}
                  required
                  value={form.deskripsi_portofolio}
                  onChange={(e) =>
                    setForm({ ...form, deskripsi_portofolio: e.target.value })
                  }
                  placeholder="Ceritakan konsep arsitektur, material, dan detail proyek..."
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Upload Foto Utama
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      setCoverFile(e.target.files?.[0] ?? null)
                    }
                    className="block w-full text-sm text-neutral-600 file:mr-3 file:rounded-lg file:border-0 file:bg-neutral-100 file:px-3 file:py-2 file:text-sm file:font-medium hover:file:bg-neutral-200"
                  />
                  <input
                    type="url"
                    value={form.foto_bangunan}
                    onChange={(e) =>
                      setForm({ ...form, foto_bangunan: e.target.value })
                    }
                    placeholder="Atau tempel URL foto utama (opsional jika upload file)"
                    className="mt-2 w-full rounded-lg border border-neutral-300 px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Upload Foto Galeri (bisa pilih lebih dari 1)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) =>
                      setGalleryFiles(Array.from(e.target.files ?? []))
                    }
                    className="block w-full text-sm text-neutral-600 file:mr-3 file:rounded-lg file:border-0 file:bg-neutral-100 file:px-3 file:py-2 file:text-sm file:font-medium hover:file:bg-neutral-200"
                  />
                  {galleryFiles.length > 0 && (
                    <p className="mt-2 text-xs text-neutral-500">
                      {galleryFiles.length} file galeri siap diupload.
                    </p>
                  )}
                </div>
              </div>

              {existingMedias.length > 0 && (
                <div>
                  <p className="mb-2 text-sm font-medium">
                    Foto Galeri Saat Ini
                  </p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {existingMedias.map((media) => (
                      <div
                        key={media.id}
                        className="group relative overflow-hidden rounded-lg border border-neutral-200"
                      >
                        <img
                          src={media.media}
                          alt="Gallery"
                          className="h-24 w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleDeleteMedia(media)}
                          className="absolute right-1 top-1 rounded bg-red-600 px-2 py-0.5 text-xs text-white opacity-90 hover:opacity-100 cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-lg border border-neutral-300 px-4 py-2 text-sm hover:bg-neutral-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-black px-5 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
                >
                  {submitting
                    ? "Menyimpan..."
                    : editingId === null
                    ? "Simpan Proyek"
                    : "Update Proyek"}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
          {projects.length === 0 ? (
            <div className="p-12 text-center text-sm text-neutral-500">
              Belum ada proyek. Klik <strong>+ Tambah Proyek</strong> untuk
              mulai mengisi portofolio.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase text-neutral-500">
                  <tr>
                    <th className="px-4 py-3">Proyek</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3">Tahun</th>
                    <th className="px-4 py-3">Lokasi</th>
                    <th className="px-4 py-3">Galeri</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {projects.map((project) => (
                    <tr key={project.id} className="hover:bg-neutral-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={project.foto_bangunan}
                            alt={project.nama_portofolio}
                            className="h-12 w-16 rounded-md object-cover bg-neutral-100"
                          />
                          <div>
                            <p className="font-medium text-neutral-900">
                              {project.nama_portofolio}
                            </p>
                            <p className="text-xs text-neutral-500">
                              {project.tipe_bangunan} · {project.luas_bangunan}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {formatKategoriLabel(project.kategori_bangunan)}
                      </td>
                      <td className="px-4 py-3">{project.tahun_bangunan}</td>
                      <td className="px-4 py-3">{project.lokasi_bangunan}</td>
                      <td className="px-4 py-3">
                        {project.portofolio_medias?.length ?? 0} foto
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/projects/${project.id}`}
                            className="rounded-md border border-neutral-300 px-2.5 py-1 text-xs hover:bg-neutral-100"
                          >
                            Lihat
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEditForm(project)}
                            className="rounded-md border border-neutral-300 px-2.5 py-1 text-xs hover:bg-neutral-100 cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(project)}
                            className="rounded-md bg-red-600 px-2.5 py-1 text-xs text-white hover:bg-red-700 cursor-pointer"
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
