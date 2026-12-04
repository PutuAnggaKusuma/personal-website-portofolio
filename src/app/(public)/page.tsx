import PortfolioFooter from "@/components/PortfolioFooter";
import PortfolioGrid from "@/components/PortfolioGrid";
import PortfolioHeader from "@/components/PortfolioHeader";
import { createClient } from "@/lib/supabase/server";
import type { Portofolio } from "@/types/portofolio";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ kategori_bangunan?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  let portofolios: Portofolio[] = [];

  if (supabase) {
    const { data } = await supabase
      .from("portofolios")
      .select("*")
      .order("created_at", { ascending: false });

    if (data) {
      portofolios = data as Portofolio[];
    }
  }

  return (
    <>
      <PortfolioHeader />

      <section id="hero" className="hero">
        <main className="content">
          <div className="content-wrapper">
            <h1>The house of Future</h1>
            <p>Bali, Indonesia</p>
          </div>
        </main>
      </section>

      <section id="about">
        <div className="about-me">
          <h1>About Me</h1>
        </div>
        <div className="content-about">
          <p>
            Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed at
            congue odio. Quisque dignissim dolor a laoreet luctus. Ut
            scelerisque urna nunc, ut sollicitudin sem condimentum ac. Proin
            porta lacinia augue sed ornare. Sed euismod facilisis erat. Quisque
            aliquam quis diam sit amet finibus. In vitae posuere nunc, sed
            accumsan sem. Quisque sit amet fermentum tortor, sit amet luctus
            mi. Nam eu finibus nulla. Aenean rhoncus ligula sed nulla ultrices
            pretium. Morbi id posuere lorem, sit amet sodales felis. Mauris
            vitae vestibulum est. Vestibulum vitae metus sit amet ipsum
            facilisis pellentesque vel id augue. Nullam luctus tortor eros, ut
            malesuada dui finibus vitae. Donec placerat mollis arcu. Aenean
            magna odio, tristique vel pellentesque et, malesuada a augue.
          </p>
        </div>
      </section>

      <PortfolioGrid
        portofolios={portofolios}
        initialCategory={params.kategori_bangunan ?? ""}
      />

      <PortfolioFooter />
    </>
  );
}
