"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import SignaturePad from "@/components/SignaturePad";
import { generateBriefPdfBytes } from "@/lib/brief-pdf";
import {
  EMPTY_BRIEF_FORM,
  buildBriefPdfFilename,
  buildBriefShareText,
  sanitizeBriefInput,
  validateBriefStep,
  validateFullBrief,
} from "@/lib/brief-validation";
import {
  hasDisallowedPhoneChars,
  sanitizeDigitsInput,
  sanitizePhoneInput,
} from "@/lib/form-validators";
import type {
  BriefEmailStatus,
  BriefFieldErrors,
  ProjectBriefInput,
} from "@/types/brief";

interface BriefSubmitResult {
  referenceCode: string;
  pdfFilename: string;
  pdfUrl: string | null;
  savedToDatabase: boolean;
  emailConfigured: boolean;
  emailStatus: BriefEmailStatus;
  emailErrorMessage: string | null;
  whatsappUrl: string;
  gmailComposeUrl: string;
}

interface StoredBriefDraft {
  step: number;
  form: ProjectBriefInput;
}

const BRIEF_DRAFT_STORAGE_KEY = "wikan_client_brief_draft_v1";

const BRIEF_FIELD_LABELS: Partial<Record<keyof ProjectBriefInput, string>> = {
  nama: "Name",
  alamat: "Address",
  telepon: "Phone",
  email: "Email",
  lokasi_proyek: "Project Location",
  luas_lahan: "Land Area",
  ukuran_lahan: "Land Dimensions",
  anggaran: "Estimated Budget",
  kapasitas_pengelola: "Management Capacity",
  kapasitas_non_pengelola: "Non-Management Capacity",
  gaya_arsitektur: "Architectural Style",
  kebutuhan_ruang: "Space Requirements",
  fasilitas: "Desired Facilities",
  target_market: "Target Market",
  branding_bangunan: "Branding",
  kisaran_harga: "Price Range",
  nilai_desain: "Design Values",
  aspek_khusus: "Specific Design Aspects",
  referensi_proyek: "Project References",
  catatan_khusus: "Client Comments",
  signature_data_url: "Signature",
};

const BRIEF_FIELD_STEP_MAP: Partial<Record<keyof ProjectBriefInput, number>> = {
  nama: 1,
  alamat: 1,
  telepon: 1,
  email: 1,
  lokasi_proyek: 1,
  luas_lahan: 1,
  ukuran_lahan: 1,
  anggaran: 1,
  kapasitas_pengelola: 2,
  kapasitas_non_pengelola: 2,
  gaya_arsitektur: 2,
  kebutuhan_ruang: 2,
  fasilitas: 2,
  target_market: 3,
  branding_bangunan: 3,
  kisaran_harga: 3,
  nilai_desain: 3,
  aspek_khusus: 3,
  referensi_proyek: 4,
  catatan_khusus: 4,
  signature_data_url: 4,
};

function summarizeInvalidFieldLabels(
  fieldErrors: BriefFieldErrors,
  maxItems = 3
): string {
  const labels = (Object.keys(fieldErrors) as Array<keyof BriefFieldErrors>)
    .map((key) => BRIEF_FIELD_LABELS[key])
    .filter((label): label is string => Boolean(label));

  if (labels.length === 0) return "";
  if (labels.length <= maxItems) return labels.join(", ");
  return `${labels.slice(0, maxItems).join(", ")} (+${
    labels.length - maxItems
  } more)`;
}

const STEP_DEFINITIONS = [
  { number: 1, title: "General & Project Information", short: "General & Site" },
  { number: 2, title: "Needs and Preferences", short: "Preferences" },
  { number: 3, title: "Target Market & Expectations", short: "Market & Goals" },
  { number: 4, title: "Additional Notes & Client Approval", short: "Notes & Sign" },
  { number: 5, title: "Summary & Send Brief", short: "Review & PDF" },
] as const;

function downloadPdfBlob(bytes: Uint8Array, filename: string) {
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

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function openPdfPreviewTab(
  bytes: Uint8Array,
  filename: string,
  targetTab?: Window | null,
  registerUrl?: (url: string) => void
) {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const pdfBlob = new Blob([copy.buffer], { type: "application/pdf" });
  const pdfUrl = URL.createObjectURL(pdfBlob);
  registerUrl?.(pdfUrl);

  if (targetTab && !targetTab.closed) {
    const safeName = escapeHtmlAttr(filename);
    const htmlContent = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${safeName}</title>
    <style>
      * { box-sizing: border-box; }
      html, body { margin: 0; height: 100%; background: #1f1f1f; font-family: system-ui, -apple-system, sans-serif; }
      .wrap { display: flex; flex-direction: column; height: 100%; }
      .bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 16px; background: #111111; color: #ffffff; border-bottom: 1px solid #2e2e2e; }
      .name { font-size: 13px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .btn { display: inline-flex; align-items: center; padding: 7px 14px; background: #ffffff; color: #111111; font-size: 12px; font-weight: 600; text-decoration: none; letter-spacing: 0.04em; text-transform: uppercase; flex-shrink: 0; }
      .btn:hover { background: #8F4A2E; color: #ffffff; }
      iframe { flex: 1; width: 100%; border: 0; background: #525659; }
    </style>
  </head>
  <body>
    <div class="wrap">
      <div class="bar">
        <span class="name">${safeName}</span>
        <a class="btn" href="${pdfUrl}" download="${safeName}">Download PDF</a>
      </div>
      <iframe src="${pdfUrl}" title="${safeName}"></iframe>
    </div>
  </body>
</html>`;
    const htmlBlob = new Blob([htmlContent], { type: "text/html" });
    const htmlUrl = URL.createObjectURL(htmlBlob);
    registerUrl?.(htmlUrl);
    targetTab.opener = null;
    targetTab.location.href = htmlUrl;
    window.setTimeout(() => {
      URL.revokeObjectURL(pdfUrl);
      URL.revokeObjectURL(htmlUrl);
    }, 30 * 60_000);
    return;
  }

  const opened = window.open(pdfUrl, "_blank", "noopener,noreferrer");
  if (opened) {
    window.setTimeout(() => URL.revokeObjectURL(pdfUrl), 60_000);
    return;
  }

  // Fallback to file download if popup blocker prevents opening a preview tab.
  const link = document.createElement("a");
  link.href = pdfUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(pdfUrl), 1500);
}

function hasAnyDraftInput(draft: ProjectBriefInput): boolean {
  return Boolean(
    draft.nama.trim() ||
      draft.alamat.trim() ||
      draft.telepon.trim() ||
      draft.email.trim() ||
      draft.lokasi_proyek.trim() ||
      draft.luas_lahan.trim() ||
      draft.ukuran_lahan.trim() ||
      draft.anggaran.trim() ||
      draft.kapasitas_pengelola.trim() ||
      draft.kapasitas_non_pengelola.trim() ||
      draft.gaya_arsitektur.trim() ||
      draft.kebutuhan_ruang.trim() ||
      draft.fasilitas.trim() ||
      draft.target_market.trim() ||
      draft.branding_bangunan.trim() ||
      draft.kisaran_harga.trim() ||
      draft.nilai_desain.trim() ||
      draft.aspek_khusus.trim() ||
      draft.referensi_proyek.trim() ||
      draft.catatan_khusus.trim() ||
      draft.signature_data_url
  );
}

interface InlineRowFieldProps {
  id: string;
  label: string;
  required?: boolean;
  value: string;
  type?: "text" | "email" | "tel";
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  autoComplete?: string;
  placeholder?: string;
  maxLength: number;
  error?: string;
  warning?: string;
  showValidBadge?: boolean;
  indented?: boolean;
  onChange: (value: string) => void;
  onBlur?: () => void;
}

function InlineRowField({
  id,
  label,
  required = false,
  value,
  type = "text",
  inputMode,
  autoComplete,
  placeholder,
  maxLength,
  error,
  warning,
  showValidBadge = false,
  indented = false,
  onChange,
  onBlur,
}: InlineRowFieldProps) {
  const showWarningInsteadOfEmptyError = Boolean(warning && !value.trim());
  const feedbackId = showWarningInsteadOfEmptyError
    ? `${id}-warning`
    : error
    ? `${id}-error`
    : warning
    ? `${id}-warning`
    : undefined;

  return (
    <div className="grid grid-cols-1 items-start gap-1.5 sm:grid-cols-[225px_12px_1fr] md:grid-cols-[295px_12px_1fr] sm:items-start sm:gap-2">
      <label
        htmlFor={id}
        className={`text-sm text-[#111111] sm:pt-2 ${indented ? "sm:pl-5" : ""}`}
      >
        {label}
        {required && <span className="ml-1 text-[#DC2626]">*</span>}
      </label>
      <span
        aria-hidden="true"
        className="hidden text-sm text-[#111111] sm:block sm:pt-2"
      >
        {indented ? "" : ":"}
      </span>
      <div>
        <input
          id={id}
          type={type}
          inputMode={inputMode}
          autoComplete={autoComplete}
          placeholder={placeholder}
          maxLength={maxLength}
          value={value}
          aria-invalid={Boolean(error) && !showWarningInsteadOfEmptyError}
          aria-describedby={feedbackId}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          className={`min-h-[40px] w-full border bg-white px-3 py-1.5 text-sm text-[#111111] placeholder:text-[#8C8982] transition-colors focus:outline-none ${
            showWarningInsteadOfEmptyError
              ? "border-[#D97706] focus:border-[#D97706]"
              : error
              ? "border-[#DC2626] focus:border-[#DC2626]"
              : warning
              ? "border-[#D97706] focus:border-[#D97706]"
              : showValidBadge
              ? "border-[#15803D]/60 focus:border-[#111111]"
              : "border-[#D9D7D2] focus:border-[#111111]"
          }`}
        />
        <div aria-live="polite">
          {showWarningInsteadOfEmptyError ? (
            <p
              id={`${id}-warning`}
              role="status"
              className="mt-1 text-xs font-medium text-[#B45309]"
            >
              {warning}
            </p>
          ) : error ? (
            <p
              id={`${id}-error`}
              role="alert"
              className="mt-1 text-xs font-medium text-[#B91C1C]"
            >
              {error}
            </p>
          ) : warning ? (
            <p
              id={`${id}-warning`}
              role="status"
              className="mt-1 text-xs font-medium text-[#B45309]"
            >
              {warning}
            </p>
          ) : showValidBadge ? (
            <p className="mt-1 text-xs font-medium text-[#15803D]">
              Valid format
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

interface BlockTextAreaFieldProps {
  id: string;
  label: string;
  hint: string;
  required?: boolean;
  value: string;
  maxLength: number;
  error?: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
}

function BlockTextAreaField({
  id,
  label,
  hint,
  required = false,
  value,
  maxLength,
  error,
  onChange,
  onBlur,
}: BlockTextAreaFieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm text-[#111111]">
        {label}
        {required && <span className="ml-1 text-[#DC2626]">*</span>}
      </label>
      <textarea
        id={id}
        maxLength={maxLength}
        value={value}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        className={`min-h-[112px] w-full resize-y border bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#111111] transition-colors focus:outline-none ${
          error
            ? "border-[#DC2626] focus:border-[#DC2626]"
            : "border-[#D9D7D2] focus:border-[#111111]"
        }`}
      />
      <p className="text-xs italic text-[#595959]">{hint}</p>
      <div aria-live="polite">
        {error && (
          <p
            id={`${id}-error`}
            role="alert"
            className="text-xs font-medium text-[#B91C1C]"
          >
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

export default function BriefWizardForm() {
  const [step, setStep] = useState(1);
  const [highestStep, setHighestStep] = useState(1);
  const [form, setForm] = useState<ProjectBriefInput>(EMPTY_BRIEF_FORM);
  const [errors, setErrors] = useState<BriefFieldErrors>({});
  const [touched, setTouched] = useState<
    Partial<Record<keyof ProjectBriefInput, boolean>>
  >({});
  const [phoneInputWarning, setPhoneInputWarning] = useState("");
  const [budgetInputWarning, setBudgetInputWarning] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [previewingPdf, setPreviewingPdf] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitResult, setSubmitResult] = useState<BriefSubmitResult | null>(
    null
  );
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [draftSavedNotice, setDraftSavedNotice] = useState(false);
  const [honeypot, setHoneypot] = useState("");

  const cardTopRef = useRef<HTMLDivElement>(null);
  const hasRestoredRef = useRef(false);
  const previewBlobUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    const urls = previewBlobUrlsRef.current;
    return () => {
      for (const blobUrl of urls) {
        URL.revokeObjectURL(blobUrl);
      }
      urls.length = 0;
    };
  }, []);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      try {
        const raw = window.sessionStorage.getItem(BRIEF_DRAFT_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<StoredBriefDraft>;
          if (parsed && typeof parsed === "object" && parsed.form) {
            const restoredForm = sanitizeBriefInput(parsed.form);
            const requestedStep =
              typeof parsed.step === "number" &&
              Number.isInteger(parsed.step) &&
              parsed.step >= 1 &&
              parsed.step <= 5
                ? parsed.step
                : 1;

            let safeStep = 1;
            for (let s = 1; s < requestedStep; s++) {
              if (Object.keys(validateBriefStep(s, restoredForm)).length > 0) {
                break;
              }
              safeStep = s + 1;
            }

            const restoredErrors = validateFullBrief(restoredForm).errors;
            const restoredTouched: Partial<
              Record<keyof ProjectBriefInput, boolean>
            > = {};
            for (const key of Object.keys(restoredErrors) as Array<
              keyof ProjectBriefInput
            >) {
              const rawVal = restoredForm[key];
              if (
                (typeof rawVal === "string" && rawVal.trim().length > 0) ||
                safeStep < requestedStep
              ) {
                restoredTouched[key] = true;
              }
            }

            setForm(restoredForm);
            setStep(safeStep);
            setHighestStep(safeStep);
            setTouched(restoredTouched);
            if (hasAnyDraftInput(restoredForm)) {
              setDraftSavedNotice(true);
            }
          }
        }
      } catch {
        // Ignore malformed or restricted sessionStorage gracefully.
      } finally {
        hasRestoredRef.current = true;
      }
    });

    return () => window.cancelAnimationFrame(frameId);
  }, []);

  useEffect(() => {
    if (!hasRestoredRef.current) return;

    if (submitResult) {
      try {
        window.sessionStorage.removeItem(BRIEF_DRAFT_STORAGE_KEY);
      } catch {
        // Ignore storage access errors in restricted modes.
      }
      return;
    }

    const timer = window.setTimeout(() => {
      try {
        if (!hasAnyDraftInput(form) && step === 1) {
          window.sessionStorage.removeItem(BRIEF_DRAFT_STORAGE_KEY);
          setDraftSavedNotice(false);
          return;
        }
        const payload: StoredBriefDraft = { step, form };
        window.sessionStorage.setItem(
          BRIEF_DRAFT_STORAGE_KEY,
          JSON.stringify(payload)
        );
        setDraftSavedNotice(true);
      } catch {
        // Ignore storage quota or private-browsing errors cleanly.
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [form, step, submitResult]);

  function scrollCardToTop() {
    window.requestAnimationFrame(() => {
      const target = cardTopRef.current;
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

  function updateField<K extends keyof ProjectBriefInput>(
    key: K,
    value: ProjectBriefInput[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setSubmitError("");
    setConfirmingReset(false);
  }

  function markTouched<K extends keyof ProjectBriefInput>(key: K) {
    setTouched((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  }

  function handlePhoneChange(raw: string) {
    const sanitized = sanitizePhoneInput(raw);
    const rawDigitCount = raw.replace(/\D/g, "").length;
    if (rawDigitCount > 15) {
      setPhoneInputWarning("Maximum 15 digits allowed (ITU-T E.164 standard).");
    } else if (hasDisallowedPhoneChars(raw)) {
      setPhoneInputWarning(
        "Digits (0-9) and phone characters (+, -, spaces, parentheses) only."
      );
    } else {
      setPhoneInputWarning("");
    }
    updateField("telepon", sanitized);
  }

  function handleBudgetChange(raw: string) {
    const sanitized = sanitizeDigitsInput(raw, 15);
    if (sanitized !== raw) {
      setBudgetInputWarning(
        "Numbers only (0-9). Letters and symbols are not allowed."
      );
    } else {
      setBudgetInputWarning("");
    }
    if (sanitized.length > 0 && Number(sanitized) <= 0) {
      markTouched("anggaran");
    }
    updateField("anggaran", sanitized);
  }

  const liveStepErrors = step <= 4 ? validateBriefStep(step, form) : {};
  const visibleErrors: BriefFieldErrors = { ...liveStepErrors };
  for (const key of Object.keys(visibleErrors) as Array<keyof BriefFieldErrors>) {
    if (!touched[key] && !errors[key]) {
      delete visibleErrors[key];
    }
  }
  for (const key of Object.keys(errors) as Array<keyof BriefFieldErrors>) {
    if (errors[key] && !visibleErrors[key]) {
      visibleErrors[key] = errors[key];
    }
  }

  const isCurrentStepValid =
    step === 5 || Object.keys(liveStepErrors).length === 0;
  const fullBriefValidationErrors = validateFullBrief(form).errors;
  const isFullBriefValid = Object.keys(fullBriefValidationErrors).length === 0;
  const missingStepSummary = summarizeInvalidFieldLabels(liveStepErrors);
  const missingFullSummary = summarizeInvalidFieldLabels(
    fullBriefValidationErrors
  );

  function handleResetDraft() {
    try {
      window.sessionStorage.removeItem(BRIEF_DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage access errors.
    }
    setForm(EMPTY_BRIEF_FORM);
    setStep(1);
    setHighestStep(1);
    setErrors({});
    setTouched({});
    setPhoneInputWarning("");
    setBudgetInputWarning("");
    setSubmitError("");
    setConfirmingReset(false);
    setDraftSavedNotice(false);
    scrollCardToTop();
  }

  function handleStartNewBrief() {
    setSubmitResult(null);
    setHoneypot("");
    handleResetDraft();
  }

  function handleNext() {
    const stepErrors = validateBriefStep(step, form);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      scrollCardToTop();
      return;
    }
    setErrors({});
    const nextStep = Math.min(5, step + 1);
    setStep(nextStep);
    setHighestStep((prev) => Math.max(prev, nextStep));
    scrollCardToTop();
  }

  function handlePrev() {
    setErrors({});
    setSubmitError("");
    setStep((prev) => Math.max(1, prev - 1));
    scrollCardToTop();
  }

  function jumpToStep(targetStep: number) {
    if (targetStep < 1 || targetStep > 5) return;
    if (targetStep < step) {
      setErrors({});
      setStep(targetStep);
      scrollCardToTop();
      return;
    }
    for (let s = step; s < targetStep; s++) {
      const stepErrors = validateBriefStep(s, form);
      if (Object.keys(stepErrors).length > 0) {
        setStep(s);
        setErrors(stepErrors);
        scrollCardToTop();
        return;
      }
    }
    setErrors({});
    setStep(targetStep);
    setHighestStep((prev) => Math.max(prev, targetStep));
    scrollCardToTop();
  }

  async function handlePreviewLocalPdf() {
    if (previewingPdf || downloadingPdf) return;
    // Open tab synchronously inside the click gesture so Safari/mobile browsers do not block the PDF preview tab.
    const previewTab = window.open("", "_blank");
    setPreviewingPdf(true);
    try {
      const pdfBytes = await generateBriefPdfBytes(form);
      openPdfPreviewTab(
        pdfBytes,
        buildBriefPdfFilename(form),
        previewTab,
        (url) => {
          previewBlobUrlsRef.current.push(url);
        }
      );
    } catch (err) {
      if (previewTab && !previewTab.closed) {
        previewTab.close();
      }
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Unable to generate PDF preview. Please try again."
      );
    } finally {
      setPreviewingPdf(false);
    }
  }

  async function handleDownloadLocalPdf(referenceCode?: string) {
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    try {
      const pdfBytes = await generateBriefPdfBytes(form, { referenceCode });
      downloadPdfBlob(pdfBytes, buildBriefPdfFilename(form));
    } finally {
      setDownloadingPdf(false);
    }
  }

  async function handleCopySummary() {
    if (!submitResult) return;
    const text = buildBriefShareText(form, {
      referenceCode: submitResult.referenceCode,
      pdfUrl: submitResult.pdfUrl,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "absolute";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2500);
    }
  }

  async function handleSubmitBrief() {
    if (submitting) return;

    for (let s = 1; s <= 4; s++) {
      const stepErrors = validateBriefStep(s, form);
      if (Object.keys(stepErrors).length > 0) {
        setStep(s);
        setErrors(stepErrors);
        scrollCardToTop();
        return;
      }
    }

    setSubmitting(true);
    setSubmitError("");

    try {
      const response = await fetch("/api/brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, tujuan_kirim: "both", _hp: honeypot }),
      });

      const payload = (await response.json()) as
        | ({ ok: true } & BriefSubmitResult)
        | { ok: false; error?: string; fieldErrors?: BriefFieldErrors };

      if (!response.ok || !payload.ok) {
        if (!payload.ok && payload.fieldErrors) {
          setErrors(payload.fieldErrors);
          const serverTouched: Partial<Record<keyof ProjectBriefInput, boolean>> =
            {};
          let earliestStep = step;
          for (const key of Object.keys(payload.fieldErrors) as Array<
            keyof ProjectBriefInput
          >) {
            serverTouched[key] = true;
            const ownerStep = BRIEF_FIELD_STEP_MAP[key];
            if (ownerStep && ownerStep < earliestStep) {
              earliestStep = ownerStep;
            }
          }
          setTouched((prev) => ({ ...prev, ...serverTouched }));
          setStep(earliestStep);
        }
        throw new Error(
          (!payload.ok && payload.error) ||
            "Unable to process your project brief. Please try again."
        );
      }

      try {
        window.sessionStorage.removeItem(BRIEF_DRAFT_STORAGE_KEY);
      } catch {
        // Ignore storage access errors.
      }
      setDraftSavedNotice(false);
      setSubmitResult(payload);

      const pdfBytes = await generateBriefPdfBytes(form, {
        referenceCode: payload.referenceCode,
      });
      downloadPdfBlob(pdfBytes, payload.pdfFilename);

      scrollCardToTop();
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while submitting the form."
      );
      scrollCardToTop();
    } finally {
      setSubmitting(false);
    }
  }

  if (submitResult) {
    return (
      <div
        ref={cardTopRef}
        className="scroll-mt-24 border border-[#111111] bg-white p-6 sm:p-10"
      >
        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#8F4A2E]">
          Brief Received &amp; Processed
        </p>
        <h2 className="mt-2 text-2xl font-normal tracking-[-0.02em] text-[#111111] sm:text-3xl">
          Thank you, {form.nama}.
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#595959]">
          Your project brief has been received by Wikan, and a PDF copy has been
          downloaded to your device. Wikan will review your brief personally and
          respond within 1-2 business days.
        </p>

        <div className="mt-6 space-y-3 border-y border-[#E5E3DE] py-5 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F7F6F3] px-4 py-3">
            <div>
              <p className="font-medium text-[#111111]">
                Email Delivery Status
              </p>
              <p className="mt-0.5 text-xs text-[#595959]">
                {submitResult.emailStatus === "sent"
                  ? "Your complete brief along with the PDF attachment has been automatically sent to Wikan (wikanpithamaha03@gmail.com)."
                  : submitResult.emailConfigured
                  ? `Automatic email delivery encountered an error (${
                      submitResult.emailErrorMessage ?? "SMTP error"
                    }). You can open Gmail Compose below and attach the downloaded PDF file.`
                  : "Automatic email server delivery is not configured yet. You can open Gmail Compose below and attach the downloaded PDF file."}
              </p>
            </div>
            {submitResult.emailStatus === "sent" ? (
              <span className="border border-[#15803D] bg-[#F0FDF4] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.08em] text-[#166534]">
                Sent Automatically
              </span>
            ) : (
              <a
                href={submitResult.gmailComposeUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[40px] items-center border border-[#111111] bg-white px-4 text-xs font-medium uppercase tracking-[0.08em] text-[#111111] hover:bg-[#111111] hover:text-white"
              >
                Open Gmail Compose
              </a>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F7F6F3] px-4 py-3">
            <div>
              <p className="font-medium text-[#111111]">
                Direct Chat on WhatsApp (Optional)
              </p>
              <p className="mt-0.5 text-xs text-[#595959]">
                {submitResult.pdfUrl
                  ? "Need a quick discussion or want to share site photos? Continue directly on WhatsApp with your brief summary and PDF link."
                  : "Need a quick discussion or want to share site photos? Continue directly on WhatsApp with Wikan."}
              </p>
            </div>
            <a
              href={submitResult.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[40px] items-center bg-[#111111] px-4 text-xs font-medium uppercase tracking-[0.08em] text-white hover:bg-[#8F4A2E]"
            >
              Chat on WhatsApp
            </a>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => handleDownloadLocalPdf(submitResult.referenceCode)}
            disabled={downloadingPdf}
            className="inline-flex min-h-[44px] items-center justify-center border border-[#111111] bg-[#111111] px-5 text-xs font-medium uppercase tracking-[0.1em] text-white transition-colors hover:bg-[#8F4A2E] cursor-pointer"
          >
            {downloadingPdf ? "Preparing PDF..." : "Download PDF Again"}
          </button>

          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex min-h-[44px] items-center justify-center border border-[#111111] bg-white px-5 text-xs font-medium uppercase tracking-[0.1em] text-[#111111] transition-colors hover:bg-[#F7F6F3] cursor-pointer"
          >
            {copiedSummary ? "Summary Copied" : "Copy Text Summary"}
          </button>

          <button
            type="button"
            onClick={handleStartNewBrief}
            className="inline-flex min-h-[44px] items-center justify-center border border-[#D9D7D2] bg-[#F7F6F3] px-5 text-xs font-medium uppercase tracking-[0.1em] text-[#111111] transition-colors hover:border-[#111111] hover:bg-[#ECEAE4] cursor-pointer"
          >
            Submit Another Brief
          </button>

          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center px-3 text-xs font-medium uppercase tracking-[0.1em] text-[#595959] underline underline-offset-4 hover:text-[#111111]"
          >
            Return to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div ref={cardTopRef} className="scroll-mt-24 space-y-6">
      <nav
        aria-label="Client information form steps"
        className="grid grid-cols-2 gap-2 sm:grid-cols-5"
      >
        {STEP_DEFINITIONS.map((item) => {
          const isCurrent = item.number === step;
          const isDone =
            !isCurrent &&
            item.number <= 4 &&
            (item.number < step || item.number < highestStep) &&
            Object.keys(validateBriefStep(item.number, form)).length === 0;
          const canReach = (() => {
            if (item.number <= step) return true;
            for (let s = 1; s < item.number; s++) {
              if (Object.keys(validateBriefStep(s, form)).length > 0) {
                return false;
              }
            }
            return true;
          })();
          return (
            <button
              key={item.number}
              type="button"
              disabled={!canReach}
              onClick={() => jumpToStep(item.number)}
              className={`border px-3 py-2.5 text-left transition-colors duration-200 ${
                item.number === 5 ? "col-span-2 sm:col-span-1" : ""
              } ${
                !canReach
                  ? "cursor-not-allowed border-[#E5E3DE] bg-[#FAF9F7] text-[#9A9790] opacity-75"
                  : isCurrent
                  ? "cursor-pointer border-[#111111] bg-[#111111] text-white"
                  : isDone
                  ? "cursor-pointer border-[#111111] bg-[#F7F6F3] text-[#111111] hover:bg-[#ECEAE4]"
                  : "cursor-pointer border-[#E5E3DE] bg-white text-[#595959] hover:border-[#B5B2AC]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`block text-[10px] font-medium uppercase tracking-[0.12em] ${
                    isCurrent ? "text-[#D89A7E]" : "text-[#8F4A2E]"
                  }`}
                >
                  Step 0{item.number}
                </span>
                {isDone && (
                  <span
                    aria-hidden="true"
                    className="arch-step-check-badge inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center border border-[#8F4A2E] bg-[#8F4A2E] text-white"
                  >
                    <svg
                      width="11"
                      height="11"
                      viewBox="0 0 16 16"
                      fill="none"
                      className="block"
                    >
                      <path
                        d="M3 8.5L6.5 12L13 4.5"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="square"
                        strokeLinejoin="miter"
                        className="arch-step-check-path"
                      />
                    </svg>
                  </span>
                )}
              </div>
              <span className="mt-1 block truncate text-xs font-medium">
                {item.short}
                <span className="sr-only">
                  {isDone ? " (completed)" : isCurrent ? " (current step)" : ""}
                </span>
              </span>
            </button>
          );
        })}
      </nav>

      <div className="border border-[#E5E3DE] bg-white p-5 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed -left-[9999px] top-0 h-0 w-0 overflow-hidden opacity-0"
        >
          <label htmlFor="brief-company-website">Company Website</label>
          <input
            id="brief-company-website"
            name="company_website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-[#111111] pb-3">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#8F4A2E]">
              Step 0{step} of 05
            </p>
            <h2 className="mt-1 text-base font-semibold uppercase tracking-[0.04em] text-[#111111]">
              CLIENT INFORMATION FORM / FORMULIR INFORMASI KLIEN
            </h2>
          </div>

          {(draftSavedNotice || hasAnyDraftInput(form)) && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {draftSavedNotice && (
                <span className="text-[#595959]">
                  Draft saved in this browser tab
                </span>
              )}
              {confirmingReset ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleResetDraft}
                    className="border border-[#B91C1C] bg-[#B91C1C] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-white cursor-pointer"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingReset(false)}
                    className="border border-[#D9D7D2] bg-white px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[#595959] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingReset(true)}
                  className="border border-[#D9D7D2] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[#595959] hover:border-[#111111] hover:text-[#111111] cursor-pointer"
                >
                  Reset Form
                </button>
              )}
            </div>
          )}
        </div>

        {submitError && (
          <div
            role="alert"
            className="mb-6 border border-[#DC2626] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
          >
            {submitError}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-8">
            <section className="space-y-3.5">
              <h3 className="text-sm font-bold uppercase tracking-[0.04em] text-[#111111]">
                GENERAL INFORMATION / INFORMASI UMUM
              </h3>
              <div className="space-y-3 sm:pl-3">
                <InlineRowField
                  id="brief-nama"
                  label="Name / Nama"
                  required
                  autoComplete="name"
                  placeholder="Full name"
                  maxLength={120}
                  value={form.nama}
                  error={visibleErrors.nama}
                  onChange={(val) => updateField("nama", val)}
                  onBlur={() => markTouched("nama")}
                />
                <InlineRowField
                  id="brief-alamat"
                  label="Address / Alamat"
                  required
                  autoComplete="street-address"
                  placeholder="Street address, city"
                  maxLength={300}
                  value={form.alamat}
                  error={visibleErrors.alamat}
                  onChange={(val) => updateField("alamat", val)}
                  onBlur={() => markTouched("alamat")}
                />
                <InlineRowField
                  id="brief-telepon"
                  label="Phone / Telepon"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+62 812-3456-7890"
                  required
                  maxLength={24}
                  value={form.telepon}
                  error={visibleErrors.telepon}
                  warning={phoneInputWarning}
                  showValidBadge={
                    Boolean(form.telepon.trim()) && !liveStepErrors.telepon
                  }
                  onChange={handlePhoneChange}
                  onBlur={() => {
                    setPhoneInputWarning("");
                    markTouched("telepon");
                  }}
                />
                <InlineRowField
                  id="brief-email"
                  label="Email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="name@domain.com"
                  required
                  maxLength={254}
                  value={form.email}
                  error={visibleErrors.email}
                  showValidBadge={
                    Boolean(form.email.trim()) && !liveStepErrors.email
                  }
                  onChange={(val) => updateField("email", val)}
                  onBlur={() => markTouched("email")}
                />
              </div>
            </section>

            <section className="space-y-3.5">
              <h3 className="text-sm font-bold uppercase tracking-[0.04em] text-[#111111]">
                PROJECT INFORMATION / INFORMASI PROYEK
              </h3>
              <div className="space-y-3 sm:pl-3">
                <InlineRowField
                  id="brief-lokasi"
                  label="Project Location / Lokasi Proyek"
                  required
                  placeholder="City or site address"
                  maxLength={200}
                  value={form.lokasi_proyek}
                  error={visibleErrors.lokasi_proyek}
                  onChange={(val) => updateField("lokasi_proyek", val)}
                  onBlur={() => markTouched("lokasi_proyek")}
                />
                <InlineRowField
                  id="brief-luas"
                  label="Land Area (m²) / Luas Lahan (M²)"
                  required
                  placeholder="e.g., 250 m²"
                  maxLength={80}
                  value={form.luas_lahan}
                  error={visibleErrors.luas_lahan}
                  onChange={(val) => updateField("luas_lahan", val)}
                  onBlur={() => markTouched("luas_lahan")}
                />
                <InlineRowField
                  id="brief-ukuran"
                  label="Land Dimensions / Ukuran Lahan"
                  required
                  placeholder="e.g., 10m x 25m"
                  maxLength={80}
                  value={form.ukuran_lahan}
                  error={visibleErrors.ukuran_lahan}
                  onChange={(val) => updateField("ukuran_lahan", val)}
                  onBlur={() => markTouched("ukuran_lahan")}
                />
                <InlineRowField
                  id="brief-anggaran"
                  label="Estimated Budget / Anggaran (Estimasi)"
                  type="text"
                  inputMode="numeric"
                  required
                  placeholder="e.g., 1500000000"
                  maxLength={15}
                  value={form.anggaran}
                  error={visibleErrors.anggaran}
                  warning={budgetInputWarning}
                  showValidBadge={
                    Boolean(form.anggaran.trim()) && !liveStepErrors.anggaran
                  }
                  onChange={handleBudgetChange}
                  onBlur={() => {
                    setBudgetInputWarning("");
                    markTouched("anggaran");
                  }}
                />
              </div>
            </section>
          </div>
        )}

        {step === 2 && (
          <section className="space-y-6">
            <h3 className="text-sm font-bold uppercase tracking-[0.04em] text-[#111111]">
              NEEDS &amp; PREFERENCES / KEBUTUHAN DAN PREFERENSI
            </h3>

            <div className="space-y-3 sm:pl-3">
              <p className="text-sm text-[#111111]">
                Building User Capacity / Kapasitas Pengguna bangunan :
              </p>
              <InlineRowField
                id="brief-pengelola"
                label="Management / Pengelola"
                required
                placeholder="e.g., 10 staff"
                indented
                maxLength={80}
                value={form.kapasitas_pengelola}
                error={visibleErrors.kapasitas_pengelola}
                onChange={(val) => updateField("kapasitas_pengelola", val)}
                onBlur={() => markTouched("kapasitas_pengelola")}
              />
              <InlineRowField
                id="brief-non-pengelola"
                label="Non-Management / Non - Pengelola"
                required
                placeholder="e.g., 60 visitors / guests"
                indented
                maxLength={80}
                value={form.kapasitas_non_pengelola}
                error={visibleErrors.kapasitas_non_pengelola}
                onChange={(val) => updateField("kapasitas_non_pengelola", val)}
                onBlur={() => markTouched("kapasitas_non_pengelola")}
              />

              <div className="space-y-6 pt-2">
                <BlockTextAreaField
                  id="brief-gaya"
                  label="Desired Architectural Style / Gaya Arsitektur yang Diinginkan :"
                  hint="(Example: Contemporary, modern, minimalist, classic, color palette, materials, etc.)"
                  required
                  maxLength={1000}
                  value={form.gaya_arsitektur}
                  error={visibleErrors.gaya_arsitektur}
                  onChange={(val) => updateField("gaya_arsitektur", val)}
                  onBlur={() => markTouched("gaya_arsitektur")}
                />

                <BlockTextAreaField
                  id="brief-ruang"
                  label="Space Requirements / Kebutuhan Ruang :"
                  hint="(Example: kitchen, lobby, lounge, dining area, list along with room capacities, etc.)"
                  required
                  maxLength={1500}
                  value={form.kebutuhan_ruang}
                  error={visibleErrors.kebutuhan_ruang}
                  onChange={(val) => updateField("kebutuhan_ruang", val)}
                  onBlur={() => markTouched("kebutuhan_ruang")}
                />

                <BlockTextAreaField
                  id="brief-fasilitas"
                  label="Desired Facilities / Fasilitas yang Diinginkan :"
                  hint="(Example: swimming pool, garden, terrace, list with additional notes if needed, etc.)"
                  required
                  maxLength={1500}
                  value={form.fasilitas}
                  error={visibleErrors.fasilitas}
                  onChange={(val) => updateField("fasilitas", val)}
                  onBlur={() => markTouched("fasilitas")}
                />
              </div>
            </div>
          </section>
        )}

        {step === 3 && (
          <div className="space-y-8">
            <section className="space-y-5">
              <h3 className="text-sm font-bold text-[#111111]">
                Target Market &amp; Branding
              </h3>
              <div className="space-y-6 sm:pl-3">
                <BlockTextAreaField
                  id="brief-target-market"
                  label="Target Market Description / Deskripsi Target market :"
                  hint="(Example: young adults / students who enjoy hanging out, nearby office workers, etc.)"
                  required
                  maxLength={1200}
                  value={form.target_market}
                  error={visibleErrors.target_market}
                  onChange={(val) => updateField("target_market", val)}
                  onBlur={() => markTouched("target_market")}
                />

                <BlockTextAreaField
                  id="brief-branding"
                  label="Building & Management Branding / Branding Bangunan & Pengelola :"
                  hint="(Example: a space reflecting young people who enjoy outdoor activities, etc.)"
                  required
                  maxLength={1200}
                  value={form.branding_bangunan}
                  error={visibleErrors.branding_bangunan}
                  onChange={(val) => updateField("branding_bangunan", val)}
                  onBlur={() => markTouched("branding_bangunan")}
                />

                <BlockTextAreaField
                  id="brief-harga"
                  label="Service / Product Price Range / Kisaran Harga Servis/Produk :"
                  hint="(Example: room rate IDR 200k-500k/night, beverage menu IDR 20k-50k, etc.)"
                  required
                  maxLength={1000}
                  value={form.kisaran_harga}
                  error={visibleErrors.kisaran_harga}
                  onChange={(val) => updateField("kisaran_harga", val)}
                  onBlur={() => markTouched("kisaran_harga")}
                />
              </div>
            </section>

            <section className="space-y-5">
              <h3 className="text-sm font-bold uppercase tracking-[0.04em] text-[#111111]">
                PROJECT EXPECTATIONS / HARAPAN TERHADAP PROYEK
              </h3>
              <div className="space-y-6 sm:pl-3">
                <BlockTextAreaField
                  id="brief-nilai"
                  label="What do you value most in building design? / Apa yang paling Anda nilai dalam desain bangunan?"
                  hint="(Example: comfort, aesthetics, functionality, sustainability, etc.)"
                  required
                  maxLength={1200}
                  value={form.nilai_desain}
                  error={visibleErrors.nilai_desain}
                  onChange={(val) => updateField("nilai_desain", val)}
                  onBlur={() => markTouched("nilai_desain")}
                />

                <BlockTextAreaField
                  id="brief-aspek"
                  label="Are there specific aspects you would like to highlight in your home design? / Apakah ada aspek khusus yang ingin Anda soroti dalam desain rumah Anda?"
                  hint="(Example: natural views, daylighting, etc.)"
                  required
                  maxLength={1200}
                  value={form.aspek_khusus}
                  error={visibleErrors.aspek_khusus}
                  onChange={(val) => updateField("aspek_khusus", val)}
                  onBlur={() => markTouched("aspek_khusus")}
                />
              </div>
            </section>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-8">
            <section className="space-y-5">
              <h3 className="text-sm font-bold uppercase tracking-[0.04em] text-[#111111]">
                ADDITIONAL NOTES / CATATAN TAMBAHAN
              </h3>
              <div className="space-y-6 sm:pl-3">
                <BlockTextAreaField
                  id="brief-referensi"
                  label="Project References / Referensi proyek :"
                  hint="(Please include image links or articles if available)"
                  required
                  maxLength={1000}
                  value={form.referensi_proyek}
                  error={visibleErrors.referensi_proyek}
                  onChange={(val) => updateField("referensi_proyek", val)}
                  onBlur={() => markTouched("referensi_proyek")}
                />

                <BlockTextAreaField
                  id="brief-catatan"
                  label="Client Comments or Special Requests / Komentar atau permintaan khusus dari klien :"
                  hint="(Example: focus floor area on main spaces such as family room and dining room, keep living room compact, etc.)"
                  required
                  maxLength={1500}
                  value={form.catatan_khusus}
                  error={visibleErrors.catatan_khusus}
                  onChange={(val) => updateField("catatan_khusus", val)}
                  onBlur={() => markTouched("catatan_khusus")}
                />
              </div>
            </section>

            <section className="space-y-4 border-t border-[#E5E3DE] pt-6">
              <h3 className="text-sm font-bold uppercase tracking-[0.04em] text-[#111111]">
                CLIENT APPROVAL / PERSETUJUAN KLIEN
              </h3>
              <div className="sm:pl-3 space-y-2">
                <p className="text-sm text-[#111111]">
                  Client Signature / Tanda Tangan klien{" "}
                  <span className="text-xs text-[#595959]">(Optional)</span> :
                </p>
                <SignaturePad
                  value={form.signature_data_url}
                  onChange={(url) => {
                    markTouched("signature_data_url");
                    updateField("signature_data_url", url);
                  }}
                />
                {visibleErrors.signature_data_url && (
                  <p role="alert" className="text-xs font-medium text-[#B91C1C]">
                    {visibleErrors.signature_data_url}
                  </p>
                )}
              </div>
            </section>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-6">
            <div className="grid gap-4 border border-[#E5E3DE] bg-[#F7F6F3] p-4 sm:grid-cols-2 sm:p-5">
              <div>
                <p className="text-[11px] uppercase tracking-[0.08em] text-[#595959]">
                  General Information
                </p>
                <p className="mt-1 text-sm font-medium text-[#111111]">
                  {form.nama}
                </p>
                <p className="text-xs text-[#595959]">
                  {form.telepon} · {form.email}
                </p>
                <p className="mt-1 text-xs text-[#595959]">{form.alamat}</p>
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-[0.08em] text-[#595959]">
                  Project Information
                </p>
                <p className="mt-1 text-sm font-medium text-[#111111]">
                  {form.lokasi_proyek}
                </p>
                <p className="text-xs text-[#595959]">
                  Land Area: {form.luas_lahan}
                  {form.ukuran_lahan ? ` (${form.ukuran_lahan})` : ""}
                </p>
                <p className="text-xs text-[#595959]">
                  Estimated Budget: {form.anggaran}
                </p>
              </div>

              <div className="sm:col-span-2 border-t border-[#E5E3DE] pt-3 text-xs text-[#333333] space-y-1.5">
                <p>
                  <strong>User Capacity:</strong> Management:{" "}
                  {form.kapasitas_pengelola || "-"} | Non-Management:{" "}
                  {form.kapasitas_non_pengelola || "-"}
                </p>
                <p>
                  <strong>Architectural Style:</strong> {form.gaya_arsitektur}
                </p>
                <p>
                  <strong>Space Requirements:</strong> {form.kebutuhan_ruang}
                </p>
                {form.fasilitas && (
                  <p>
                    <strong>Facilities:</strong> {form.fasilitas}
                  </p>
                )}
                <p>
                  <strong>Target Market:</strong> {form.target_market}
                </p>
                <p>
                  <strong>Design Values:</strong> {form.nilai_desain}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E3DE] pt-4 text-xs text-[#595959]">
              <span>
                You can preview the PDF document in a new tab before sending.
              </span>
              <button
                type="button"
                disabled={previewingPdf || downloadingPdf}
                onClick={handlePreviewLocalPdf}
                className="border border-[#111111] px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[#111111] hover:bg-[#111111] hover:text-white disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                {previewingPdf ? "Opening Preview..." : "Preview PDF"}
              </button>
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E3DE] pt-6">
          {step > 1 ? (
            <button
              type="button"
              disabled={submitting}
              onClick={handlePrev}
              className="inline-flex min-h-[44px] items-center justify-center border border-[#111111] bg-white px-5 text-xs font-medium uppercase tracking-[0.1em] text-[#111111] transition-colors hover:bg-[#F7F6F3] disabled:opacity-50 cursor-pointer"
            >
              Back
            </button>
          ) : (
            <Link
              href="/#contact"
              className="inline-flex min-h-[44px] items-center text-xs font-medium uppercase tracking-[0.1em] text-[#595959] underline underline-offset-4 hover:text-[#111111]"
            >
              Back to Home
            </Link>
          )}

          {step < 5 ? (
            <div className="flex flex-wrap items-center gap-3">
              {!isCurrentStepValid && (
                <p className="text-xs text-[#595959]">
                  {missingStepSummary
                    ? `Complete/fix: ${missingStepSummary}`
                    : "Complete all required fields accurately to continue."}
                </p>
              )}
              <button
                type="button"
                disabled={!isCurrentStepValid}
                onClick={handleNext}
                className="inline-flex min-h-[44px] items-center justify-center bg-[#111111] px-6 text-xs font-medium uppercase tracking-[0.1em] text-white transition-colors hover:bg-[#8F4A2E] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                Next
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              {!isFullBriefValid && !submitting && (
                <p className="text-xs text-[#595959]">
                  {missingFullSummary
                    ? `Complete/fix before sending: ${missingFullSummary}`
                    : "Some required brief fields still need attention before sending."}
                </p>
              )}
              <button
                type="button"
                disabled={submitting || !isFullBriefValid}
                onClick={handleSubmitBrief}
                className="inline-flex min-h-[44px] items-center justify-center bg-[#111111] px-6 text-xs font-medium uppercase tracking-[0.1em] text-white transition-colors hover:bg-[#8F4A2E] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                {submitting ? "Sending Brief..." : "Submit Brief"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
