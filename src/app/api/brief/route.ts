import crypto from "node:crypto";
import nodemailer from "nodemailer";
import { generateBriefPdfBytes } from "@/lib/brief-pdf";
import {
  buildBriefPdfFilename,
  buildGmailBriefUrl,
  buildWhatsAppBriefUrl,
  validateFullBrief,
} from "@/lib/brief-validation";
import { STUDIO_CONTACT } from "@/lib/contact";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import type { BriefEmailStatus, ProjectBriefInput } from "@/types/brief";

export const runtime = "nodejs";

const MAX_BRIEF_PAYLOAD_BYTES = 500_000;
const BRIEF_RATE_LIMIT = 5;
const BRIEF_RATE_WINDOW_MS = 10 * 60_000;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildReferenceCode(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `BRF-${datePart}-${suffix}`;
}

function buildEmailHtml(brief: ProjectBriefInput): string {
  const rows: Array<[string, string]> = [
    ["Client Name", brief.nama],
    ["Address", brief.alamat],
    ["Phone / WhatsApp", brief.telepon],
    ["Email", brief.email],
    ["Project Location", brief.lokasi_proyek],
    [
      "Land Area & Dimensions",
      `${brief.luas_lahan}${brief.ukuran_lahan ? ` (${brief.ukuran_lahan})` : ""}`,
    ],
    ["Estimated Budget", brief.anggaran],
    [
      "User Capacity",
      `Management: ${brief.kapasitas_pengelola || "-"} | Non-Management: ${
        brief.kapasitas_non_pengelola || "-"
      }`,
    ],
    ["Architectural Style", brief.gaya_arsitektur],
    ["Space Requirements", brief.kebutuhan_ruang],
    ["Desired Facilities", brief.fasilitas || "-"],
    ["Target Market", brief.target_market || "-"],
    ["Building & Management Branding", brief.branding_bangunan || "-"],
    ["Service / Product Price Range", brief.kisaran_harga || "-"],
    ["Key Design Values", brief.nilai_desain],
    ["Specific Design Aspects", brief.aspek_khusus || "-"],
    ["Project References", brief.referensi_proyek || "-"],
    ["Client Comments / Requests", brief.catatan_khusus || "-"],
  ];

  const rowsHtml = rows
    .map(
      ([label, val]) => `
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e3de;color:#595959;font-size:13px;vertical-align:top;width:200px;">${escapeHtml(
            label
          )}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e3de;color:#111111;font-size:13px;white-space:pre-line;">${escapeHtml(
            val
          )}</td>
        </tr>`
    )
    .join("");

  return `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:680px;margin:0 auto;color:#111111;background:#ffffff;border:1px solid #e5e3de;">
      <div style="background:#111111;color:#ffffff;padding:20px 24px;">
        <p style="margin:0;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#d89a7e;">Wikan Architecture</p>
        <h2 style="margin:6px 0 0;font-size:20px;font-weight:500;">New Client Project Brief</h2>
      </div>
      <div style="padding:22px 24px;">
        <p style="margin:0 0 10px;font-size:14px;line-height:1.5;color:#111111;font-weight:600;">
          Hello Wikan,
        </p>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#333333;">
          You have received a new Client Information Form submitted through your portfolio website by <strong>${escapeHtml(
            brief.nama
          )}</strong> for a project in <strong>${escapeHtml(
            brief.lokasi_proyek
          )}</strong>. The complete Client Information Form PDF is attached to this email.
        </p>
        <table style="width:100%;border-collapse:collapse;border-top:1px solid #111111;">
          ${rowsHtml}
        </table>
        <p style="margin:18px 0 0;font-size:12px;line-height:1.5;color:#595959;">
          Tip: Click Reply in Gmail to respond directly to ${escapeHtml(
            brief.nama
          )} (${escapeHtml(brief.email)}).
        </p>
      </div>
    </div>
  `;
}

function buildEmailPlainText(brief: ProjectBriefInput): string {
  return [
    "Hello Wikan,",
    "",
    `You have received a new Client Information Form from ${brief.nama} for a project in ${brief.lokasi_proyek}.`,
    "The complete Client Information Form PDF is attached to this email.",
    "",
    `Client Name: ${brief.nama}`,
    `Phone / WhatsApp: ${brief.telepon}`,
    `Email: ${brief.email}`,
    `Project Location: ${brief.lokasi_proyek}`,
    `Land Area & Dimensions: ${brief.luas_lahan}${
      brief.ukuran_lahan ? ` (${brief.ukuran_lahan})` : ""
    }`,
    `Estimated Budget: ${brief.anggaran}`,
    "",
    `Reply directly to respond to ${brief.nama} (${brief.email}).`,
  ].join("\n");
}

export async function POST(request: Request) {
  try {
    const clientIp = getClientIp(request);
    const rate = checkRateLimit(
      `brief_submit:${clientIp}`,
      BRIEF_RATE_LIMIT,
      BRIEF_RATE_WINDOW_MS
    );
    if (!rate.allowed) {
      return Response.json(
        {
          ok: false,
          error:
            "Too many brief submissions from this connection. Please wait a few minutes before trying again.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rate.retryAfterSeconds),
          },
        }
      );
    }

    const declaredLength = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(declaredLength) && declaredLength > MAX_BRIEF_PAYLOAD_BYTES) {
      return Response.json(
        { ok: false, error: "Payload formulir terlalu besar." },
        { status: 413 }
      );
    }

    const rawText = await request.text().catch(() => "");
    if (!rawText || rawText.length > MAX_BRIEF_PAYLOAD_BYTES) {
      return Response.json(
        {
          ok: false,
          error:
            rawText.length > MAX_BRIEF_PAYLOAD_BYTES
              ? "Payload formulir terlalu besar."
              : "Payload formulir tidak valid.",
        },
        { status: rawText.length > MAX_BRIEF_PAYLOAD_BYTES ? 413 : 400 }
      );
    }

    let parsedBody: unknown = null;
    try {
      parsedBody = JSON.parse(rawText);
    } catch {
      parsedBody = null;
    }

    const body =
      parsedBody && typeof parsedBody === "object" && !Array.isArray(parsedBody)
        ? (parsedBody as Record<string, unknown>)
        : null;

    if (!body) {
      return Response.json(
        { ok: false, error: "Payload formulir tidak valid." },
        { status: 400 }
      );
    }

    if (typeof body._hp === "string" && body._hp.trim().length > 0) {
      return Response.json(
        { ok: false, error: "Permintaan tidak dapat diproses." },
        { status: 400 }
      );
    }

    const { cleaned, errors } = validateFullBrief(body);
    if (Object.keys(errors).length > 0) {
      return Response.json(
        {
          ok: false,
          error: "Masih ada kolom wajib yang belum dilengkapi dengan benar.",
          fieldErrors: errors,
        },
        { status: 400 }
      );
    }

    const referenceCode = buildReferenceCode();
    const accessToken = crypto.randomBytes(16).toString("hex");
    const submittedAt = new Date().toISOString();

    const pdfBytes = await generateBriefPdfBytes(cleaned, {
      referenceCode,
      submittedAt,
    });
    const pdfFilename = buildBriefPdfFilename(cleaned);

    const requestUrl = new URL(request.url);
    const origin =
      process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "") ||
      requestUrl.origin;

    const wantsEmail =
      cleaned.tujuan_kirim === "gmail" || cleaned.tujuan_kirim === "both";
    const gmailUser = process.env.GMAIL_USER?.trim() ?? "";
    const gmailAppPassword = (process.env.GMAIL_APP_PASSWORD ?? "").replace(
      /\s+/g,
      ""
    );
    const recipientEmail =
      process.env.BRIEF_RECIPIENT_EMAIL?.trim() || STUDIO_CONTACT.email;
    const emailConfigured = Boolean(gmailUser && gmailAppPassword);

    // Save to Supabase first if table exists so pdfUrl resolves inside both email & WhatsApp links.
    let savedToDatabase = false;
    let pdfUrl: string | null = null;
    const supabase = await createClient();

    let emailStatus: BriefEmailStatus = "skipped";
    let emailErrorMessage: string | null = null;

    if (wantsEmail && emailConfigured) {
      try {
        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: gmailUser,
            pass: gmailAppPassword,
          },
        });

        await transporter.sendMail({
          from: `"Wikan Portfolio Brief" <${gmailUser}>`,
          to: recipientEmail,
          replyTo: cleaned.email,
          subject: `New Project Brief: ${cleaned.nama} (${cleaned.lokasi_proyek})`,
          text: buildEmailPlainText(cleaned),
          html: buildEmailHtml(cleaned),
          attachments: [
            {
              filename: pdfFilename,
              content: Buffer.from(pdfBytes),
              contentType: "application/pdf",
            },
          ],
        });

        emailStatus = "sent";
      } catch (err) {
        console.error("[brief/email] Failed to send SMTP email:", err);
        emailStatus = "failed";
        emailErrorMessage =
          "Email server authentication or delivery failed.";
      }
    }

    if (supabase) {
      const { error: insertError } = await supabase
        .from("project_briefs")
        .insert({
          reference_code: referenceCode,
          access_token: accessToken,
          ...cleaned,
          email_status: emailStatus,
        });

      if (!insertError) {
        savedToDatabase = true;
        pdfUrl = `${origin}/api/brief/${accessToken}/pdf`;
      } else {
        console.error(
          "[brief/db] Failed to insert project_briefs:",
          insertError.message
        );
      }
    }

    const whatsappUrl = buildWhatsAppBriefUrl(cleaned, {
      referenceCode,
      pdfUrl,
    });
    const gmailComposeUrl = buildGmailBriefUrl(cleaned, {
      referenceCode,
      pdfUrl,
    });

    return Response.json({
      ok: true,
      referenceCode,
      pdfFilename,
      pdfUrl,
      savedToDatabase,
      emailConfigured,
      emailStatus,
      emailErrorMessage,
      whatsappUrl,
      gmailComposeUrl,
    });
  } catch (err) {
    console.error("[brief/post] Unexpected error:", err);
    return Response.json(
      {
        ok: false,
        error: "Terjadi kesalahan saat memproses project brief.",
      },
      { status: 500 }
    );
  }
}
