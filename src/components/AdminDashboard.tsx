"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import AdminBriefsPanel from "@/components/AdminBriefsPanel";
import {
  AdminConfirmModal,
  AdminToastStack,
  type AdminToastItem,
  type ConfirmDialogConfig,
} from "@/components/AdminOverlays";
import SearchableSelect from "@/components/SearchableSelect";
import WikanMark from "@/components/WikanMark";
import {
  isValidHttpUrl,
  validateImageFile,
  validateProjectForm,
  type ProjectFieldErrors,
  type ProjectFormInput,
} from "@/lib/portofolio-validation";
import { createClient } from "@/lib/supabase/client";
import type { ProjectBriefRecord } from "@/types/brief";
import {
  KATEGORI_OPTIONS,
  TYPOLOGY_OPTIONS_BY_CATEGORY,
  formatKategoriLabel,
  getCategoryFieldConfig,
  getTypologyOptions,
  type PortofolioMedia,
  type PortofolioWithMedias,
} from "@/types/portofolio";

interface QueuedGalleryItem {
  file: File;
  previewUrl: string;
}

type PendingAdminAction =
  | {
      type: "save";
      cleaned: ProjectFormInput;
      isCreate: boolean;
      mediaSummary: string;
      previewImageUrl?: string;
    }
  | { type: "delete_project"; project: PortofolioWithMedias }
  | { type: "delete_brief"; brief: ProjectBriefRecord }
  | { type: "delete_media"; media: PortofolioMedia }
  | { type: "logout" };

interface AdminDashboardProps {
  initialProjects: PortofolioWithMedias[];
  initialBriefs?: ProjectBriefRecord[];
  briefsSetupMissing?: boolean;
  briefsInitialError?: string | null;
  userEmail: string;
  initialError?: string | null;
}

const EMPTY_FORM: ProjectFormInput = {
  nama_portofolio: "",
  deskripsi_portofolio: "",
  tahun_bangunan: String(new Date().getFullYear()),
  tipe_bangunan: "",
  luas_bangunan: "",
  lokasi_bangunan: "",
  kategori_bangunan: "",
  foto_bangunan: "",
};

const STORAGE_BUCKET = "portofolio";
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

function buildPaginationItems(
  currentPage: number,
  totalPages: number
): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }

  const items: Array<number | "ellipsis"> = [1];
  const windowStart = Math.max(2, currentPage - 1);
  const windowEnd = Math.min(totalPages - 1, currentPage + 1);

  if (windowStart > 2) {
    items.push("ellipsis");
  }

  for (let page = windowStart; page <= windowEnd; page++) {
    items.push(page);
  }

  if (windowEnd < totalPages - 1) {
    items.push("ellipsis");
  }

  items.push(totalPages);
  return items;
}

function extractStoragePath(publicUrl: string): string | null {
  const marker = `/storage/v1/object/public/${STORAGE_BUCKET}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  const rawPath = publicUrl.slice(idx + marker.length).split(/[?#]/)[0];
  if (!rawPath) return null;
  try {
    return decodeURIComponent(rawPath);
  } catch {
    return rawPath;
  }
}

const MIME_EXTENSION_MAP: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

async function uploadImageToStorage(
  file: File,
  folder: string
): Promise<string> {
  const supabase = createClient();
  const normalizedMime = file.type.trim().toLowerCase();
  const extFromName = file.name.includes(".")
    ? file.name.split(".").pop()?.toLowerCase()
    : undefined;
  const ext = MIME_EXTENSION_MAP[normalizedMime] ?? extFromName ?? "jpg";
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

export default function AdminDashboard({
  initialProjects,
  initialBriefs = [],
  briefsSetupMissing: initialBriefsSetupMissing = false,
  briefsInitialError = null,
  userEmail,
  initialError = null,
}: AdminDashboardProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"projects" | "briefs">("projects");
  const [projects, setProjects] =
    useState<PortofolioWithMedias[]>(initialProjects);
  const [briefs, setBriefs] = useState<ProjectBriefRecord[]>(initialBriefs);
  const [briefsSetupMissing, setBriefsSetupMissing] = useState(
    initialBriefsSetupMissing
  );
  const [briefsError, setBriefsError] = useState(briefsInitialError ?? "");
  const [deletingBriefId, setDeletingBriefId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ProjectFormInput>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<ProjectFieldErrors>({});
  const [coverUploadWarning, setCoverUploadWarning] = useState("");
  const [touchedFields, setTouchedFields] = useState<
    Partial<Record<keyof ProjectFormInput | "cover", boolean>>
  >({});
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverObjectUrl, setCoverObjectUrl] = useState<string>("");
  const [queuedGallery, setQueuedGallery] = useState<QueuedGalleryItem[]>([]);
  const [existingMedias, setExistingMedias] = useState<PortofolioMedia[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [deletingProjectId, setDeletingProjectId] = useState<number | null>(
    null
  );
  const [deletingMediaId, setDeletingMediaId] = useState<number | null>(null);
  const [loadError, setLoadError] = useState(initialError ?? "");
  const [retryingLoad, setRetryingLoad] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterTypology, setFilterTypology] = useState("");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [pageSize, setPageSize] =
    useState<(typeof PAGE_SIZE_OPTIONS)[number]>(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [pendingAction, setPendingAction] =
    useState<PendingAdminAction | null>(null);
  const [toasts, setToasts] = useState<AdminToastItem[]>([]);

  const coverInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const formCardRef = useRef<HTMLDivElement>(null);
  const coverObjectUrlRef = useRef<string>("");
  const queuedGalleryRef = useRef<QueuedGalleryItem[]>([]);
  const nextToastIdRef = useRef(1);
  const toastTimersRef = useRef<Map<number, number>>(new Map());

  const dismissToast = useCallback((id: number) => {
    const timer = toastTimersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (type: "success" | "error", title: string, message: string) => {
      const id = nextToastIdRef.current++;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, message }]);
      const timer = window.setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4500);
      toastTimersRef.current.set(id, timer);
    },
    []
  );

  useEffect(() => {
    const toastTimers = toastTimersRef.current;
    return () => {
      if (coverObjectUrlRef.current) {
        URL.revokeObjectURL(coverObjectUrlRef.current);
      }
      for (const item of queuedGalleryRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
      for (const timer of toastTimers.values()) {
        window.clearTimeout(timer);
      }
      toastTimers.clear();
    };
  }, []);

  function clearQueuedGallery() {
    for (const item of queuedGalleryRef.current) {
      URL.revokeObjectURL(item.previewUrl);
    }
    queuedGalleryRef.current = [];
    setQueuedGallery([]);
  }

  function setCoverWithPreview(nextFile: File | null) {
    if (coverObjectUrlRef.current) {
      URL.revokeObjectURL(coverObjectUrlRef.current);
      coverObjectUrlRef.current = "";
    }

    if (!nextFile) {
      setCoverFile(null);
      setCoverObjectUrl("");
      return;
    }

    const nextUrl = URL.createObjectURL(nextFile);
    coverObjectUrlRef.current = nextUrl;
    setCoverFile(nextFile);
    setCoverObjectUrl(nextUrl);
  }

  function resetFileInputs() {
    if (coverInputRef.current) {
      coverInputRef.current.value = "";
    }
    if (galleryInputRef.current) {
      galleryInputRef.current.value = "";
    }
  }

  async function refreshProjects() {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("portofolios")
      .select("*, portofolio_medias(*)")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .order("id", { referencedTable: "portofolio_medias", ascending: true });

    if (error) {
      throw new Error(`Gagal memuat ulang daftar proyek: ${error.message}`);
    }

    if (data) {
      setProjects(data as PortofolioWithMedias[]);
    }
    router.refresh();
  }

  function scrollFormIntoView() {
    window.requestAnimationFrame(() => {
      const target = formCardRef.current;
      if (!target) return;
      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      target.scrollIntoView({
        behavior: prefersReduced ? "auto" : "smooth",
        block: "start",
      });
    });
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setExistingMedias([]);
    setCoverWithPreview(null);
    clearQueuedGallery();
    setFieldErrors({});
    setCoverUploadWarning("");
    setTouchedFields({});
    resetFileInputs();
  }

  function openCreateForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setCoverUploadWarning("");
    setTouchedFields({});
    setCoverWithPreview(null);
    clearQueuedGallery();
    setExistingMedias([]);
    resetFileInputs();
    setFormOpen(true);
    scrollFormIntoView();
  }

  function openEditForm(project: PortofolioWithMedias) {
    const editForm: ProjectFormInput = {
      nama_portofolio: project.nama_portofolio,
      deskripsi_portofolio: project.deskripsi_portofolio,
      tahun_bangunan: project.tahun_bangunan,
      tipe_bangunan: project.tipe_bangunan,
      luas_bangunan: project.luas_bangunan,
      lokasi_bangunan: project.lokasi_bangunan,
      kategori_bangunan: project.kategori_bangunan.trim().toLowerCase(),
      foto_bangunan: project.foto_bangunan,
    };
    const { errors: initialEditErrors } = validateProjectForm(editForm, false);
    const initialTouched: Partial<
      Record<keyof ProjectFormInput | "cover", boolean>
    > = {};
    for (const key of Object.keys(initialEditErrors) as Array<
      keyof ProjectFieldErrors
    >) {
      if (key !== "gallery") {
        initialTouched[key as keyof ProjectFormInput | "cover"] = true;
      }
    }

    setEditingId(project.id);
    setForm(editForm);
    setFieldErrors({});
    setCoverUploadWarning("");
    setTouchedFields(initialTouched);
    setCoverWithPreview(null);
    clearQueuedGallery();
    setExistingMedias(project.portofolio_medias ?? []);
    resetFileInputs();
    setFormOpen(true);
    scrollFormIntoView();
  }

  function handleCoverFileChange(file: File | null) {
    setFieldErrors((prev) => ({ ...prev, cover: undefined }));
    setCoverUploadWarning("");
    if (!file) {
      setCoverWithPreview(null);
      return;
    }

    const err = validateImageFile(file);
    if (err) {
      setCoverUploadWarning(err);
      if (coverInputRef.current) coverInputRef.current.value = "";
      setCoverWithPreview(null);
      return;
    }

    setCoverWithPreview(file);
  }

  function handleGalleryFilesChange(files: File[]) {
    setFieldErrors((prev) => ({ ...prev, gallery: undefined }));
    if (files.length === 0) return;

    const validItems: QueuedGalleryItem[] = [];
    for (const file of files) {
      const err = validateImageFile(file);
      if (err) {
        for (const item of validItems) {
          URL.revokeObjectURL(item.previewUrl);
        }
        setFieldErrors((prev) => ({ ...prev, gallery: err }));
        if (galleryInputRef.current) galleryInputRef.current.value = "";
        return;
      }
      validItems.push({ file, previewUrl: URL.createObjectURL(file) });
    }

    const nextQueued = [...queuedGalleryRef.current, ...validItems];
    queuedGalleryRef.current = nextQueued;
    setQueuedGallery(nextQueued);
    if (galleryInputRef.current) galleryInputRef.current.value = "";
  }

  function removeQueuedGalleryFile(indexToRemove: number) {
    const target = queuedGalleryRef.current[indexToRemove];
    if (target) {
      URL.revokeObjectURL(target.previewUrl);
    }
    const nextQueued = queuedGalleryRef.current.filter(
      (_, idx) => idx !== indexToRemove
    );
    queuedGalleryRef.current = nextQueued;
    setQueuedGallery(nextQueued);
    setFieldErrors((prev) => ({ ...prev, gallery: undefined }));
  }

  function updateField<K extends keyof ProjectFormInput>(
    key: K,
    value: ProjectFormInput[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => ({
      ...prev,
      [key]: undefined,
      ...(key === "foto_bangunan" ? { cover: undefined } : {}),
    }));
  }

  function markFieldTouched(key: keyof ProjectFormInput | "cover") {
    setTouchedFields((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    const { cleaned, errors } = validateProjectForm(form, Boolean(coverFile));

    if (coverFile) {
      const coverErr = validateImageFile(coverFile);
      if (coverErr) errors.cover = coverErr;
    }

    for (const item of queuedGallery) {
      const galleryErr = validateImageFile(item.file);
      if (galleryErr) {
        errors.gallery = galleryErr;
        break;
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      pushToast(
        "error",
        "Validasi Belum Lengkap",
        "Periksa kembali field yang ditandai merah sebelum menyimpan."
      );
      return;
    }

    const gallerySummary =
      queuedGallery.length > 0
        ? `${queuedGallery.length} foto galeri baru`
        : existingMedias.length > 0
        ? `${existingMedias.length} foto galeri`
        : "Tanpa galeri tambahan";

    setFieldErrors({});
    setPendingAction({
      type: "save",
      cleaned,
      isCreate: editingId === null,
      mediaSummary: coverFile
        ? `Cover baru + ${gallerySummary}`
        : gallerySummary,
      previewImageUrl: coverPreviewUrl || undefined,
    });
  }

  async function executeSaveProject(cleaned: ProjectFormInput) {
    if (submitting) return;
    setSubmitting(true);

    const wasCreating = editingId === null;
    const previousCoverUrl =
      editingId !== null
        ? projects.find((p) => p.id === editingId)?.foto_bangunan ?? ""
        : "";
    let projectId = editingId;
    let projectSaved = false;

    try {
      const supabase = createClient();
      let coverUrl = cleaned.foto_bangunan;
      let uploadedNewCover = false;
      let uploadedCoverPath: string | null = null;

      if (coverFile) {
        coverUrl = await uploadImageToStorage(coverFile, "covers");
        uploadedNewCover = true;
        uploadedCoverPath = extractStoragePath(coverUrl);
      }

      if (!coverUrl) {
        throw new Error("Foto utama proyek wajib diupload atau diisi URL.");
      }

      if (projectId === null) {
        const { data: inserted, error: insertError } = await supabase
          .from("portofolios")
          .insert({
            ...cleaned,
            foto_bangunan: coverUrl,
          })
          .select("id")
          .single();

        if (insertError || !inserted) {
          if (uploadedCoverPath) {
            await supabase.storage
              .from(STORAGE_BUCKET)
              .remove([uploadedCoverPath]);
          }
          throw new Error(
            insertError?.message || "Gagal menambahkan portofolio."
          );
        }

        projectId = inserted.id;
        projectSaved = true;

        // Promote to edit mode immediately so retrying failed gallery uploads never creates a duplicate row.
        setEditingId(inserted.id);
        setForm({ ...cleaned, foto_bangunan: coverUrl });
        if (uploadedNewCover) {
          setCoverWithPreview(null);
          if (coverInputRef.current) coverInputRef.current.value = "";
        }
      } else {
        const { data: updatedRow, error: updateError } = await supabase
          .from("portofolios")
          .update({
            ...cleaned,
            foto_bangunan: coverUrl,
            updated_at: new Date().toISOString(),
          })
          .eq("id", projectId)
          .select("id")
          .maybeSingle();

        if (updateError || !updatedRow) {
          if (uploadedCoverPath) {
            await supabase.storage
              .from(STORAGE_BUCKET)
              .remove([uploadedCoverPath]);
          }
          throw new Error(
            updateError?.message ||
              "Proyek tidak ditemukan di database (mungkin sudah dihapus)."
          );
        }

        projectSaved = true;

        if (
          uploadedNewCover &&
          previousCoverUrl &&
          previousCoverUrl !== coverUrl
        ) {
          const oldPath = extractStoragePath(previousCoverUrl);
          if (oldPath) {
            await supabase.storage.from(STORAGE_BUCKET).remove([oldPath]);
          }
        }

        // Sync committed cover state so a subsequent gallery upload failure never reverts to the deleted cover URL.
        setForm({ ...cleaned, foto_bangunan: coverUrl });
        if (uploadedNewCover) {
          setCoverWithPreview(null);
          if (coverInputRef.current) coverInputRef.current.value = "";
        }
      }

      if (projectId && queuedGallery.length > 0) {
        const uploadResults = await Promise.allSettled(
          queuedGallery.map((item) => uploadImageToStorage(item.file, "gallery"))
        );

        const uploadedUrls = uploadResults
          .filter(
            (result): result is PromiseFulfilledResult<string> =>
              result.status === "fulfilled"
          )
          .map((result) => result.value);

        const failedUpload = uploadResults.find(
          (result): result is PromiseRejectedResult =>
            result.status === "rejected"
        );

        if (failedUpload) {
          const orphanPaths = uploadedUrls
            .map((url) => extractStoragePath(url))
            .filter((p): p is string => Boolean(p));
          if (orphanPaths.length > 0) {
            await supabase.storage.from(STORAGE_BUCKET).remove(orphanPaths);
          }
          const reason =
            failedUpload.reason instanceof Error
              ? failedUpload.reason.message
              : "Gagal mengupload sebagian foto galeri.";
          throw new Error(
            `Proyek tersimpan, namun upload galeri dibatalkan: ${reason}`
          );
        }

        const mediaRows = uploadedUrls.map((url) => ({
          id_portofolios: projectId,
          media: url,
        }));

        const { error: mediaError } = await supabase
          .from("portofolio_medias")
          .insert(mediaRows);

        if (mediaError) {
          const orphanPaths = uploadedUrls
            .map((url) => extractStoragePath(url))
            .filter((p): p is string => Boolean(p));
          if (orphanPaths.length > 0) {
            await supabase.storage.from(STORAGE_BUCKET).remove(orphanPaths);
          }
          throw new Error(
            `Proyek tersimpan, namun gagal simpan galeri: ${mediaError.message}`
          );
        }

        // Clear queued gallery immediately once DB insert commits so a refresh failure cannot cause duplicate retries.
        clearQueuedGallery();
        if (galleryInputRef.current) {
          galleryInputRef.current.value = "";
        }
      }

      await refreshProjects();
      if (wasCreating) {
        setCurrentPage(1);
      }
      closeForm();
      const successText = wasCreating
        ? "Proyek baru berhasil ditambahkan."
        : "Perubahan proyek berhasil disimpan.";
      pushToast(
        "success",
        wasCreating ? "Proyek Disimpan" : "Proyek Diperbarui",
        successText
      );
    } catch (err) {
      if (projectSaved) {
        try {
          await refreshProjects();
        } catch {
          // Keep the original upload/save error visible to the user.
        }
      }
      const errMsg =
        err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan.";
      pushToast("error", "Gagal Menyimpan", errMsg);
    } finally {
      setSubmitting(false);
      setPendingAction(null);
    }
  }

  function requestDeleteMedia(media: PortofolioMedia) {
    if (deletingMediaId !== null) return;
    setPendingAction({ type: "delete_media", media });
  }

  async function executeDeleteMedia(media: PortofolioMedia) {
    if (deletingMediaId !== null) return;
    setDeletingMediaId(media.id);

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
      pushToast(
        "success",
        "Foto Dihapus",
        "Foto galeri berhasil dihapus dari proyek."
      );
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : "Gagal menghapus foto galeri.";
      pushToast("error", "Gagal Menghapus Foto", errMsg);
    } finally {
      setDeletingMediaId(null);
      setPendingAction(null);
    }
  }

  function requestDeleteProject(project: PortofolioWithMedias) {
    if (deletingProjectId !== null) return;
    setPendingAction({ type: "delete_project", project });
  }

  async function executeDeleteProject(project: PortofolioWithMedias) {
    if (deletingProjectId !== null) return;
    setDeletingProjectId(project.id);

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

      if (editingId === project.id) {
        closeForm();
      }
      if (paginatedProjects.length <= 1 && safePage > 1) {
        setCurrentPage(safePage - 1);
      } else if (safePage !== currentPage) {
        setCurrentPage(safePage);
      }

      await refreshProjects();
      const deletedText = `Proyek "${project.nama_portofolio}" berhasil dihapus.`;
      pushToast("success", "Proyek Dihapus", deletedText);
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : "Gagal menghapus proyek.";
      pushToast("error", "Gagal Menghapus Proyek", errMsg);
    } finally {
      setDeletingProjectId(null);
      setPendingAction(null);
    }
  }

  async function refreshBriefs() {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("project_briefs")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });

    if (error) {
      const missing =
        error.code === "42P01" ||
        error.code === "PGRST205" ||
        error.message.includes("project_briefs");
      setBriefsSetupMissing(missing);
      if (!missing) {
        setBriefsError(`Gagal memuat brief klien: ${error.message}`);
      }
      return;
    }

    setBriefsSetupMissing(false);
    setBriefsError("");
    if (data) {
      setBriefs(data as ProjectBriefRecord[]);
    }
    router.refresh();
  }

  function requestDeleteBrief(brief: ProjectBriefRecord) {
    if (deletingBriefId !== null) return;
    setPendingAction({ type: "delete_brief", brief });
  }

  async function executeDeleteBrief(brief: ProjectBriefRecord) {
    if (deletingBriefId !== null) return;
    setDeletingBriefId(brief.id);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("project_briefs")
        .delete()
        .eq("id", brief.id);

      if (error) throw new Error(error.message);

      setBriefs((prev) => prev.filter((item) => item.id !== brief.id));
      pushToast(
        "success",
        "Brief Dihapus",
        `Brief "${brief.nama}" (${brief.reference_code}) berhasil dihapus.`
      );
      router.refresh();
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : "Gagal menghapus brief klien.";
      pushToast("error", "Gagal Menghapus Brief", errMsg);
    } finally {
      setDeletingBriefId(null);
      setPendingAction(null);
    }
  }

  function requestLogout() {
    if (loggingOut) return;
    setPendingAction({ type: "logout" });
  }

  async function executeLogout() {
    if (loggingOut) return;
    setLoggingOut(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();
      if (error) throw new Error(error.message);

      setPendingAction(null);
      pushToast(
        "success",
        "Sesi Berakhir",
        "Anda berhasil keluar dari Admin Dashboard."
      );
      router.push("/login");
      router.refresh();
    } catch (err) {
      setPendingAction(null);
      const errMsg =
        err instanceof Error ? err.message : "Gagal keluar dari sesi login.";
      pushToast("error", "Gagal Keluar", errMsg);
    } finally {
      setLoggingOut(false);
    }
  }

  const coverPreviewUrl =
    coverObjectUrl ||
    (isValidHttpUrl(form.foto_bangunan.trim())
      ? form.foto_bangunan.trim()
      : "");

  const fieldConfig = getCategoryFieldConfig(form.kategori_bangunan);
  const categorySelectOptions = KATEGORI_OPTIONS.map((opt) => ({
    value: opt.value,
    label: opt.label,
  }));
  const typologySelectOptions = getTypologyOptions(form.kategori_bangunan).map(
    (label) => ({
      value: label,
      label,
    })
  );
  const isClassificationReady = Boolean(
    form.kategori_bangunan.trim() && form.tipe_bangunan.trim()
  );

  const { errors: liveProjectErrors } = validateProjectForm(
    form,
    Boolean(coverFile)
  );
  const visibleFieldErrors: ProjectFieldErrors = { ...liveProjectErrors };
  for (const key of Object.keys(visibleFieldErrors) as Array<
    keyof ProjectFieldErrors
  >) {
    const touchedKey = key as keyof ProjectFormInput | "cover";
    if (!touchedFields[touchedKey] && !fieldErrors[key]) {
      delete visibleFieldErrors[key];
    }
  }
  for (const key of Object.keys(fieldErrors) as Array<
    keyof ProjectFieldErrors
  >) {
    if (fieldErrors[key]) {
      visibleFieldErrors[key] = fieldErrors[key];
    }
  }
  const PROJECT_FIELD_LABELS: Partial<Record<keyof ProjectFieldErrors, string>> = {
    kategori_bangunan: "Kategori Karya",
    tipe_bangunan: fieldConfig.admin.tipeLabel,
    nama_portofolio: fieldConfig.admin.namaLabel,
    tahun_bangunan: fieldConfig.admin.tahunLabel,
    luas_bangunan: fieldConfig.admin.luasLabel,
    lokasi_bangunan: fieldConfig.admin.lokasiLabel,
    deskripsi_portofolio: fieldConfig.admin.deskripsiLabel,
    cover: "Foto Utama / URL",
  };
  const missingProjectLabels = (
    Object.keys(liveProjectErrors) as Array<keyof ProjectFieldErrors>
  )
    .map((key) => PROJECT_FIELD_LABELS[key])
    .filter((label): label is string => Boolean(label));
  const missingProjectSummary =
    missingProjectLabels.length <= 3
      ? missingProjectLabels.join(", ")
      : `${missingProjectLabels.slice(0, 3).join(", ")} (+${
          missingProjectLabels.length - 3
        } lainnya)`;
  const isProjectFormReady =
    isClassificationReady &&
    Object.keys(liveProjectErrors).length === 0 &&
    !fieldErrors.cover;

  function handleCategoryChange(nextCategory: string) {
    setForm((prev) => ({
      ...prev,
      kategori_bangunan: nextCategory,
      tipe_bangunan:
        prev.kategori_bangunan.trim().toLowerCase() !==
        nextCategory.trim().toLowerCase()
          ? ""
          : prev.tipe_bangunan,
    }));
    setFieldErrors((prev) => ({
      ...prev,
      kategori_bangunan: undefined,
      tipe_bangunan: undefined,
    }));
    setTouchedFields((prev) => ({
      ...prev,
      kategori_bangunan: true,
      tipe_bangunan: false,
    }));
  }

  const filterCategoryOptions = [
    { value: "", label: "Semua Kategori" },
    ...categorySelectOptions,
  ];

  const filterTypologyOptions = (() => {
    const presetList = filterCategory
      ? getTypologyOptions(filterCategory)
      : Object.values(TYPOLOGY_OPTIONS_BY_CATEGORY).flat();
    const usedList = projects
      .filter((p) =>
        filterCategory
          ? p.kategori_bangunan.toLowerCase() === filterCategory.toLowerCase()
          : true
      )
      .map((p) => p.tipe_bangunan.trim())
      .filter(Boolean);

    const uniqueMap = new Map<string, string>();
    for (const label of [...presetList, ...usedList]) {
      const key = label.toLowerCase();
      if (!uniqueMap.has(key)) {
        uniqueMap.set(key, label);
      }
    }

    return [
      { value: "", label: "Semua Tipologi" },
      ...Array.from(uniqueMap.values()).map((label) => ({
        value: label,
        label,
      })),
    ];
  })();

  function handleFilterCategoryChange(nextCategory: string) {
    setFilterCategory(nextCategory);
    setFilterTypology("");
    setCurrentPage(1);
  }

  function handleResetListFilters() {
    setSearchQuery("");
    setFilterCategory("");
    setFilterTypology("");
    setSortOrder("newest");
    setCurrentPage(1);
  }

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredProjects = projects
    .filter((project) => {
      if (
        filterCategory &&
        project.kategori_bangunan.trim().toLowerCase() !==
          filterCategory.trim().toLowerCase()
      ) {
        return false;
      }
      if (
        filterTypology &&
        project.tipe_bangunan.trim().toLowerCase() !==
          filterTypology.trim().toLowerCase()
      ) {
        return false;
      }
      if (normalizedSearch) {
        const haystack = [
          project.nama_portofolio,
          project.tipe_bangunan,
          project.lokasi_bangunan,
          project.tahun_bangunan,
          formatKategoriLabel(project.kategori_bangunan),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(normalizedSearch)) {
          return false;
        }
      }
      return true;
    })
    .sort((a, b) => {
      const timeA = new Date(a.created_at).getTime();
      const timeB = new Date(b.created_at).getTime();
      const dateDiff =
        Number.isFinite(timeA) && Number.isFinite(timeB)
          ? timeA - timeB
          : a.id - b.id;
      const diff = dateDiff !== 0 ? dateDiff : a.id - b.id;
      return sortOrder === "newest" ? -diff : diff;
    });

  const totalFiltered = filteredProjects.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginatedProjects = filteredProjects.slice(
    startIndex,
    startIndex + pageSize
  );
  const showingFrom = totalFiltered === 0 ? 0 : startIndex + 1;
  const showingTo = Math.min(startIndex + pageSize, totalFiltered);
  const paginationItems = buildPaginationItems(safePage, totalPages);
  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
      filterCategory ||
      filterTypology ||
      sortOrder !== "newest"
  );

  const confirmBusy =
    submitting ||
    loggingOut ||
    deletingProjectId !== null ||
    deletingBriefId !== null ||
    deletingMediaId !== null;

  const confirmConfig: ConfirmDialogConfig | null = (() => {
    if (!pendingAction) return null;

    if (pendingAction.type === "save") {
      const isCreate = pendingAction.isCreate;

      return {
        eyebrow: isCreate ? "Konfirmasi Simpan" : "Konfirmasi Pembaruan",
        title: isCreate
          ? "Simpan portofolio baru ini?"
          : "Simpan perubahan portofolio?",
        description: isCreate
          ? "Pastikan seluruh detail dan foto proyek sudah sesuai sebelum dipublikasikan ke halaman portofolio."
          : "Perubahan data dan media akan langsung memperbarui tampilan proyek di halaman portofolio.",
        confirmLabel: isCreate ? "Ya, Simpan Proyek" : "Ya, Update Proyek",
        cancelLabel: "Periksa Kembali",
        tone: "primary",
        previewImageUrl: pendingAction.previewImageUrl,
        summaryRows: [
          { label: "Nama", value: pendingAction.cleaned.nama_portofolio },
          {
            label: "Kategori",
            value: formatKategoriLabel(pendingAction.cleaned.kategori_bangunan),
          },
          { label: "Tipe", value: pendingAction.cleaned.tipe_bangunan },
          {
            label: "Media",
            value: pendingAction.mediaSummary,
          },
        ],
      };
    }

    if (pendingAction.type === "logout") {
      return {
        eyebrow: "Konfirmasi Keluar",
        title: "Keluar dari Admin Dashboard?",
        description:
          "Sesi login Anda akan diakhiri. Pastikan perubahan pada form sudah disimpan sebelum keluar.",
        confirmLabel: "Ya, Keluar",
        cancelLabel: "Batal",
        tone: "danger",
        summaryRows: [{ label: "Akun", value: userEmail }],
      };
    }

    if (pendingAction.type === "delete_project") {
      return {
        eyebrow: "Konfirmasi Hapus Proyek",
        title: `Hapus "${pendingAction.project.nama_portofolio}"?`,
        description:
          "Proyek beserta seluruh foto utama dan foto galeri akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.",
        confirmLabel: "Ya, Hapus Proyek",
        cancelLabel: "Batal",
        tone: "danger",
        previewImageUrl: pendingAction.project.foto_bangunan,
        summaryRows: [
          {
            label: "Kategori",
            value: formatKategoriLabel(pendingAction.project.kategori_bangunan),
          },
          { label: "Tipe", value: pendingAction.project.tipe_bangunan },
          {
            label: "Galeri",
            value: `${pendingAction.project.portofolio_medias?.length ?? 0} foto`,
          },
        ],
      };
    }

    if (pendingAction.type === "delete_brief") {
      return {
        eyebrow: "Konfirmasi Hapus Brief",
        title: `Hapus brief "${pendingAction.brief.nama}"?`,
        description:
          "Data brief klien ini akan dihapus permanen dari daftar arsip Admin.",
        confirmLabel: "Ya, Hapus Brief",
        cancelLabel: "Batal",
        tone: "danger",
        summaryRows: [
          { label: "Kode Ref", value: pendingAction.brief.reference_code },
          {
            label: "Tipe",
            value:
              pendingAction.brief.jenis_proyek === "komersial"
                ? "Komersial"
                : "Residensial",
          },
          { label: "Lokasi", value: pendingAction.brief.lokasi_proyek },
        ],
      };
    }

    return {
      eyebrow: "Konfirmasi Hapus Foto",
      title: "Hapus foto galeri ini?",
      description:
        "Foto yang dihapus akan dihilangkan dari proyek dan storage secara permanen.",
      confirmLabel: "Ya, Hapus Foto",
      cancelLabel: "Batal",
      tone: "danger",
      previewImageUrl: pendingAction.media.media,
    };
  })();

  const handleCancelConfirm = useCallback(() => {
    setPendingAction(null);
  }, []);

  function handleConfirmAction() {
    if (!pendingAction || confirmBusy) return;
    if (pendingAction.type === "save") {
      void executeSaveProject(pendingAction.cleaned);
    } else if (pendingAction.type === "delete_project") {
      void executeDeleteProject(pendingAction.project);
    } else if (pendingAction.type === "delete_brief") {
      void executeDeleteBrief(pendingAction.brief);
    } else if (pendingAction.type === "delete_media") {
      void executeDeleteMedia(pendingAction.media);
    } else {
      void executeLogout();
    }
  }

  return (
    <div
      className="min-h-screen bg-[#F7F6F3] text-neutral-900"
      style={{
        backgroundImage:
          "linear-gradient(to right, rgba(17, 17, 17, 0.038) 1px, transparent 1px), linear-gradient(to bottom, rgba(17, 17, 17, 0.038) 1px, transparent 1px)",
        backgroundSize: "56px 56px",
      }}
    >
      <AdminToastStack toasts={toasts} onDismiss={dismissToast} />
      <AdminConfirmModal
        config={confirmConfig}
        busy={confirmBusy}
        onCancel={handleCancelConfirm}
        onConfirm={handleConfirmAction}
      />
      <header className="relative border-b border-[#E5E3DE] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <WikanMark tone="dark" size={30} className="shrink-0" />
            <div className="min-w-0">
              <h1 className="text-lg font-semibold tracking-[-0.015em] text-[#111111]">
                Admin Dashboard
              </h1>
              <p className="truncate text-xs text-neutral-500">
                Login sebagai {userEmail}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <Link
              href="/"
              className="whitespace-nowrap rounded-lg border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-100"
            >
              Lihat Website
            </Link>
            <button
              type="button"
              disabled={loggingOut}
              onClick={requestLogout}
              className="whitespace-nowrap rounded-lg bg-neutral-900 px-3 py-1.5 text-sm text-white hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div
          role="tablist"
          aria-label="Menu Admin Dashboard"
          className="mb-6 inline-flex flex-wrap gap-1.5 rounded-xl border border-[#E5E3DE] bg-white p-1 shadow-sm"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "projects"}
            onClick={() => setActiveTab("projects")}
            className={`rounded-lg px-4 py-2 text-xs font-medium transition-colors cursor-pointer sm:text-sm ${
              activeTab === "projects"
                ? "bg-neutral-900 text-white"
                : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
            }`}
          >
            Daftar Portofolio ({projects.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "briefs"}
            onClick={() => setActiveTab("briefs")}
            className={`rounded-lg px-4 py-2 text-xs font-medium transition-colors cursor-pointer sm:text-sm ${
              activeTab === "briefs"
                ? "bg-neutral-900 text-white"
                : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
            }`}
          >
            Brief Klien ({briefs.length})
          </button>
        </div>

        {activeTab === "briefs" ? (
          <AdminBriefsPanel
            briefs={briefs}
            setupMissing={briefsSetupMissing}
            errorMessage={briefsError || null}
            deletingBriefId={deletingBriefId}
            onRequestDeleteBrief={requestDeleteBrief}
            onRefreshBriefs={refreshBriefs}
          />
        ) : (
          <>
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

        {loadError && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => setLoadError("")}
              aria-label="Tutup pesan error"
              className="shrink-0 rounded px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-100 cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        {formOpen && (
          <div
            ref={formCardRef}
            className="mb-8 scroll-mt-6 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold">
                {editingId === null ? "Tambah Proyek Baru" : "Edit Proyek"}
              </h3>
              <button
                type="button"
                onClick={closeForm}
                className="text-sm text-neutral-500 hover:text-black cursor-pointer"
              >
                Tutup
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
                <p className="mb-3 text-xs font-medium uppercase tracking-wider text-neutral-500">
                  Langkah 1: Tentukan Kategori &amp; Tipologi Karya
                </p>
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label
                      id="kategori_bangunan_label"
                      htmlFor="kategori_bangunan"
                      className="mb-1 block text-sm font-medium"
                    >
                      Kategori Karya <span className="text-red-600">*</span>
                    </label>
                    <SearchableSelect
                      id="kategori_bangunan"
                      labelId="kategori_bangunan_label"
                      options={categorySelectOptions}
                      value={form.kategori_bangunan}
                      placeholder="Pilih kategori karya..."
                      searchPlaceholder="Cari kategori..."
                      hasError={Boolean(visibleFieldErrors.kategori_bangunan)}
                      onChange={handleCategoryChange}
                      onBlur={() => markFieldTouched("kategori_bangunan")}
                    />
                    {visibleFieldErrors.kategori_bangunan && (
                      <p role="alert" className="mt-1 text-xs text-red-600">
                        {visibleFieldErrors.kategori_bangunan}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      id="tipe_bangunan_label"
                      htmlFor="tipe_bangunan"
                      className="mb-1 block text-sm font-medium"
                    >
                      {fieldConfig.admin.tipeLabel}{" "}
                      <span className="text-red-600">*</span>
                    </label>
                    <SearchableSelect
                      id="tipe_bangunan"
                      labelId="tipe_bangunan_label"
                      options={typologySelectOptions}
                      value={form.tipe_bangunan}
                      disabled={!form.kategori_bangunan}
                      allowCustom
                      placeholder={
                        form.kategori_bangunan
                          ? fieldConfig.admin.tipePlaceholder
                          : "Pilih kategori terlebih dahulu..."
                      }
                      searchPlaceholder="Cari tipologi atau ketik khusus..."
                      hasError={Boolean(visibleFieldErrors.tipe_bangunan)}
                      onChange={(val) => {
                        markFieldTouched("tipe_bangunan");
                        updateField("tipe_bangunan", val);
                      }}
                      onBlur={() => markFieldTouched("tipe_bangunan")}
                    />
                    {visibleFieldErrors.tipe_bangunan && (
                      <p role="alert" className="mt-1 text-xs text-red-600">
                        {visibleFieldErrors.tipe_bangunan}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {!isClassificationReady && (
                <div
                  role="status"
                  className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900"
                >
                  Pilih <strong>Kategori Karya</strong> dan{" "}
                  <strong>Tipologi / Jenis Karya</strong> di atas terlebih
                  dahulu untuk membuka serta menyesuaikan seluruh form dan upload
                  foto di bawah.
                </div>
              )}

              <fieldset
                disabled={!isClassificationReady}
                className={`space-y-4 transition-opacity ${
                  !isClassificationReady ? "opacity-55" : ""
                }`}
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label
                      htmlFor="nama_portofolio"
                      className="mb-1 block text-sm font-medium"
                    >
                      {fieldConfig.admin.namaLabel}{" "}
                      <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="nama_portofolio"
                      type="text"
                      required
                      maxLength={120}
                      value={form.nama_portofolio}
                      onChange={(e) =>
                        updateField("nama_portofolio", e.target.value)
                      }
                      onBlur={() => markFieldTouched("nama_portofolio")}
                      aria-invalid={Boolean(visibleFieldErrors.nama_portofolio)}
                      placeholder={fieldConfig.admin.namaPlaceholder}
                      className={`w-full rounded-lg border px-3 py-2 text-sm transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-neutral-100 ${
                        visibleFieldErrors.nama_portofolio
                          ? "border-red-500 focus:border-red-600 focus:ring-red-500/15"
                          : "border-neutral-300 focus:border-neutral-900 focus:ring-neutral-900/12"
                      }`}
                    />
                    {visibleFieldErrors.nama_portofolio && (
                      <p role="alert" className="mt-1 text-xs text-red-600">
                        {visibleFieldErrors.nama_portofolio}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="tahun_bangunan"
                      className="mb-1 block text-sm font-medium"
                    >
                      {fieldConfig.admin.tahunLabel}{" "}
                      <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="tahun_bangunan"
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      required
                      value={form.tahun_bangunan}
                      onChange={(e) => {
                        const cleanYear = e.target.value
                          .replace(/\D/g, "")
                          .slice(0, 4);
                        if (cleanYear.length === 4) {
                          markFieldTouched("tahun_bangunan");
                        }
                        updateField("tahun_bangunan", cleanYear);
                      }}
                      onBlur={() => markFieldTouched("tahun_bangunan")}
                      aria-invalid={Boolean(visibleFieldErrors.tahun_bangunan)}
                      placeholder={fieldConfig.admin.tahunPlaceholder}
                      className={`w-full rounded-lg border px-3 py-2 text-sm transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-neutral-100 ${
                        visibleFieldErrors.tahun_bangunan
                          ? "border-red-500 focus:border-red-600 focus:ring-red-500/15"
                          : "border-neutral-300 focus:border-neutral-900 focus:ring-neutral-900/12"
                      }`}
                    />
                    {visibleFieldErrors.tahun_bangunan && (
                      <p role="alert" className="mt-1 text-xs text-red-600">
                        {visibleFieldErrors.tahun_bangunan}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="luas_bangunan"
                      className="mb-1 block text-sm font-medium"
                    >
                      {fieldConfig.admin.luasLabel}{" "}
                      <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="luas_bangunan"
                      type="text"
                      required
                      maxLength={60}
                      value={form.luas_bangunan}
                      onChange={(e) =>
                        updateField("luas_bangunan", e.target.value)
                      }
                      onBlur={() => markFieldTouched("luas_bangunan")}
                      aria-invalid={Boolean(visibleFieldErrors.luas_bangunan)}
                      placeholder={fieldConfig.admin.luasPlaceholder}
                      className={`w-full rounded-lg border px-3 py-2 text-sm transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-neutral-100 ${
                        visibleFieldErrors.luas_bangunan
                          ? "border-red-500 focus:border-red-600 focus:ring-red-500/15"
                          : "border-neutral-300 focus:border-neutral-900 focus:ring-neutral-900/12"
                      }`}
                    />
                    {visibleFieldErrors.luas_bangunan && (
                      <p role="alert" className="mt-1 text-xs text-red-600">
                        {visibleFieldErrors.luas_bangunan}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="lokasi_bangunan"
                      className="mb-1 block text-sm font-medium"
                    >
                      {fieldConfig.admin.lokasiLabel}{" "}
                      <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="lokasi_bangunan"
                      type="text"
                      required
                      maxLength={120}
                      value={form.lokasi_bangunan}
                      onChange={(e) =>
                        updateField("lokasi_bangunan", e.target.value)
                      }
                      onBlur={() => markFieldTouched("lokasi_bangunan")}
                      aria-invalid={Boolean(visibleFieldErrors.lokasi_bangunan)}
                      placeholder={fieldConfig.admin.lokasiPlaceholder}
                      className={`w-full rounded-lg border px-3 py-2 text-sm transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-neutral-100 ${
                        visibleFieldErrors.lokasi_bangunan
                          ? "border-red-500 focus:border-red-600 focus:ring-red-500/15"
                          : "border-neutral-300 focus:border-neutral-900 focus:ring-neutral-900/12"
                      }`}
                    />
                    {visibleFieldErrors.lokasi_bangunan && (
                      <p role="alert" className="mt-1 text-xs text-red-600">
                        {visibleFieldErrors.lokasi_bangunan}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="deskripsi_portofolio"
                    className="mb-1 block text-sm font-medium"
                  >
                    {fieldConfig.admin.deskripsiLabel}{" "}
                    <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    id="deskripsi_portofolio"
                    rows={8}
                    required
                    maxLength={5000}
                    value={form.deskripsi_portofolio}
                    onChange={(e) =>
                      updateField("deskripsi_portofolio", e.target.value)
                    }
                    onBlur={() => markFieldTouched("deskripsi_portofolio")}
                    aria-invalid={Boolean(visibleFieldErrors.deskripsi_portofolio)}
                    placeholder={fieldConfig.admin.deskripsiPlaceholder}
                    className={`min-h-[200px] w-full resize-y rounded-lg border px-3.5 py-2.5 text-sm leading-relaxed transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-neutral-100 ${
                      visibleFieldErrors.deskripsi_portofolio
                        ? "border-red-500 focus:border-red-600 focus:ring-red-500/15"
                        : "border-neutral-300 focus:border-neutral-900 focus:ring-neutral-900/12"
                    }`}
                  />
                  {visibleFieldErrors.deskripsi_portofolio && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {visibleFieldErrors.deskripsi_portofolio}
                    </p>
                  )}
                </div>

                <div className="space-y-6 border-t border-neutral-200 pt-5">
                  <div>
                    <label
                      htmlFor="cover_file"
                      className="mb-1 block text-sm font-medium"
                    >
                      Upload Foto Utama <span className="text-red-600">*</span>{" "}
                      <span className="text-xs font-normal text-neutral-500">
                        (JPG/PNG/WebP/AVIF, maks 5 MB)
                      </span>
                    </label>
                    <input
                      id="cover_file"
                      ref={coverInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      onChange={(e) =>
                        handleCoverFileChange(e.target.files?.[0] ?? null)
                      }
                      className="block w-full text-sm text-neutral-600 file:mr-3 file:rounded-lg file:border-0 file:bg-neutral-100 file:px-3 file:py-2 file:text-sm file:font-medium hover:file:bg-neutral-200 disabled:cursor-not-allowed"
                    />
                    {coverFile && (
                      <div className="mt-2 flex max-w-lg items-center justify-between gap-2 rounded-lg bg-neutral-100 px-3 py-1.5 text-xs">
                        <span className="truncate">{coverFile.name}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setCoverWithPreview(null);
                            if (coverInputRef.current)
                              coverInputRef.current.value = "";
                            markFieldTouched("cover");
                          }}
                          className="shrink-0 font-medium text-red-600 hover:underline cursor-pointer disabled:cursor-not-allowed"
                        >
                          Batalkan File
                        </button>
                      </div>
                    )}

                    <label htmlFor="foto_bangunan_url" className="sr-only">
                      URL Foto Utama
                    </label>
                    <input
                      id="foto_bangunan_url"
                      type="url"
                      value={form.foto_bangunan}
                      onChange={(e) => {
                        setCoverUploadWarning("");
                        updateField("foto_bangunan", e.target.value);
                      }}
                      onBlur={() => markFieldTouched("cover")}
                      aria-invalid={Boolean(visibleFieldErrors.cover)}
                      placeholder="Atau tempel URL foto utama (opsional jika upload file)"
                      className={`mt-2 w-full rounded-lg border px-3 py-2 text-xs transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-neutral-100 ${
                        visibleFieldErrors.cover
                          ? "border-red-500 focus:border-red-600 focus:ring-red-500/15"
                          : "border-neutral-300 focus:border-neutral-900 focus:ring-neutral-900/12"
                      }`}
                    />
                    {coverUploadWarning && (
                      <div
                        role="alert"
                        className="mt-1.5 flex items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-700"
                      >
                        <span>{coverUploadWarning}</span>
                        <button
                          type="button"
                          onClick={() => setCoverUploadWarning("")}
                          className="shrink-0 font-medium underline hover:text-red-900 cursor-pointer"
                        >
                          Tutup
                        </button>
                      </div>
                    )}
                    {visibleFieldErrors.cover && (
                      <p role="alert" className="mt-1 text-xs text-red-600">
                        {visibleFieldErrors.cover}
                      </p>
                    )}

                    {coverPreviewUrl && (
                      <div className="mt-3 max-w-lg overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50">
                        <img
                          src={coverPreviewUrl}
                          alt="Preview foto utama"
                          className="h-52 w-full object-cover bg-neutral-100"
                        />
                      </div>
                    )}
                  </div>

                  <div className="border-t border-neutral-200 pt-5">
                    <label
                      htmlFor="gallery_files"
                      className="mb-1 block text-sm font-medium"
                    >
                      Upload Foto Galeri (opsional, maks 5 MB/foto)
                    </label>
                    <input
                      id="gallery_files"
                      ref={galleryInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      multiple
                      onChange={(e) =>
                        handleGalleryFilesChange(
                          Array.from(e.target.files ?? [])
                        )
                      }
                      className="block w-full text-sm text-neutral-600 file:mr-3 file:rounded-lg file:border-0 file:bg-neutral-100 file:px-3 file:py-2 file:text-sm file:font-medium hover:file:bg-neutral-200 disabled:cursor-not-allowed"
                    />
                    {fieldErrors.gallery && (
                      <div
                        role="alert"
                        className="mt-1.5 flex items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-700"
                      >
                        <span>{fieldErrors.gallery}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setFieldErrors((prev) => ({
                              ...prev,
                              gallery: undefined,
                            }))
                          }
                          className="shrink-0 font-medium underline hover:text-red-900 cursor-pointer"
                        >
                          Tutup
                        </button>
                      </div>
                    )}

                    {queuedGallery.length > 0 && (
                      <div className="mt-3">
                        <p className="mb-2 text-xs font-medium text-neutral-600">
                          Foto Galeri Baru Siap Diupload ({queuedGallery.length})
                        </p>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                          {queuedGallery.map((item, idx) => (
                            <div
                              key={`${item.file.name}-${item.file.size}-${idx}`}
                              className="overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50"
                            >
                              <div className="relative">
                                <img
                                  src={item.previewUrl}
                                  alt={item.file.name}
                                  className="h-28 w-full object-cover bg-neutral-100"
                                />
                                <button
                                  type="button"
                                  onClick={() => removeQueuedGalleryFile(idx)}
                                  className="absolute right-1.5 top-1.5 rounded bg-neutral-900/85 px-2 py-0.5 text-xs text-white hover:bg-red-600 cursor-pointer disabled:cursor-not-allowed"
                                >
                                  Batal
                                </button>
                              </div>
                              <p className="truncate px-2 py-1.5 text-[11px] text-neutral-600">
                                {item.file.name} (
                                {(item.file.size / 1024).toFixed(0)} KB)
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {existingMedias.length > 0 && (
                      <div className="mt-4">
                        <p className="mb-2 text-xs font-medium text-neutral-600">
                          Foto Galeri Saat Ini ({existingMedias.length})
                        </p>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                          {existingMedias.map((media) => (
                            <div
                              key={media.id}
                              className="group relative overflow-hidden rounded-lg border border-neutral-200"
                            >
                              <img
                                src={media.media}
                                alt="Gallery"
                                className="h-28 w-full object-cover bg-neutral-100"
                              />
                              <button
                                type="button"
                                disabled={deletingMediaId === media.id}
                                onClick={() => requestDeleteMedia(media)}
                                className="absolute right-1.5 top-1.5 rounded bg-red-600 px-2 py-0.5 text-xs text-white opacity-95 hover:bg-red-700 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                              >
                                {deletingMediaId === media.id ? "..." : "Hapus"}
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </fieldset>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                {isClassificationReady && !isProjectFormReady && !submitting && (
                  <p className="mr-auto text-xs text-neutral-500">
                    {missingProjectSummary
                      ? `Perlu dilengkapi / diperbaiki: ${missingProjectSummary}`
                      : "Lengkapi semua field wajib dengan format yang benar untuk menyimpan."}
                  </p>
                )}
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-lg border border-neutral-300 px-4 py-2 text-sm hover:bg-neutral-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!isProjectFormReady || submitting}
                  className="rounded-lg bg-black px-5 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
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

        {projects.length > 0 && (
          <div className="mb-4 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <label
                  htmlFor="admin-portfolio-search"
                  className="mb-1 block text-xs font-medium text-neutral-600"
                >
                  Cari Portofolio
                </label>
                <div className="relative">
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
                  >
                    <circle
                      cx="7"
                      cy="7"
                      r="5"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M11 11L14 14"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                  <input
                    id="admin-portfolio-search"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Cari nama, tipologi, lokasi, tahun..."
                    className="min-h-[42px] w-full rounded-lg border border-neutral-300 bg-white py-2 pl-9 pr-9 text-sm text-neutral-900 placeholder:text-neutral-500 transition-colors focus:border-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900/12"
                  />
                  {searchQuery.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setCurrentPage(1);
                      }}
                      aria-label="Hapus pencarian"
                      className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-xs font-medium text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              <div className="lg:col-span-3">
                <label
                  id="filter_kategori_label"
                  htmlFor="filter_kategori"
                  className="mb-1 block text-xs font-medium text-neutral-600"
                >
                  Filter Kategori Karya
                </label>
                <SearchableSelect
                  id="filter_kategori"
                  labelId="filter_kategori_label"
                  options={filterCategoryOptions}
                  value={filterCategory}
                  placeholder="Semua Kategori"
                  searchPlaceholder="Cari kategori..."
                  onChange={handleFilterCategoryChange}
                />
              </div>

              <div className="lg:col-span-3">
                <label
                  id="filter_tipologi_label"
                  htmlFor="filter_tipologi"
                  className="mb-1 block text-xs font-medium text-neutral-600"
                >
                  Filter Tipologi Karya
                </label>
                <SearchableSelect
                  id="filter_tipologi"
                  labelId="filter_tipologi_label"
                  options={filterTypologyOptions}
                  value={filterTypology}
                  placeholder="Semua Tipologi"
                  searchPlaceholder="Cari tipologi..."
                  onChange={(nextTypology) => {
                    setFilterTypology(nextTypology);
                    setCurrentPage(1);
                  }}
                />
              </div>

              <div className="lg:col-span-2">
                <label
                  id="admin-portfolio-sort-label"
                  htmlFor="admin-portfolio-sort"
                  className="mb-1 block text-xs font-medium text-neutral-600"
                >
                  Urutkan Data
                </label>
                <SearchableSelect
                  id="admin-portfolio-sort"
                  labelId="admin-portfolio-sort-label"
                  searchable={false}
                  options={[
                    { value: "newest", label: "Terbaru" },
                    { value: "oldest", label: "Terlama" },
                  ]}
                  value={sortOrder}
                  placeholder="Terbaru"
                  onChange={(nextOrder) => {
                    setSortOrder(nextOrder === "oldest" ? "oldest" : "newest");
                    setCurrentPage(1);
                  }}
                />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 pt-3 text-xs text-neutral-500">
              <span>
                {totalFiltered === 0
                  ? "Tidak ada proyek yang sesuai filter"
                  : `Menampilkan ${showingFrom}-${showingTo} dari ${totalFiltered} proyek${
                      totalFiltered !== projects.length
                        ? ` (difilter dari ${projects.length} total)`
                        : ""
                    }`}
              </span>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetListFilters}
                  className="rounded-md border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900 cursor-pointer"
                >
                  Reset Filter
                </button>
              )}
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-neutral-200 bg-white shadow-sm">
          {loadError && projects.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div
                aria-hidden="true"
                className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-700 font-semibold"
              >
                !
              </div>
              <h3 className="text-base font-semibold text-neutral-900">
                Gagal memuat daftar portofolio
              </h3>
              <p className="mt-1.5 max-w-md text-sm text-neutral-600">
                {loadError}
              </p>
              <button
                type="button"
                disabled={retryingLoad}
                onClick={async () => {
                  setRetryingLoad(true);
                  try {
                    await refreshProjects();
                    setLoadError("");
                  } catch (err) {
                    setLoadError(
                      err instanceof Error
                        ? err.message
                        : "Gagal memuat ulang daftar proyek."
                    );
                  } finally {
                    setRetryingLoad(false);
                  }
                }}
                className="mt-5 rounded-lg bg-black px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
              >
                {retryingLoad ? "Memuat ulang..." : "Muat Ulang Data"}
              </button>
            </div>
          ) : projects.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div
                aria-hidden="true"
                className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-500"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <rect
                    x="3"
                    y="4"
                    width="18"
                    height="16"
                    rx="2"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M3 16L8.5 10.5L13 15L16.5 11.5L21 16"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <h3 className="text-base font-semibold text-neutral-900">
                Belum ada portofolio
              </h3>
              <p className="mt-1.5 max-w-md text-sm text-neutral-500">
                Daftar portofolio di database masih kosong. Tambahkan proyek atau
                karya pertama Anda untuk mulai mengisi halaman publik.
              </p>
              <button
                type="button"
                onClick={openCreateForm}
                className="mt-5 rounded-lg bg-black px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 cursor-pointer"
              >
                + Tambah Proyek Pertama
              </button>
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div
                aria-hidden="true"
                className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-500"
              >
                <svg width="20" height="20" viewBox="0 0 16 16" fill="none">
                  <circle
                    cx="7"
                    cy="7"
                    r="5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M11 11L14 14"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <h3 className="text-base font-semibold text-neutral-900">
                Tidak ada portofolio yang cocok
              </h3>
              <p className="mt-1.5 max-w-md text-sm text-neutral-500">
                Tidak ditemukan proyek untuk kata kunci atau filter kategori /
                tipologi yang sedang dipilih.
              </p>
              <button
                type="button"
                onClick={handleResetListFilters}
                className="mt-5 rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-100 cursor-pointer"
              >
                Reset Filter &amp; Pencarian
              </button>
            </div>
          ) : (
            <>
              <div className="divide-y divide-neutral-200 md:hidden">
                {paginatedProjects.map((project) => (
                  <article key={project.id} className="space-y-3.5 p-4">
                    <div className="space-y-2.5">
                      <img
                        src={project.foto_bangunan}
                        alt={project.nama_portofolio}
                        className="h-44 w-full rounded-xl object-cover bg-neutral-100"
                      />
                      <div className="min-w-0">
                        <h3 className="break-words text-sm font-semibold text-neutral-900">
                          {project.nama_portofolio}
                        </h3>
                        <p className="mt-0.5 break-words text-xs text-neutral-500">
                          {project.tipe_bangunan} · {project.luas_bangunan}
                        </p>
                      </div>
                    </div>

                    <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl border border-neutral-100 bg-neutral-50/75 p-3 text-xs">
                      <div>
                        <dt className="text-[11px] uppercase tracking-wider text-neutral-500">
                          Kategori
                        </dt>
                        <dd className="mt-0.5 font-medium text-neutral-900">
                          {formatKategoriLabel(project.kategori_bangunan)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] uppercase tracking-wider text-neutral-500">
                          Tahun
                        </dt>
                        <dd className="mt-0.5 font-medium text-neutral-900">
                          {project.tahun_bangunan}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] uppercase tracking-wider text-neutral-500">
                          Lokasi / Konteks
                        </dt>
                        <dd className="mt-0.5 break-words font-medium text-neutral-900">
                          {project.lokasi_bangunan}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] uppercase tracking-wider text-neutral-500">
                          Galeri
                        </dt>
                        <dd className="mt-0.5 font-medium text-neutral-900">
                          {project.portofolio_medias?.length ?? 0} foto
                        </dd>
                      </div>
                    </dl>

                    <div className="flex flex-col gap-2 pt-0.5">
                      <Link
                        href={`/projects/${project.id}`}
                        className="inline-flex min-h-[38px] w-full items-center justify-center rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                      >
                        Lihat
                      </Link>
                      <button
                        type="button"
                        onClick={() => openEditForm(project)}
                        className="inline-flex min-h-[38px] w-full items-center justify-center rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-100 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={deletingProjectId === project.id}
                        onClick={() => requestDeleteProject(project)}
                        className="inline-flex min-h-[38px] w-full items-center justify-center rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                      >
                        {deletingProjectId === project.id
                          ? "Menghapus..."
                          : "Hapus"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              <div className="hidden overflow-x-auto rounded-t-2xl md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase text-neutral-500">
                    <tr>
                      <th className="px-3 py-3 lg:px-4">Karya / Proyek</th>
                      <th className="px-3 py-3 whitespace-nowrap lg:px-4">
                        Kategori
                      </th>
                      <th className="px-3 py-3 whitespace-nowrap lg:px-4">
                        Tahun
                      </th>
                      <th className="px-3 py-3 whitespace-nowrap lg:px-4">
                        Lokasi / Konteks
                      </th>
                      <th className="px-3 py-3 whitespace-nowrap lg:px-4">
                        Galeri
                      </th>
                      <th className="px-3 py-3 text-center lg:px-4">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {paginatedProjects.map((project) => (
                      <tr key={project.id} className="hover:bg-neutral-50">
                        <td className="min-w-[170px] px-3 py-3.5 lg:min-w-[260px] lg:px-4">
                          <div className="flex flex-col items-start gap-2.5 lg:flex-row lg:items-center lg:gap-3">
                            <img
                              src={project.foto_bangunan}
                              alt={project.nama_portofolio}
                              className="h-14 w-20 shrink-0 rounded-md object-cover bg-neutral-100 lg:h-12 lg:w-16"
                            />
                            <div className="min-w-0">
                              <p className="break-words font-medium text-neutral-900">
                                {project.nama_portofolio}
                              </p>
                              <p className="break-words text-xs text-neutral-500">
                                {project.tipe_bangunan} · {project.luas_bangunan}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap lg:px-4">
                          {formatKategoriLabel(project.kategori_bangunan)}
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap lg:px-4">
                          {project.tahun_bangunan}
                        </td>
                        <td className="min-w-[110px] px-3 py-3.5 break-words lg:min-w-[140px] lg:px-4">
                          {project.lokasi_bangunan}
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap lg:px-4">
                          {project.portofolio_medias?.length ?? 0} foto
                        </td>
                        <td className="px-3 py-3.5 text-center lg:px-4">
                          <div className="flex flex-col items-center justify-center gap-1.5 lg:inline-flex lg:flex-row lg:gap-2">
                            <Link
                              href={`/projects/${project.id}`}
                              className="inline-flex min-w-[78px] items-center justify-center rounded-md border border-neutral-300 px-2.5 py-1 text-xs hover:bg-neutral-100 lg:min-w-0"
                            >
                              Lihat
                            </Link>
                            <button
                              type="button"
                              onClick={() => openEditForm(project)}
                              className="inline-flex min-w-[78px] items-center justify-center rounded-md border border-neutral-300 px-2.5 py-1 text-xs hover:bg-neutral-100 cursor-pointer lg:min-w-0"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={deletingProjectId === project.id}
                              onClick={() => requestDeleteProject(project)}
                              className="inline-flex min-w-[78px] items-center justify-center rounded-md bg-red-600 px-2.5 py-1 text-xs text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer lg:min-w-0"
                            >
                              {deletingProjectId === project.id
                                ? "Menghapus..."
                                : "Hapus"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-2xl border-t border-neutral-200 bg-neutral-50/70 px-4 py-3">
                <div className="flex flex-wrap items-center gap-2.5 text-xs text-neutral-600">
                  <label
                    id="admin-page-size-label"
                    htmlFor="admin-page-size"
                    className="font-medium"
                  >
                    Tampilkan
                  </label>
                  <div className="w-[110px]">
                    <SearchableSelect
                      id="admin-page-size"
                      labelId="admin-page-size-label"
                      searchable={false}
                      placement="top"
                      size="sm"
                      options={PAGE_SIZE_OPTIONS.map((size) => ({
                        value: String(size),
                        label: `${size} data`,
                      }))}
                      value={String(pageSize)}
                      placeholder="10 data"
                      onChange={(nextValue) => {
                        const parsed = Number(nextValue);
                        const validSize = PAGE_SIZE_OPTIONS.find(
                          (opt) => opt === parsed
                        );
                        setPageSize(validSize ?? 10);
                        setCurrentPage(1);
                      }}
                    />
                  </div>
                  <span>
                    Halaman {safePage} dari {totalPages}
                  </span>
                </div>

                {totalPages > 1 && (
                  <nav
                    aria-label="Paginasi daftar portofolio"
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
                      className="inline-flex min-h-[34px] items-center rounded-lg border border-neutral-300 bg-white px-3 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                    >
                      Sebelumnya
                    </button>

                    {paginationItems.map((item, idx) =>
                      item === "ellipsis" ? (
                        <span
                          key={`ellipsis-${idx}`}
                          aria-hidden="true"
                          className="px-1.5 text-xs text-neutral-500"
                        >
                          ...
                        </span>
                      ) : (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setCurrentPage(item)}
                          aria-current={item === safePage ? "page" : undefined}
                          className={`inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            item === safePage
                              ? "border-neutral-900 bg-neutral-900 text-white"
                              : "border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100"
                          }`}
                        >
                          {item}
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() =>
                        setCurrentPage(Math.min(totalPages, safePage + 1))
                      }
                      className="inline-flex min-h-[34px] items-center rounded-lg border border-neutral-300 bg-white px-3 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                    >
                      Berikutnya
                    </button>
                  </nav>
                )}
              </div>
            </>
          )}
        </div>
          </>
        )}
      </main>
    </div>
  );
}
