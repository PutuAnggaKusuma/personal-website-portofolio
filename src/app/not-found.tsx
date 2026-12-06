import type { Metadata } from "next";
import Link from "next/link";
import WikanMark from "@/components/WikanMark";

export const metadata: Metadata = {
  title: "404 | Wikan Architecture",
  description: "The requested page or portfolio project could not be found.",
};

export default function NotFound() {
  return (
    <div className="flex min-h-[100dvh] flex-col justify-between bg-white text-[#111111]">
      <header className="border-b border-[#E5E3DE] bg-white">
        <div className="mx-auto flex min-h-[72px] w-full max-w-[1440px] items-center justify-between gap-6 px-[clamp(20px,4vw,56px)]">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2.5 text-[13px] font-medium tracking-[0.14em] text-[#111111] uppercase"
          >
            <WikanMark tone="dark" size={28} />
            <span>Wikan</span>
          </Link>

          <nav aria-label="Fallback navigation" className="flex items-center gap-6">
            <Link
              href="/#works"
              className="inline-flex min-h-[44px] items-center text-[12px] font-medium tracking-[0.1em] text-[#111111] uppercase hover:text-[#8F4A2E]"
            >
              Works
            </Link>
            <Link
              href="/#contact"
              className="inline-flex min-h-[44px] items-center text-[12px] font-medium tracking-[0.1em] text-[#111111] uppercase hover:text-[#8F4A2E]"
            >
              Contact
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 items-center px-[clamp(20px,4vw,56px)] py-16">
        <div className="relative w-full max-w-2xl border-t border-[#111111] pt-10">
          <span
            aria-hidden="true"
            className="absolute -top-[3px] left-0 h-[6px] w-[6px] bg-[#8F4A2E]"
          />
          <span
            aria-hidden="true"
            className="absolute -top-[3px] right-0 h-[6px] w-[6px] bg-[#8F4A2E]"
          />

          <p className="text-[11px] font-medium tracking-[0.14em] text-[#8F4A2E] uppercase">
            404 / Page Not Found
          </p>

          <h1 className="mt-4 text-[clamp(2rem,4.5vw,3.35rem)] font-normal leading-[1.1] tracking-[-0.025em] text-[#111111]">
            This space does not exist.
          </h1>

          <p className="mt-5 max-w-[52ch] text-[15px] leading-[1.65] text-[#595959]">
            The page or project URL you opened may have been moved, renamed, or
            removed from the archive.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center justify-center bg-[#111111] px-6 text-[12px] font-medium tracking-[0.1em] text-white uppercase transition-colors hover:bg-[#8F4A2E]"
            >
              [ Return Home ]
            </Link>
            <Link
              href="/#works"
              className="inline-flex min-h-[44px] items-center justify-center border border-[#111111] bg-transparent px-6 text-[12px] font-medium tracking-[0.1em] text-[#111111] uppercase transition-colors hover:bg-[#111111] hover:text-white"
            >
              Browse Selected Works
            </Link>
          </div>
        </div>
      </main>

      <footer className="border-t border-[#E5E3DE] bg-white">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 px-[clamp(20px,4vw,56px)] py-6 text-[12px] text-[#595959]">
          <span>Wikan Architecture</span>
          <span>Bali, Indonesia</span>
        </div>
      </footer>
    </div>
  );
}
