import { KATEGORI_OPTIONS } from "@/types/portofolio";

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export interface ProjectFormInput {
  nama_portofolio: string;
  deskripsi_portofolio: string;
  tahun_bangunan: string;
  tipe_bangunan: string;
  luas_bangunan: string;
  lokasi_bangunan: string;
  kategori_bangunan: string;
  foto_bangunan: string;
}

export type ProjectFieldErrors = Partial<
  Record<keyof ProjectFormInput | "cover" | "gallery", string>
>;

export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

const ALLOWED_IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "avif"];

export function validateImageFile(file: File): string | null {
  const mime = file.type.trim().toLowerCase();
  const ext = file.name.includes(".")
    ? file.name.split(".").pop()?.toLowerCase() ?? ""
    : "";
  const isValidMime = ALLOWED_IMAGE_MIME_TYPES.includes(
    mime as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
  );
  // Some OS/browser combinations omit file.type on local AVIF/WebP files; allow matching extensions only when MIME is empty.
  const isValidEmptyMimeFallback =
    mime === "" && ALLOWED_IMAGE_EXTENSIONS.includes(ext);

  if (!isValidMime && !isValidEmptyMimeFallback) {
    return `File "${file.name}" harus berupa gambar JPG, PNG, WebP, atau AVIF.`;
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return `Ukuran file "${file.name}" (${mb} MB) melebihi batas maksimum 5 MB.`;
  }

  return null;
}

export function validateProjectForm(
  form: ProjectFormInput,
  hasCoverFile: boolean
): {
  cleaned: ProjectFormInput;
  errors: ProjectFieldErrors;
} {
  const cleaned: ProjectFormInput = {
    nama_portofolio: form.nama_portofolio.trim(),
    deskripsi_portofolio: form.deskripsi_portofolio.trim(),
    tahun_bangunan: form.tahun_bangunan.trim(),
    tipe_bangunan: form.tipe_bangunan.trim(),
    luas_bangunan: form.luas_bangunan.trim(),
    lokasi_bangunan: form.lokasi_bangunan.trim(),
    kategori_bangunan: form.kategori_bangunan.trim().toLowerCase(),
    foto_bangunan: form.foto_bangunan.trim(),
  };

  const errors: ProjectFieldErrors = {};

  if (!cleaned.nama_portofolio) {
    errors.nama_portofolio = "Nama proyek / karya wajib diisi.";
  } else if (cleaned.nama_portofolio.length > 120) {
    errors.nama_portofolio = "Nama proyek / karya maksimal 120 karakter.";
  }

  const validCategory = KATEGORI_OPTIONS.some(
    (opt) => opt.value === cleaned.kategori_bangunan
  );
  if (!validCategory) {
    errors.kategori_bangunan = "Pilih kategori karya yang valid.";
  }

  const maxYear = new Date().getFullYear() + 5;
  if (!/^\d{4}$/.test(cleaned.tahun_bangunan)) {
    errors.tahun_bangunan = "Tahun harus berupa 4 digit angka (contoh: 2026).";
  } else {
    const yearNum = Number(cleaned.tahun_bangunan);
    if (yearNum < 1900 || yearNum > maxYear) {
      errors.tahun_bangunan = `Tahun harus antara 1900 dan ${maxYear}.`;
    }
  }

  if (!cleaned.tipe_bangunan) {
    errors.tipe_bangunan = "Tipologi / jenis karya wajib dipilih.";
  } else if (cleaned.tipe_bangunan.length > 80) {
    errors.tipe_bangunan = "Tipologi / jenis karya maksimal 80 karakter.";
  }

  if (!cleaned.luas_bangunan) {
    errors.luas_bangunan = "Ukuran / dimensi / media wajib diisi.";
  } else if (cleaned.luas_bangunan.length > 60) {
    errors.luas_bangunan = "Ukuran / dimensi / media maksimal 60 karakter.";
  }

  if (!cleaned.lokasi_bangunan) {
    errors.lokasi_bangunan = "Lokasi / konteks wajib diisi.";
  } else if (cleaned.lokasi_bangunan.length > 120) {
    errors.lokasi_bangunan = "Lokasi / konteks maksimal 120 karakter.";
  }

  if (!cleaned.deskripsi_portofolio) {
    errors.deskripsi_portofolio = "Deskripsi karya wajib diisi.";
  } else if (cleaned.deskripsi_portofolio.length > 5000) {
    errors.deskripsi_portofolio = "Deskripsi karya maksimal 5000 karakter.";
  }

  if (!hasCoverFile) {
    if (!cleaned.foto_bangunan) {
      errors.cover = "Upload foto utama atau tempel URL foto utama yang valid.";
    } else if (!isValidHttpUrl(cleaned.foto_bangunan)) {
      errors.cover =
        "URL foto utama harus diawali dengan http:// atau https://.";
    }
  }

  return { cleaned, errors };
}

export function normalizeKategoriFilter(raw?: string): string {
  if (!raw) return "";
  const normalized = raw.trim().toLowerCase();
  const found = KATEGORI_OPTIONS.find((opt) => opt.value === normalized);
  return found ? found.value : "";
}
