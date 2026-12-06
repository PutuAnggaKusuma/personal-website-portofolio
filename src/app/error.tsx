"use client";

import Link from "next/link";
import { useEffect } from "react";
import WikanMark from "@/components/WikanMark";

export default function AppError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string"
      ? (error as { digest: string }).digest
      : null;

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

          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center text-[12px] font-medium tracking-[0.1em] text-[#111111] uppercase hover:text-[#8F4A2E]"
          >
            Home
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 items-center px-[clamp(20px,4vw,56px)] py-16">
        <div
          role="alert"
          className="relative w-full max-w-2xl border-t border-[#111111] pt-10"
        >
          <span
            aria-hidden="true"
            className="absolute -top-[3px] left-0 h-[6px] w-[6px] bg-[#8F4A2E]"
          />
          <span
            aria-hidden="true"
            className="absolute -top-[3px] right-0 h-[6px] w-[6px] bg-[#8F4A2E]"
          />

          <p className="text-[11px] font-medium tracking-[0.14em] text-[#8F4A2E] uppercase">
            500 / Unexpected Error
          </p>

          <h1 className="mt-4 text-[clamp(2rem,4.5vw,3.35rem)] font-normal leading-[1.1] tracking-[-0.025em] text-[#111111]">
            Unable to render this page right now.
          </h1>

          <p className="mt-5 max-w-[54ch] text-[15px] leading-[1.65] text-[#595959]">
            A temporary server or connection issue interrupted loading this
            view. Try reloading the section or return to the portfolio homepage.
          </p>

          {digest && (
            <p className="mt-3 text-[12px] tracking-[0.06em] text-[#595959]">
              Reference ID: <code>{digest}</code>
            </p>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => retry()}
              className="inline-flex min-h-[44px] items-center justify-center bg-[#111111] px-6 text-[12px] font-medium tracking-[0.1em] text-white uppercase transition-colors hover:bg-[#8F4A2E]"
            >
              [ Try Again ]
            </button>
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center justify-center border border-[#111111] bg-transparent px-6 text-[12px] font-medium tracking-[0.1em] text-[#111111] uppercase transition-colors hover:bg-[#111111] hover:text-white"
            >
              Return Home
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
