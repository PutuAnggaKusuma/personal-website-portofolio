import Link from "next/link";
import { STUDIO_CONTACT } from "@/lib/contact";
import BackToTopButton from "./BackToTopButton";
import { Reveal } from "./ScrollReveal";
import StartConversationAction from "./StartConversationAction";
import WikanMark from "./WikanMark";

interface PortfolioFooterProps {
  showPrefooter?: boolean;
}

export default function PortfolioFooter({
  showPrefooter = true,
}: PortfolioFooterProps) {
  return (
    <div id="contact">
      {showPrefooter && (
        <section className="arch-prefooter" aria-labelledby="inquiry-heading">
          <div className="arch-container">
            <Reveal className="arch-prefooter-box">
              <p className="arch-eyebrow">05 / Direct Commission</p>
              <h2 id="inquiry-heading" className="arch-prefooter-title">
                Planning a private residence, interior fit-out, or spatial
                study?
              </h2>
              <div className="arch-prefooter-actions">
                <StartConversationAction />
                <Link href="/brief" className="arch-bracket-link">
                  [ Project Brief Form ]
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      <footer
        className={
          showPrefooter ? "arch-footer" : "arch-footer arch-footer--standalone"
        }
      >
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
                <a
                  href={STUDIO_CONTACT.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="arch-footer-link"
                >
                  {STUDIO_CONTACT.phoneDisplay}
                </a>
              </div>

              <div>
                <p className="arch-footer-label">Project Inquiries</p>
                <a
                  href={STUDIO_CONTACT.gmailUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="arch-footer-link"
                >
                  {STUDIO_CONTACT.email}
                </a>
              </div>

              <div>
                <p className="arch-footer-label">Instagram</p>
                <a
                  href={STUDIO_CONTACT.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="arch-footer-link"
                >
                  {STUDIO_CONTACT.instagramHandle}
                </a>
              </div>

              <div>
                <p className="arch-footer-label">Commissions</p>
                <p className="arch-footer-value">Open for Inquiries</p>
              </div>
            </div>

            <div className="arch-footer-bottom">
              <span>2026 Wikan. All rights reserved.</span>
            </div>
          </Reveal>
        </div>
      </footer>

      <BackToTopButton />
    </div>
  );
}
