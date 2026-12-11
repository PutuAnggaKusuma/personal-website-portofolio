import type { Metadata } from "next";
import Link from "next/link";
import BriefWizardForm from "@/components/BriefWizardForm";
import PortfolioFooter from "@/components/PortfolioFooter";
import PortfolioHeader from "@/components/PortfolioHeader";

export const metadata: Metadata = {
  title: "Client Information Form | Wikan Architecture",
  description:
    "Client Information Form to help Wikan design an architectural or spatial project tailored to your needs and preferences.",
};

export default function ProjectBriefPage() {
  return (
    <>
      <PortfolioHeader />

      <main className="bg-[#F7F6F3] pb-20 pt-28">
        <div className="arch-container">
          <div className="mb-8 border-b border-[#D9D7D2] pb-6">
            <Link
              href="/#contact"
              className="inline-flex min-h-[38px] items-center text-[11px] font-medium uppercase tracking-[0.12em] text-[#595959] hover:text-[#111111]"
            >
              [ Back to Contact ]
            </Link>
            <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.14em] text-[#8F4A2E]">
              Client Information Form - Commercial
            </p>
            <h1 className="mt-2 text-[clamp(1.85rem,4vw,3rem)] font-normal leading-[1.12] tracking-[-0.025em] text-[#111111]">
              Architectural Designer Documents
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#595959]">
              * To help us design a project tailored to your needs and
              preferences, please complete this form in detail and openly
              describe any specific requirements or preferences you may have. We
              appreciate your transparency throughout this process.
            </p>
          </div>

          <BriefWizardForm />
        </div>
      </main>

      <PortfolioFooter showPrefooter={false} />
    </>
  );
}
