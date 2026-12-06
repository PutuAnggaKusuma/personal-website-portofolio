import Link from "next/link";
import BackToTopButton from "./BackToTopButton";
import { Reveal } from "./ScrollReveal";
import StartConversationAction from "./StartConversationAction";
import WikanMark from "./WikanMark";

export default function PortfolioFooter() {
  return (
    <div id="contact">
      <section className="arch-prefooter" aria-labelledby="inquiry-heading">
        <div className="arch-container">
          <Reveal className="arch-prefooter-box">
            <p className="arch-eyebrow">05 / Direct Commission</p>
            <h2 id="inquiry-heading" className="arch-prefooter-title">
              Planning a private residence, interior fit-out, or spatial study?
            </h2>
            <StartConversationAction />
          </Reveal>
        </div>
      </section>

      <footer className="arch-footer">
        <div className="arch-container">
          <Reveal className="arch-footer-inner" delayMs={60}>
            <div className="arch-footer-top">
              <div className="arch-footer-brand">
                <WikanMark tone="dark" size={26} />
                <span>Wikan Architecture</span>
              </div>
              <div>
                <p className="arch-footer-label">Practice Location</p>
                <p className="arch-footer-value">Bali, Indonesia</p>
              </div>
            </div>

            <div className="arch-footer-columns">
              <div>
                <p className="arch-footer-label">Phone</p>
                <a href="tel:+6283115392387" className="arch-footer-link">
                  +6283115392387
                </a>
              </div>

              <div>
                <p className="arch-footer-label">Project Inquiries</p>
                <a
                  href="mailto:Wikans@gmail.com"
                  className="arch-footer-link"
                >
                  Wikans@gmail.com
                </a>
              </div>

              <div>
                <p className="arch-footer-label">Instagram</p>
                <a
                  href="https://www.instagram.com/at.maha"
                  target="_blank"
                  rel="noreferrer"
                  className="arch-footer-link"
                >
                  @at.maha
                </a>
              </div>

              <div>
                <p className="arch-footer-label">Workspace</p>
                <Link href="/admin" className="arch-footer-link">
                  Admin Dashboard
                </Link>
              </div>
            </div>

            <div className="arch-footer-bottom">
              <span>2026 Wikan. All rights reserved.</span>
              <span>
                Note: Studio bio and contact entries can be updated prior to
                launch.
              </span>
            </div>
          </Reveal>
        </div>
      </footer>

      <BackToTopButton />
    </div>
  );
}
