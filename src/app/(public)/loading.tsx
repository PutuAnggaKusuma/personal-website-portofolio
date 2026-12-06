import PortfolioHeader from "@/components/PortfolioHeader";

export default function PublicHomeLoading() {
  return (
    <>
      <div
        className="arch-route-topbar"
        role="status"
        aria-live="polite"
        aria-label="Loading portfolio"
      />
      <PortfolioHeader overlayOnTop />

      <main>
        <section
          className="arch-loading-hero arch-loading-hero--home"
          aria-busy="true"
          aria-label="Loading featured projects"
        >
          <div className="arch-detail-hero-inner">
            <div className="arch-container">
              <div className="arch-loading-status">
                <span className="arch-spinner arch-spinner--light" aria-hidden="true" />
                <span>Loading Portfolio...</span>
              </div>
              <div
                className="arch-skeleton-block arch-skeleton-block--dark"
                style={{ width: "min(520px, 82%)", height: "48px" }}
              />
              <div className="arch-hero-rule" aria-hidden="true">
                <span className="arch-node" style={{ left: "0px" }} />
                <span className="arch-node" style={{ right: "0px" }} />
              </div>
              <div
                className="arch-skeleton-block arch-skeleton-block--dark"
                style={{ width: "min(280px, 65%)", height: "16px" }}
              />
            </div>
          </div>
        </section>

        <section className="arch-works" aria-hidden="true">
          <div className="arch-container">
            <div className="arch-grid">
              <div className="arch-card-media arch-skeleton-block" />
              <div className="arch-card-media arch-skeleton-block" />
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
