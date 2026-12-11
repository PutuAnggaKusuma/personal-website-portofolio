import { STUDIO_CONTACT } from "@/lib/contact";
import {
  validateEmailAddress,
  validateNumericBudget,
  validatePhoneNumber,
} from "@/lib/form-validators";
import type {
  BriefDeliveryMethod,
  BriefFieldErrors,
  BriefProjectType,
  ProjectBriefInput,
} from "@/types/brief";

export const MAX_SIGNATURE_DATA_URL_LENGTH = 300_000;

export const EMPTY_BRIEF_FORM: ProjectBriefInput = {
  jenis_proyek: "komersial",
  nama: "",
  alamat: "",
  telepon: "",
  email: "",
  lokasi_proyek: "",
  luas_lahan: "",
  ukuran_lahan: "",
  anggaran: "",
  kapasitas_pengelola: "",
  kapasitas_non_pengelola: "",
  gaya_arsitektur: "",
  kebutuhan_ruang: "",
  fasilitas: "",
  target_market: "",
  branding_bangunan: "",
  kisaran_harga: "",
  nilai_desain: "",
  aspek_khusus: "",
  referensi_proyek: "",
  catatan_khusus: "",
  signature_data_url: "",
  tujuan_kirim: "both",
};

function cleanString(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

export function isValidBriefProjectType(
  value: unknown
): value is BriefProjectType {
  return value === "komersial" || value === "residensial";
}

export function isValidDeliveryMethod(
  value: unknown
): value is BriefDeliveryMethod {
  return value === "whatsapp" || value === "gmail" || value === "both";
}

export function isValidPngDataUrl(value: string): boolean {
  if (!value) return true;
  if (value.length > MAX_SIGNATURE_DATA_URL_LENGTH) return false;
  return /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(value);
}

export function sanitizeBriefInput(
  raw: Partial<Record<keyof ProjectBriefInput, unknown>>
): ProjectBriefInput {
  const jenisProyek: BriefProjectType = isValidBriefProjectType(raw.jenis_proyek)
    ? raw.jenis_proyek
    : "komersial";
  const tujuanKirim: BriefDeliveryMethod = isValidDeliveryMethod(raw.tujuan_kirim)
    ? raw.tujuan_kirim
    : "both";
  const signatureRaw =
    typeof raw.signature_data_url === "string"
      ? raw.signature_data_url.trim()
      : "";

  return {
    jenis_proyek: jenisProyek,
    nama: cleanString(raw.nama, 120),
    alamat: cleanString(raw.alamat, 300),
    telepon: cleanString(raw.telepon, 24),
    email: cleanString(raw.email, 254),
    lokasi_proyek: cleanString(raw.lokasi_proyek, 200),
    luas_lahan: cleanString(raw.luas_lahan, 80),
    ukuran_lahan: cleanString(raw.ukuran_lahan, 80),
    anggaran: cleanString(raw.anggaran, 120),
    kapasitas_pengelola: cleanString(raw.kapasitas_pengelola, 80),
    kapasitas_non_pengelola: cleanString(raw.kapasitas_non_pengelola, 80),
    gaya_arsitektur: cleanString(raw.gaya_arsitektur, 1000),
    kebutuhan_ruang: cleanString(raw.kebutuhan_ruang, 1500),
    fasilitas: cleanString(raw.fasilitas, 1500),
    target_market: cleanString(raw.target_market, 1200),
    branding_bangunan: cleanString(raw.branding_bangunan, 1200),
    kisaran_harga: cleanString(raw.kisaran_harga, 1000),
    nilai_desain: cleanString(raw.nilai_desain, 1200),
    aspek_khusus: cleanString(raw.aspek_khusus, 1200),
    referensi_proyek: cleanString(raw.referensi_proyek, 1000),
    catatan_khusus: cleanString(raw.catatan_khusus, 1500),
    signature_data_url: signatureRaw,
    tujuan_kirim: tujuanKirim,
  };
}

export function validateBriefStep(
  step: number,
  input: ProjectBriefInput
): BriefFieldErrors {
  const cleaned = sanitizeBriefInput(input);
  const errors: BriefFieldErrors = {};

  if (step === 1) {
    if (!cleaned.nama) errors.nama = "Name is required.";
    if (!cleaned.alamat) errors.alamat = "Address is required.";
    const phoneError = validatePhoneNumber(cleaned.telepon);
    if (phoneError) errors.telepon = phoneError;
    const emailError = validateEmailAddress(cleaned.email, "en");
    if (emailError) errors.email = emailError;
    if (!cleaned.lokasi_proyek) {
      errors.lokasi_proyek = "Project location is required.";
    }
    if (!cleaned.luas_lahan) {
      errors.luas_lahan = "Land area is required.";
    }
    if (!cleaned.ukuran_lahan) {
      errors.ukuran_lahan = "Land dimensions are required.";
    }
    const budgetError = validateNumericBudget(cleaned.anggaran);
    if (budgetError) {
      errors.anggaran = budgetError;
    }
  }

  if (step === 2) {
    if (!cleaned.kapasitas_pengelola) {
      errors.kapasitas_pengelola = "Management user capacity is required.";
    }
    if (!cleaned.kapasitas_non_pengelola) {
      errors.kapasitas_non_pengelola =
        "Non-management user capacity is required.";
    }
    if (!cleaned.gaya_arsitektur) {
      errors.gaya_arsitektur = "Desired architectural style is required.";
    }
    if (!cleaned.kebutuhan_ruang) {
      errors.kebutuhan_ruang = "Space requirements are required.";
    }
    if (!cleaned.fasilitas) {
      errors.fasilitas = "Desired facilities are required.";
    }
  }

  if (step === 3) {
    if (!cleaned.target_market) {
      errors.target_market = "Target market description is required.";
    }
    if (!cleaned.branding_bangunan) {
      errors.branding_bangunan =
        "Building and management branding is required.";
    }
    if (!cleaned.kisaran_harga) {
      errors.kisaran_harga = "Service or product price range is required.";
    }
    if (!cleaned.nilai_desain) {
      errors.nilai_desain =
        "Please describe what you value most in the building design.";
    }
    if (!cleaned.aspek_khusus) {
      errors.aspek_khusus =
        "Please describe specific design aspects you want to highlight.";
    }
  }

  if (step === 4) {
    if (!cleaned.referensi_proyek) {
      errors.referensi_proyek = "Project references are required.";
    }
    if (!cleaned.catatan_khusus) {
      errors.catatan_khusus =
        "Client comments or special requests are required.";
    }
    if (!isValidPngDataUrl(cleaned.signature_data_url)) {
      errors.signature_data_url =
        "Invalid signature format. Please clear and draw your signature again.";
    }
  }

  return errors;
}

export function validateFullBrief(
  raw: Partial<Record<keyof ProjectBriefInput, unknown>>
): {
  cleaned: ProjectBriefInput;
  errors: BriefFieldErrors;
} {
  const cleaned = sanitizeBriefInput(raw);
  const errors: BriefFieldErrors = {
    ...validateBriefStep(1, cleaned),
    ...validateBriefStep(2, cleaned),
    ...validateBriefStep(3, cleaned),
    ...validateBriefStep(4, cleaned),
  };

  return { cleaned, errors };
}

function truncateLine(text: string, maxLen: number): string {
  const singleLine = text.replace(/\s+/g, " ").trim();
  if (!singleLine) return "-";
  if (singleLine.length <= maxLen) return singleLine;
  return `${singleLine.slice(0, maxLen - 3)}...`;
}

export function buildBriefShareText(
  brief: ProjectBriefInput,
  options?: {
    referenceCode?: string;
    pdfUrl?: string | null;
  }
): string {
  const lines = [
    "Hello Wikan,",
    "",
    "I have submitted a new Project Brief through your portfolio website. Below is a summary of my project:",
    "",
    `Name: ${brief.nama}`,
    `Phone: ${brief.telepon}`,
    `Email: ${brief.email}`,
    `Project Location: ${brief.lokasi_proyek}`,
    `Land Area / Dimensions: ${brief.luas_lahan}${
      brief.ukuran_lahan ? ` (${brief.ukuran_lahan})` : ""
    }`,
    `Estimated Budget: ${brief.anggaran}`,
    `Architectural Style: ${truncateLine(brief.gaya_arsitektur, 140)}`,
    `Space Requirements: ${truncateLine(brief.kebutuhan_ruang, 160)}`,
  ];

  if (options?.pdfUrl) {
    lines.push("", "Official Project Brief PDF:", options.pdfUrl);
  }

  lines.push(
    "",
    "I look forward to discussing the next steps with you. Thank you."
  );

  return lines.join("\n");
}

export function buildWhatsAppBriefUrl(
  brief: ProjectBriefInput,
  options?: { referenceCode?: string; pdfUrl?: string | null }
): string {
  const text = buildBriefShareText(brief, options);
  const phone = STUDIO_CONTACT.phoneDisplay.replace(/\D/g, "");
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export function buildGmailBriefUrl(
  brief: ProjectBriefInput,
  options?: { referenceCode?: string; pdfUrl?: string | null }
): string {
  const subject = `New Project Brief: ${brief.nama} (${brief.lokasi_proyek})`;
  const body = buildBriefShareText(brief, options);

  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    STUDIO_CONTACT.email
  )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function buildBriefPdfFilename(brief: ProjectBriefInput): string {
  const slug = brief.nama
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `client-information-brief-${slug || "wikan"}.pdf`;
}
