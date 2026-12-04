import Link from "next/link";
import { notFound } from "next/navigation";
import PortfolioFooter from "@/components/PortfolioFooter";
import PortfolioHeader from "@/components/PortfolioHeader";
import { createClient } from "@/lib/supabase/server";
import {
  formatKategoriLabel,
  type PortofolioMedia,
  type PortofolioWithMedias,
} from "@/types/portofolio";

export const dynamic = "force-dynamic";

export default async function ProjectDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  if (!supabase) {
    return (
      <>
        <PortfolioHeader />
        <main className="py-20 text-center">
          <p className="mb-4 text-xl">
            Supabase belum dikonfigurasi pada file <code>.env.local</code>.
          </p>
          <Link href="/" className="underline">
            Kembali ke Home
          </Link>
        </main>
        <PortfolioFooter />
      </>
    );
  }

  const { data: project } = await supabase
    .from("portofolios")
    .select("*, portofolio_medias(*)")
    .eq("id", id)
    .single();

  if (!project) {
    notFound();
  }

  const typedProject = project as PortofolioWithMedias;
  const medias: PortofolioMedia[] = typedProject.portofolio_medias ?? [];
  const leftColumn = medias.filter((_, index) => index % 2 === 0);
  const rightColumn = medias.filter((_, index) => index % 2 === 1);

  return (
    <>
      <PortfolioHeader />

      <section
        className="hero-2"
        style={
          typedProject.foto_bangunan
            ? { backgroundImage: `url("${typedProject.foto_bangunan}")` }
            : undefined
        }
      >
        <main className="content">
          <div className="content-wrapper">
            <h1>{typedProject.nama_portofolio}</h1>
            <p>{typedProject.lokasi_bangunan}</p>
          </div>
        </main>
      </section>

      <section id="porto-description-details">
        <div className="category-list">
          <div className="category-description">
            <p className="category-title">Year</p>
            <p className="category-desc">{typedProject.tahun_bangunan}</p>
          </div>
          <div className="category-description">
            <p className="category-title">Size</p>
            <p className="category-desc">{typedProject.luas_bangunan}</p>
          </div>
          <div className="category-description">
            <p className="category-title">Type</p>
            <p className="category-desc">{typedProject.tipe_bangunan}</p>
          </div>
          <div className="category-description">
            <p className="category-title">Location</p>
            <p className="category-desc">{typedProject.lokasi_bangunan}</p>
          </div>
          <div className="category-description">
            <p className="category-title">Category</p>
            <p className="category-desc">
              {formatKategoriLabel(typedProject.kategori_bangunan)}
            </p>
          </div>
        </div>

        <div className="porto-description-detail-text">
          <p className="porto-description-detail-text-users">
            {typedProject.deskripsi_portofolio}
          </p>
        </div>
      </section>

      {medias.length > 0 && (
        <section id="porto-gallery">
          <div className="porto-gallery-row">
            <div className="porto-gallery-column">
              {leftColumn.map((item) => (
                <img
                  key={item.id}
                  src={item.media}
                  alt={typedProject.nama_portofolio}
                />
              ))}
            </div>
            {rightColumn.length > 0 && (
              <div className="porto-gallery-column">
                {rightColumn.map((item) => (
                  <img
                    key={item.id}
                    src={item.media}
                    alt={typedProject.nama_portofolio}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      <PortfolioFooter />
    </>
  );
}
