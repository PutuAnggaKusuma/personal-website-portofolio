import { generateBriefPdfBytes } from "@/lib/brief-pdf";
import { buildBriefPdfFilename } from "@/lib/brief-validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import type { ProjectBriefRecord } from "@/types/brief";

export const runtime = "nodejs";

const PDF_RATE_LIMIT = 30;
const PDF_RATE_WINDOW_MS = 5 * 60_000;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const clientIp = getClientIp(request);
  const rate = checkRateLimit(
    `brief_pdf:${clientIp}`,
    PDF_RATE_LIMIT,
    PDF_RATE_WINDOW_MS
  );
  if (!rate.allowed) {
    return Response.json(
      { ok: false, error: "Terlalu banyak permintaan PDF. Coba lagi nanti." },
      {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSeconds),
        },
      }
    );
  }

  const { token } = await params;
  if (!/^[a-f0-9]{24,64}$/i.test(token)) {
    return Response.json(
      { ok: false, error: "Token dokumen brief tidak valid." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    return Response.json(
      { ok: false, error: "Supabase belum dikonfigurasi." },
      { status: 503 }
    );
  }

  const { data, error } = await supabase.rpc("get_project_brief_by_token", {
    p_token: token,
  });

  if (error) {
    return Response.json(
      { ok: false, error: "Gagal mengambil dokumen brief." },
      { status: 500 }
    );
  }

  const record = Array.isArray(data)
    ? ((data[0] ?? null) as ProjectBriefRecord | null)
    : ((data ?? null) as ProjectBriefRecord | null);

  if (!record) {
    return Response.json(
      { ok: false, error: "Dokumen brief tidak ditemukan." },
      { status: 404 }
    );
  }

  const pdfBytes = await generateBriefPdfBytes(record, {
    referenceCode: record.reference_code,
    submittedAt: record.created_at,
  });
  const filename = buildBriefPdfFilename(record);

  return new Response(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${filename}"`,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
