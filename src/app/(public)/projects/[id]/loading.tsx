import PortfolioHeader from "@/components/PortfolioHeader";

export default function ProjectDetailsLoading() {
  return (
    <>
      <div
        className="arch-route-topbar"
        role="status"
        aria-live="polite"
        aria-label="Loading project details"
      />
      <PortfolioHeader overlayOnTop />

      <main>
        <section
          className="arch-loading-hero"
          aria-busy="true"
          aria-label="Loading project details"
        >
          <div className="arch-detail-hero-inner">
            <div className="arch-container">
              <div className="arch-loading-status">
                <span className="arch-spinner arch-spinner--light" aria-hidden="true" />
                <span>Loading Project Details...</span>
              </div>
              <div
                className="arch-skeleton-block arch-skeleton-block--dark"
                style={{ width: "min(460px, 80%)", height: "46px" }}
              />
              <div className="arch-hero-rule" aria-hidden="true">
                <span className="arch-node" style={{ left: "0px" }} />
                <span className="arch-node" style={{ right: "0px" }} />
              </div>
              <div
                className="arch-skeleton-block arch-skeleton-block--dark"
                style={{ width: "min(260px, 60%)", height: "16px" }}
              />
            </div>
          </div>
        </section>

        <section className="arch-spec-strip" aria-hidden="true">
          <div className="arch-container">
            <div className="arch-spec-grid">
              {[0, 1, 2, 3, 4].map((slot) => (
                <div key={slot}>
                  <div
                    className="arch-skeleton-block"
                    style={{ width: "56px", height: "12px", marginBottom: "8px" }}
                  />
                  <div
                    className="arch-skeleton-block"
                    style={{ width: "110px", height: "16px" }}
                  />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="arch-detail-body" aria-hidden="true">
          <div className="arch-container">
            <div className="arch-detail-narrative">
              <div className="arch-detail-aside">
                <div
                  className="arch-skeleton-block"
                  style={{ width: "140px", height: "12px", marginBottom: "12px" }}
                />
                <div
                  className="arch-skeleton-block"
                  style={{ width: "220px", height: "28px" }}
                />
              </div>
              <div className="arch-detail-text">
                <div
                  className="arch-skeleton-block"
                  style={{ width: "100%", height: "18px", marginBottom: "12px" }}
                />
                <div
                  className="arch-skeleton-block"
                  style={{ width: "92%", height: "18px", marginBottom: "12px" }}
                />
                <div
                  className="arch-skeleton-block"
                  style={{ width: "78%", height: "18px" }}
                />
              </div>
            </div>

            <div className="arch-gallery-grid">
              <div className="arch-gallery-item--wide">
                <div className="arch-gallery-btn arch-skeleton-block" />
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
