import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { ProjectBriefInput } from "@/types/brief";

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MARGIN_X = 46;
const TOP_Y = A4_HEIGHT - 54;
const BOTTOM_Y = 56;
const CONTENT_WIDTH = A4_WIDTH - MARGIN_X * 2;

const COLOR_INK = rgb(0.06, 0.06, 0.06);
const COLOR_MUTED = rgb(0.42, 0.42, 0.42);
const COLOR_INPUT_BG = rgb(0.958, 0.967, 0.988);
const COLOR_BORDER = rgb(0.82, 0.84, 0.88);
const COLOR_RULE = rgb(0.25, 0.25, 0.25);
const COLOR_COVER_BG = rgb(0.67, 0.686, 0.714);

/**
 * Normalizes text so pdf-lib's StandardFonts WinAnsi encoder never throws on emojis or unsupported Unicode.
 */
function sanitizePdfText(raw: string): string {
  const normalized = raw
    .replace(/\r\n?/g, "\n")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2022/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\t/g, "  ");

  let result = "";
  for (const ch of normalized) {
    if (ch === "\n") {
      result += ch;
      continue;
    }
    const code = ch.codePointAt(0) ?? 32;
    if ((code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff)) {
      result += ch;
    } else {
      result += " ";
    }
  }
  return result;
}

function wrapLines(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const clean = sanitizePdfText(text).trim();
  if (!clean) return ["-"];

  const paragraphs = clean.split("\n");
  const lines: string[] = [];

  for (const paragraph of paragraphs) {
    const trimmed = paragraph.trim();
    if (!trimmed) {
      lines.push("");
      continue;
    }

    const words = trimmed.split(/\s+/);
    let currentLine = "";

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        currentLine = candidate;
        continue;
      }

      if (currentLine) {
        lines.push(currentLine);
        currentLine = "";
      }

      if (font.widthOfTextAtSize(word, fontSize) <= maxWidth) {
        currentLine = word;
      } else {
        let chunk = "";
        for (const ch of word) {
          const nextChunk = chunk + ch;
          if (font.widthOfTextAtSize(nextChunk, fontSize) <= maxWidth) {
            chunk = nextChunk;
          } else {
            if (chunk) lines.push(chunk);
            chunk = ch;
          }
        }
        currentLine = chunk;
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }
  }

  return lines.length > 0 ? lines : ["-"];
}

function base64PngToUint8Array(dataUrl: string): Uint8Array | null {
  const match = dataUrl.match(/^data:image\/png;base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;

  const base64 = match[1];
  if (typeof Buffer !== "undefined") {
    return new Uint8Array(Buffer.from(base64, "base64"));
  }

  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export interface BriefPdfOptions {
  referenceCode?: string;
  submittedAt?: string;
}

export async function generateBriefPdfBytes(
  brief: ProjectBriefInput,
  _options?: BriefPdfOptions
): Promise<Uint8Array> {
  void _options;
  const pdfDoc = await PDFDocument.create();
  const safeClientTitle = sanitizePdfText(brief.nama).trim() || "Client";
  pdfDoc.setTitle(`Client Information Form - ${safeClientTitle}`);
  pdfDoc.setSubject("Client Information Form - Architectural Designer Documents");
  pdfDoc.setAuthor(safeClientTitle);
  pdfDoc.setCreator("Wikan Architecture");
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Page 1: Cover Page matching Architectural Designer Documents layout
  const coverPage = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  coverPage.drawRectangle({
    x: 0,
    y: 0,
    width: A4_WIDTH,
    height: A4_HEIGHT,
    color: COLOR_COVER_BG,
  });

  const topRightBadge = "CLIENT INFORMATION FORM - COMMERCIAL";
  const badgeWidth = fontBold.widthOfTextAtSize(topRightBadge, 9.5);
  coverPage.drawText(topRightBadge, {
    x: A4_WIDTH - MARGIN_X - badgeWidth,
    y: A4_HEIGHT - 44,
    size: 9.5,
    font: fontBold,
    color: COLOR_INK,
  });

  coverPage.drawText("ARCHITECTURAL", {
    x: MARGIN_X,
    y: A4_HEIGHT - 270,
    size: 38,
    font: fontBold,
    color: COLOR_INK,
  });
  coverPage.drawText("DESIGNER", {
    x: MARGIN_X,
    y: A4_HEIGHT - 310,
    size: 38,
    font: fontBold,
    color: COLOR_INK,
  });
  coverPage.drawText("DOCUMENTS", {
    x: MARGIN_X,
    y: A4_HEIGHT - 350,
    size: 38,
    font: fontRegular,
    color: COLOR_INK,
  });

  const coverIndexItems = [
    "General Information / Informasi Umum",
    "Project Information / Informasi Proyek",
    "Needs & Preferences / Kebutuhan & Preferensi",
    "Target Market & Branding",
  ];

  let indexY = A4_HEIGHT - 472;
  for (const label of coverIndexItems) {
    coverPage.drawText(label, {
      x: MARGIN_X,
      y: indexY,
      size: 11,
      font: fontRegular,
      color: COLOR_INK,
    });
    indexY -= 16;
  }

  coverPage.drawLine({
    start: { x: MARGIN_X, y: 175 },
    end: { x: A4_WIDTH - MARGIN_X, y: 175 },
    thickness: 0.9,
    color: COLOR_INK,
  });

  const disclaimerLines = wrapLines(
    "* To help us design a project tailored to your needs and preferences, please complete this form in detail and openly describe any specific requirements or preferences you may have. We appreciate your transparency throughout this process.",
    fontRegular,
    9.5,
    CONTENT_WIDTH - 12
  );
  let disclaimerY = 154;
  for (const line of disclaimerLines) {
    coverPage.drawText(line, {
      x: MARGIN_X + 10,
      y: disclaimerY,
      size: 9.5,
      font: fontRegular,
      color: COLOR_INK,
    });
    disclaimerY -= 13.5;
  }

  coverPage.drawLine({
    start: { x: MARGIN_X, y: 98 },
    end: { x: A4_WIDTH - MARGIN_X, y: 98 },
    thickness: 0.9,
    color: COLOR_INK,
  });

  // Content Pages
  let page!: PDFPage;
  let cursorY = TOP_Y;

  function startNewContentPage(showDocumentHeader: boolean) {
    page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
    cursorY = TOP_Y;

    if (showDocumentHeader) {
      page.drawText("CLIENT INFORMATION FORM / FORMULIR INFORMASI KLIEN", {
        x: MARGIN_X,
        y: cursorY,
        size: 10.5,
        font: fontBold,
        color: COLOR_INK,
      });
      cursorY -= 9;
      page.drawLine({
        start: { x: MARGIN_X, y: cursorY },
        end: { x: A4_WIDTH - MARGIN_X, y: cursorY },
        thickness: 0.8,
        color: COLOR_RULE,
      });
      cursorY -= 26;
    }
  }

  function ensureSpace(requiredHeight: number) {
    if (cursorY - requiredHeight < BOTTOM_Y) {
      startNewContentPage(false);
    }
  }

  function measureInlineBoxField(value: string) {
    const boxWidth = A4_WIDTH - MARGIN_X - (MARGIN_X + 240);
    const lines = wrapLines(value || "-", fontRegular, 9.2, boxWidth - 16);
    const boxHeight = Math.max(lines.length * 13 + 7, 19);
    return { lines, boxHeight, needed: boxHeight + 7 };
  }

  function measureBlockBoxField(label: string, value: string, hint?: string) {
    const boxWidth = CONTENT_WIDTH - 12;
    const labelLines = wrapLines(label, fontRegular, 9.2, boxWidth);
    const lines = wrapLines(value || "-", fontRegular, 9.5, boxWidth - 20);
    const boxHeight = Math.max(lines.length * 13 + 20, 58);
    const hintLines = hint
      ? wrapLines(hint, fontRegular, 8.2, boxWidth)
      : [];
    const totalNeeded =
      6 +
      labelLines.length * 12.5 +
      1 +
      boxHeight +
      12 +
      hintLines.length * 11 +
      12;
    return {
      labelLines,
      lines,
      boxHeight,
      hintLines,
      totalNeeded,
    };
  }

  function drawSectionHeading(title: string, firstFieldNeededHeight: number) {
    // Keep every section heading anchored with the full measured height of its first field.
    ensureSpace(22 + firstFieldNeededHeight);
    cursorY -= 4;
    page.drawText(sanitizePdfText(title), {
      x: MARGIN_X,
      y: cursorY,
      size: 10.5,
      font: fontBold,
      color: COLOR_INK,
    });
    cursorY -= 18;
  }

  function drawInlineBoxField(label: string, value: string, indent = 0) {
    const labelX = MARGIN_X + indent + 12;
    const colonX = MARGIN_X + 230;
    const boxX = MARGIN_X + 240;
    const boxWidth = A4_WIDTH - MARGIN_X - boxX;
    const innerPaddingX = 8;
    const { lines, boxHeight, needed } = measureInlineBoxField(value);

    ensureSpace(needed);

    page.drawText(sanitizePdfText(label), {
      x: labelX,
      y: cursorY - 12,
      size: 8.8,
      font: fontRegular,
      color: COLOR_INK,
    });
    if (indent === 0) {
      page.drawText(":", {
        x: colonX,
        y: cursorY - 12,
        size: 9,
        font: fontRegular,
        color: COLOR_INK,
      });
    }

    const boxBottomY = cursorY - boxHeight;
    page.drawRectangle({
      x: boxX,
      y: boxBottomY,
      width: boxWidth,
      height: boxHeight,
      color: COLOR_INPUT_BG,
      borderColor: COLOR_BORDER,
      borderWidth: 0.7,
    });

    let lineY = cursorY - 12;
    for (const line of lines) {
      page.drawText(line, {
        x: boxX + innerPaddingX,
        y: lineY,
        size: 9.2,
        font: fontRegular,
        color: COLOR_INK,
      });
      lineY -= 13;
    }

    cursorY = boxBottomY - 7;
  }

  function drawBlockBoxField(label: string, value: string, hint?: string) {
    const fieldX = MARGIN_X + 12;
    const boxWidth = CONTENT_WIDTH - 12;
    const paddingX = 10;
    const paddingY = 10;
    const { labelLines, lines, boxHeight, hintLines, totalNeeded } =
      measureBlockBoxField(label, value, hint);

    ensureSpace(totalNeeded);
    cursorY -= 6;

    for (const lLine of labelLines) {
      page.drawText(lLine, {
        x: fieldX,
        y: cursorY,
        size: 9.2,
        font: fontRegular,
        color: COLOR_INK,
      });
      cursorY -= 12.5;
    }
    cursorY -= 1;

    const boxBottomY = cursorY - boxHeight;
    page.drawRectangle({
      x: fieldX,
      y: boxBottomY,
      width: boxWidth,
      height: boxHeight,
      color: COLOR_INPUT_BG,
      borderColor: COLOR_BORDER,
      borderWidth: 0.7,
    });

    let textY = cursorY - paddingY - 9;
    for (const line of lines) {
      page.drawText(line, {
        x: fieldX + paddingX,
        y: textY,
        size: 9.5,
        font: fontRegular,
        color: COLOR_INK,
      });
      textY -= 13;
    }

    cursorY = boxBottomY - 12;

    for (const hLine of hintLines) {
      page.drawText(hLine, {
        x: fieldX,
        y: cursorY,
        size: 8.2,
        font: fontRegular,
        color: COLOR_MUTED,
      });
      cursorY -= 11;
    }

    cursorY -= 12;
  }

  startNewContentPage(true);

  drawSectionHeading(
    "GENERAL INFORMATION / INFORMASI UMUM",
    measureInlineBoxField(brief.nama).needed
  );
  drawInlineBoxField("Name / Nama", brief.nama);
  drawInlineBoxField("Address / Alamat", brief.alamat);
  drawInlineBoxField("Phone / Telepon", brief.telepon);
  drawInlineBoxField("Email", brief.email);
  cursorY -= 10;

  drawSectionHeading(
    "PROJECT INFORMATION / INFORMASI PROYEK",
    measureInlineBoxField(brief.lokasi_proyek).needed
  );
  drawInlineBoxField("Project Location / Lokasi Proyek", brief.lokasi_proyek);
  drawInlineBoxField("Land Area (m\u00B2) / Luas Lahan (M\u00B2)", brief.luas_lahan);
  drawInlineBoxField("Land Dimensions / Ukuran Lahan", brief.ukuran_lahan || "-");
  drawInlineBoxField("Estimated Budget / Anggaran (Estimasi)", brief.anggaran);
  cursorY -= 10;

  const userCapNeeded =
    18 +
    measureInlineBoxField(brief.kapasitas_pengelola || "-").needed +
    measureInlineBoxField(brief.kapasitas_non_pengelola || "-").needed;
  drawSectionHeading(
    "NEEDS & PREFERENCES / KEBUTUHAN DAN PREFERENSI",
    userCapNeeded
  );
  ensureSpace(userCapNeeded);
  page.drawText("Building User Capacity / Kapasitas Pengguna bangunan :", {
    x: MARGIN_X + 12,
    y: cursorY - 2,
    size: 9.2,
    font: fontRegular,
    color: COLOR_INK,
  });
  cursorY -= 16;
  drawInlineBoxField(
    "Management / Pengelola",
    brief.kapasitas_pengelola || "-",
    14
  );
  drawInlineBoxField(
    "Non-Management / Non - Pengelola",
    brief.kapasitas_non_pengelola || "-",
    14
  );
  cursorY -= 12;

  drawBlockBoxField(
    "Desired Architectural Style / Gaya Arsitektur yang Diinginkan :",
    brief.gaya_arsitektur,
    "(Example: Contemporary, modern, minimalist, classic, color palette, materials, etc.)"
  );
  drawBlockBoxField(
    "Space Requirements / Kebutuhan Ruang :",
    brief.kebutuhan_ruang,
    "(Example: kitchen, lobby, lounge, dining area, list along with room capacities, etc.)"
  );
  drawBlockBoxField(
    "Desired Facilities / Fasilitas yang Diinginkan :",
    brief.fasilitas || "-",
    "(Example: swimming pool, garden, terrace, list with additional notes if needed, etc.)"
  );

  const targetMarketHint =
    "(Example: young adults / students who enjoy hanging out, nearby office workers, etc.)";
  const targetMarketLabel =
    "Target Market Description / Deskripsi Target market :";
  drawSectionHeading(
    "Target Market & Branding",
    measureBlockBoxField(
      targetMarketLabel,
      brief.target_market || "-",
      targetMarketHint
    ).totalNeeded
  );
  drawBlockBoxField(
    targetMarketLabel,
    brief.target_market || "-",
    targetMarketHint
  );
  drawBlockBoxField(
    "Building & Management Branding / Branding Bangunan & Pengelola :",
    brief.branding_bangunan || "-",
    "(Example: a space reflecting young people who enjoy outdoor activities, etc.)"
  );
  drawBlockBoxField(
    "Service / Product Price Range / Kisaran Harga Servis/Produk :",
    brief.kisaran_harga || "-",
    "(Example: room rate IDR 200k-500k/night, beverage menu IDR 20k-50k, etc.)"
  );

  const nilaiLabel =
    "What do you value most in building design? / Apa yang paling Anda nilai dalam desain bangunan?";
  const nilaiHint =
    "(Example: comfort, aesthetics, functionality, sustainability, etc.)";
  drawSectionHeading(
    "PROJECT EXPECTATIONS / HARAPAN TERHADAP PROYEK",
    measureBlockBoxField(nilaiLabel, brief.nilai_desain, nilaiHint).totalNeeded
  );
  drawBlockBoxField(nilaiLabel, brief.nilai_desain, nilaiHint);
  drawBlockBoxField(
    "Are there specific aspects you would like to highlight in your home design? / Apakah ada aspek khusus yang ingin Anda soroti dalam desain rumah Anda?",
    brief.aspek_khusus || "-",
    "(Example: natural views, daylighting, etc.)"
  );

  const refLabel = "Project References / Referensi proyek :";
  const refHint = "(Please include image links or articles if available)";
  drawSectionHeading(
    "ADDITIONAL NOTES / CATATAN TAMBAHAN",
    measureBlockBoxField(refLabel, brief.referensi_proyek || "-", refHint)
      .totalNeeded
  );
  drawBlockBoxField(
    "Project References / Referensi proyek :",
    brief.referensi_proyek || "-",
    "(Please include image links or articles if available)"
  );
  drawBlockBoxField(
    "Client Comments or Special Requests / Komentar atau permintaan khusus dari klien :",
    brief.catatan_khusus || "-",
    "(Example: focus floor area on main spaces such as family room and dining room, keep living room compact, etc.)"
  );

  // CLIENT APPROVAL / PERSETUJUAN KLIEN (bottom-anchored cleanly like reference page 4)
  ensureSpace(140);
  const approvalIndentX = MARGIN_X + 12;
  const targetApprovalStartY = BOTTOM_Y + 126;
  const maxAllowedStartY = cursorY - 24;
  const approvalStartY = Math.min(maxAllowedStartY, targetApprovalStartY);

  page.drawText("CLIENT APPROVAL / PERSETUJUAN KLIEN", {
    x: MARGIN_X,
    y: approvalStartY,
    size: 10.5,
    font: fontBold,
    color: COLOR_INK,
  });

  page.drawText("Client Signature / Tanda Tangan klien :", {
    x: approvalIndentX,
    y: approvalStartY - 22,
    size: 9.2,
    font: fontRegular,
    color: COLOR_INK,
  });

  const sigTopY = approvalStartY - 34;
  const sigBytes = brief.signature_data_url
    ? base64PngToUint8Array(brief.signature_data_url)
    : null;
  if (sigBytes) {
    try {
      const sigImage = await pdfDoc.embedPng(sigBytes);
      const maxSigWidth = 160;
      const maxSigHeight = 54;
      const scale = Math.min(
        maxSigWidth / sigImage.width,
        maxSigHeight / sigImage.height,
        1
      );
      const drawW = sigImage.width * scale;
      const drawH = sigImage.height * scale;
      page.drawImage(sigImage, {
        x: approvalIndentX,
        y: sigTopY - drawH,
        width: drawW,
        height: drawH,
      });
    } catch {
      // Skip invalid PNG safely and keep signature line clean.
    }
  }

  const sigLineY = sigTopY - 64;
  page.drawLine({
    start: { x: approvalIndentX, y: sigLineY },
    end: { x: approvalIndentX + 160, y: sigLineY },
    thickness: 0.8,
    color: COLOR_INK,
  });
  page.drawText(sanitizePdfText(brief.nama) || "-", {
    x: approvalIndentX,
    y: sigLineY - 14,
    size: 9,
    font: fontBold,
    color: COLOR_INK,
  });
  cursorY = sigLineY - 18;

  return await pdfDoc.save();
}
