import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InlineLinkSpinner } from "@/components/LinkPendingFeedback";
import PortfolioFooter from "@/components/PortfolioFooter";
import PortfolioHeader from "@/components/PortfolioHeader";
import ProjectGallery from "@/components/ProjectGallery";
import { Reveal } from "@/components/ScrollReveal";
import { createClient } from "@/lib/supabase/server";
import {
  formatKategoriLabel,
  getCategoryFieldConfig,
  type PortofolioMedia,
  type PortofolioWithMedias,
} from "@/types/portofolio";

export const dynamic = "force-dynamic";

function parseValidProjectId(rawId: string): number | null {
  if (!/^\d+$/.test(rawId)) {
    return null;
  }
  const parsed = Number(rawId);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const projectId = parseValidProjectId(id);
  if (projectId === null) {
    return {
      title: "Project Not Found | Wikan",
    };
  }

  const supabase = await createClient();

  if (!supabase) {
    return {
      title: "Project Details | Wikan",
    };
  }

  const { data: project } = await supabase
    .from("portofolios")
    .select("nama_portofolio, lokasi_bangunan")
    .eq("id", projectId)
    .single();

  if (!project) {
    return {
      title: "Project Not Found | Wikan",
    };
  }

  return {
    title: `${project.nama_portofolio} | Wikan`,
    description: `${project.nama_portofolio} in ${project.lokasi_bangunan}, designed by Wikan.`,
  };
}

export default async function ProjectDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const projectId = parseValidProjectId(id);
  if (projectId === null) {
    notFound();
  }

  const supabase = await createClient();

  if (!supabase) {
    return (
      <>
        <PortfolioHeader />
        <main className="arch-container py-32">
          <div className="arch-empty-state">
            <h1 className="arch-empty-title">Supabase is not configured</h1>
            <p className="arch-empty-desc">
              Configure <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> in{" "}
              <code>.env.local</code> to load project details.
            </p>
            <Link href="/" className="arch-action-btn">
              Back to Home
            </Link>
          </div>
        </main>
        <PortfolioFooter />
      </>
    );
  }

  const { data: project, error } = await supabase
    .from("portofolios")
    .select("*, portofolio_medias(*)")
    .eq("id", projectId)
    .order("id", { referencedTable: "portofolio_medias", ascending: true })
    .single();

  if (error && error.code !== "PGRST116") {
    return (
      <>
        <PortfolioHeader />
        <main className="arch-container py-32">
          <div className="arch-empty-state" role="alert">
            <h1 className="arch-empty-title">Unable to load project</h1>
            <p className="arch-empty-desc">{error.message}</p>
            <Link href="/#works" className="arch-action-btn">
              Back to Selected Works
            </Link>
          </div>
        </main>
        <PortfolioFooter />
      </>
    );
  }

  if (!project) {
    notFound();
  }

  const typedProject = project as PortofolioWithMedias;
  const medias: PortofolioMedia[] = typedProject.portofolio_medias ?? [];
  const fieldLabels = getCategoryFieldConfig(
    typedProject.kategori_bangunan
  ).publicLabels;

  return (
    <>
      <PortfolioHeader overlayOnTop />

      <main>
        <section className="arch-detail-hero">
          {typedProject.foto_bangunan && (
            <img
              src={typedProject.foto_bangunan}
              alt={typedProject.nama_portofolio}
              fetchPriority="high"
              loading="eager"
            />
          )}
          <div className="arch-hero-scrim" aria-hidden="true" />

          <div className="arch-detail-hero-inner">
            <div className="arch-container">
              <Link href="/#works" className="arch-back-link">
                <span>[ Back to Selected Works ]</span>
                <InlineLinkSpinner tone="light" pendingText="" />
              </Link>
              <h1 className="arch-hero-title">{typedProject.nama_portofolio}</h1>
              <div className="arch-hero-rule" aria-hidden="true">
                <span className="arch-node" style={{ left: "0px" }} />
                <span className="arch-node" style={{ right: "0px" }} />
              </div>
              <div className="arch-hero-meta-pair">
                <span>{typedProject.lokasi_bangunan}</span>
                <span>{formatKategoriLabel(typedProject.kategori_bangunan)}</span>
                <span>{typedProject.tahun_bangunan}</span>
              </div>
            </div>
          </div>
        </section>

        <section className="arch-spec-strip" aria-label="Project specifications">
          <div className="arch-container">
            <div className="arch-spec-grid">
              <Reveal>
                <p className="arch-spec-label">{fieldLabels.year}</p>
                <p className="arch-spec-value">{typedProject.tahun_bangunan}</p>
              </Reveal>
              <Reveal delayMs={55}>
                <p className="arch-spec-label">{fieldLabels.size}</p>
                <p className="arch-spec-value">{typedProject.luas_bangunan}</p>
              </Reveal>
              <Reveal delayMs={110}>
                <p className="arch-spec-label">{fieldLabels.type}</p>
                <p className="arch-spec-value">{typedProject.tipe_bangunan}</p>
              </Reveal>
              <Reveal delayMs={165}>
                <p className="arch-spec-label">{fieldLabels.location}</p>
                <p className="arch-spec-value">{typedProject.lokasi_bangunan}</p>
              </Reveal>
              <Reveal delayMs={220}>
                <p className="arch-spec-label">{fieldLabels.category}</p>
                <p className="arch-spec-value">
                  {formatKategoriLabel(typedProject.kategori_bangunan)}
                </p>
              </Reveal>
            </div>
          </div>
        </section>

        <section className="arch-detail-body" aria-labelledby="overview-heading">
          <div className="arch-container">
            <div className="arch-detail-narrative">
              <Reveal className="arch-detail-aside">
                <p id="overview-heading" className="arch-eyebrow">
                  01 / Project Narrative
                </p>
                <h2 className="arch-detail-subtitle">
                  {typedProject.nama_portofolio}
                </h2>
              </Reveal>

              <Reveal className="arch-detail-text" delayMs={90}>
                <p className="arch-detail-copy">
                  {typedProject.deskripsi_portofolio}
                </p>
              </Reveal>
            </div>

            {medias.length > 0 ? (
              <ProjectGallery
                medias={medias}
                projectName={typedProject.nama_portofolio}
              />
            ) : (
              <div className="arch-empty-state">
                <p className="arch-empty-title">No additional gallery views</p>
                <p className="arch-empty-desc">
                  Additional drawings and interior photographs uploaded for this
                  project will appear here.
                </p>
              </div>
            )}
          </div>
        </section>
      </main>

      <PortfolioFooter />
    </>
  );
}
