import HashScrollRestore from "@/components/HashScrollRestore";
import HeroSlider from "@/components/HeroSlider";
import PortfolioFooter from "@/components/PortfolioFooter";
import PortfolioGrid from "@/components/PortfolioGrid";
import PortfolioHeader from "@/components/PortfolioHeader";
import { Reveal } from "@/components/ScrollReveal";
import { createClient } from "@/lib/supabase/server";
import type { Portofolio } from "@/types/portofolio";

export const dynamic = "force-dynamic";

const SERVICES = [
  {
    number: "01",
    title: "Architecture",
    description:
      "Site analysis, massing studies, and full architectural design for private residences and boutique commercial spaces.",
  },
  {
    number: "02",
    title: "Interior Design",
    description:
      "Spatial planning, custom joinery direction, lighting mood, and material palettes tailored to daily living.",
  },
  {
    number: "03",
    title: "Landscape",
    description:
      "Courtyard planning, tropical planting compositions, and outdoor transitions integrated with local terrain.",
  },
  {
    number: "04",
    title: "Product Design",
    description:
      "Bespoke furniture, fixtures, and architectural objects designed to sit naturally within each space.",
  },
  {
    number: "05",
    title: "Architectural Sketch",
    description:
      "Early-stage hand drawings, spatial diagrams, and visual concept explorations before technical detailing.",
  },
];

const APPROACH_STEPS = [
  {
    number: "01",
    title: "Observe",
    description:
      "Walking the site, studying sun orientation, airflow, surrounding context, and how you intend to inhabit the space.",
  },
  {
    number: "02",
    title: "Concept",
    description:
      "Translating the brief directly through sketches, spatial zoning, and early massing studies without middle layers.",
  },
  {
    number: "03",
    title: "Detail",
    description:
      "Resolving structural proportions, tactile material junctions, and interior elements with clarity.",
  },
  {
    number: "04",
    title: "Realize",
    description:
      "Preparing clear project documentation and guiding design intent closely alongside builders on site.",
  },
];

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ kategori_bangunan?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  let portofolios: Portofolio[] = [];
  let errorMessage: string | null = null;

  if (supabase) {
    const { data, error } = await supabase
      .from("portofolios")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });

    if (error) {
      errorMessage = error.message;
    } else if (data) {
      portofolios = data as Portofolio[];
    }
  }

  return (
    <>
      <HashScrollRestore />
      <PortfolioHeader overlayOnTop />

      <main>
        <HeroSlider portofolios={portofolios} />

        <section
          id="about"
          className="arch-about"
          aria-labelledby="practice-heading"
        >
          <div className="arch-container">
            <div className="arch-about-grid">
              <Reveal className="arch-about-aside">
                <p id="practice-heading" className="arch-eyebrow">
                  01 / Practice
                </p>
                <p className="arch-about-note">
                  Independent Architectural &amp; Spatial Design Practice, Bali
                </p>
              </Reveal>

              <Reveal className="arch-about-main" delayMs={90}>
                <p className="arch-statement">
                  <strong>Wikan</strong> is an independent architecture and
                  spatial designer creating quiet, climate-responsive residences,
                  interiors, and bespoke objects shaped around light, terrain,
                  and honest materials.
                </p>
                <p className="arch-about-sub">
                  Working directly with each client from initial sketch to
                  detailed design, every project is approached as a focused
                  collaboration rather than a formula. (Placeholder biography text,
                  ready to be customized with Wikan&apos;s personal background.)
                </p>
              </Reveal>
            </div>
          </div>
        </section>

        <Reveal className="arch-container" variant="line" ariaHidden>
          <div className="arch-divider-wrap">
            <span className="arch-node arch-node--light" style={{ left: "0px" }} />
            <span className="arch-node arch-node--light" style={{ right: "0px" }} />
          </div>
        </Reveal>

        <PortfolioGrid
          key={params.kategori_bangunan ?? ""}
          portofolios={portofolios}
          initialCategory={params.kategori_bangunan ?? ""}
          errorMessage={errorMessage}
        />

        <section
          id="services"
          className="arch-services"
          aria-labelledby="services-heading"
        >
          <div className="arch-container">
            <div className="arch-services-grid">
              <Reveal className="arch-services-left">
                <p className="arch-eyebrow">03 / Scope of Work</p>
                <h2 id="services-heading" className="arch-section-heading">
                  Five disciplines, handled directly from concept to detail.
                </h2>
              </Reveal>

              <div className="arch-services-right">
                <ul className="arch-service-list">
                  {SERVICES.map((service, index) => (
                    <Reveal
                      key={service.number}
                      as="li"
                      className="arch-service-item"
                      delayMs={index * 65}
                    >
                      <span className="arch-service-num">{service.number}</span>
                      <h3 className="arch-service-name">{service.title}</h3>
                      <p className="arch-service-desc">{service.description}</p>
                    </Reveal>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section
          id="approach"
          className="arch-approach"
          aria-labelledby="approach-heading"
        >
          <div className="arch-container">
            <div className="arch-approach-header">
              <Reveal className="arch-approach-title-wrap">
                <p className="arch-eyebrow arch-eyebrow--dark">
                  04 / Design Approach
                </p>
                <h2 id="approach-heading" className="arch-approach-heading">
                  A personal, four-stage process for clear architectural
                  decisions.
                </h2>
              </Reveal>

              <Reveal className="arch-approach-lead" delayMs={90}>
                <p className="m-0">
                  Working one-on-one means every drawing, material choice, and
                  site adjustment stays coherent from the first conversation
                  through completion.
                </p>
              </Reveal>
            </div>

            <div className="arch-process-grid">
              {APPROACH_STEPS.map((step, index) => (
                <Reveal
                  key={step.number}
                  as="article"
                  className="arch-process-step"
                  delayMs={index * 90}
                >
                  <span className="arch-process-node" aria-hidden="true" />
                  <p className="arch-process-num">{step.number}</p>
                  <h3 className="arch-process-title">{step.title}</h3>
                  <p className="arch-process-desc">{step.description}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      </main>

      <PortfolioFooter />
    </>
  );
}
