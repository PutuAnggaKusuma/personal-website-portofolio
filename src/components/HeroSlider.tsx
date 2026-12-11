"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { InlineLinkSpinner } from "@/components/LinkPendingFeedback";
import { formatKategoriLabel, type Portofolio } from "@/types/portofolio";

interface HeroSliderProps {
  portofolios: Portofolio[];
}

interface HeroSlideItem {
  id: number | null;
  title: string;
  location: string;
  categoryLabel: string;
  year: string;
  imageUrl: string;
  href: string;
  isPlaceholder: boolean;
}

const FALLBACK_HERO_IMAGE =
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?fm=jpg&q=80&w=2400&auto=format&fit=crop";

export default function HeroSlider({ portofolios }: HeroSliderProps) {
  const projectSlides: HeroSlideItem[] = portofolios
    .filter((item) => Boolean(item.foto_bangunan))
    .slice(0, 5)
    .map((item) => ({
      id: item.id,
      title: item.nama_portofolio,
      location: item.lokasi_bangunan,
      categoryLabel: formatKategoriLabel(item.kategori_bangunan),
      year: item.tahun_bangunan,
      imageUrl: item.foto_bangunan,
      href: `/projects/${item.id}`,
      isPlaceholder: false,
    }));

  const slides: HeroSlideItem[] =
    projectSlides.length > 0
      ? projectSlides
      : [
          {
            id: null,
            title: "Contextual Architecture & Spatial Design",
            location: "Bali, Indonesia",
            categoryLabel: "Selected Portfolio Showcase (Placeholder)",
            year: "2026",
            imageUrl: FALLBACK_HERO_IMAGE,
            href: "#works",
            isPlaceholder: true,
          },
        ];

  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeIndex = activeIndex % slides.length;
  const current = slides[safeIndex];

  useEffect(() => {
    if (slides.length <= 1 || paused) return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mediaQuery.matches) return;

    const timer = window.setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 6000);

    return () => window.clearTimeout(timer);
  }, [slides.length, paused, activeIndex]);

  function handlePrev() {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }

  function handleNext() {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }

  const counterText = `${String(safeIndex + 1).padStart(2, "0")} / ${String(
    slides.length
  ).padStart(2, "0")}`;

  return (
    <section
      id="hero"
      className="arch-hero"
      aria-roledescription={slides.length > 1 ? "carousel" : undefined}
      aria-label="Featured portfolio showcase"
    >
      <div className="arch-hero-slides">
        {slides.map((slide, index) => (
          <div
            key={slide.id ?? "fallback-slide"}
            className={`arch-hero-slide ${
              index === safeIndex ? "is-active" : ""
            }`}
            aria-hidden={index !== safeIndex}
          >
            <img
              src={slide.imageUrl}
              alt={slide.title}
              fetchPriority={index === 0 ? "high" : "low"}
              loading="eager"
            />
          </div>
        ))}
        <div className="arch-hero-scrim" aria-hidden="true" />
      </div>

      <div className="arch-hero-content">
        <div className="arch-container">
          <div className="arch-hero-topmeta">
            <span>
              {current.isPlaceholder
                ? "Architectural Showcase"
                : "Featured Project"}
            </span>
            <span>{counterText}</span>
          </div>

          <h1 className="arch-hero-title">
            <Link href={current.href} className="arch-hero-title-link">
              <span>{current.title}</span>
              <InlineLinkSpinner tone="light" pendingText="Opening..." />
            </Link>
          </h1>

          <div className="arch-hero-rule" aria-hidden="true">
            <span className="arch-node" style={{ left: "0px" }} />
            <span className="arch-node" style={{ right: "0px" }} />
          </div>

          <div className="arch-hero-bottom">
            <div className="arch-hero-meta-pair">
              <span>{current.location}</span>
              <span>{current.categoryLabel}</span>
              <span>{current.year}</span>
            </div>

            <div className="arch-hero-controls">
              <Link href={current.href} className="arch-hero-btn">
                <span>
                  {current.isPlaceholder ? "[ Explore Works ]" : "[ View Project ]"}
                </span>
                <InlineLinkSpinner tone="light" pendingText="" />
              </Link>

              {slides.length > 1 && (
                <>
                  <button
                    type="button"
                    className="arch-hero-btn"
                    onClick={handlePrev}
                    aria-label="Previous project slide"
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    className="arch-hero-btn"
                    onClick={() => setPaused((prev) => !prev)}
                    aria-pressed={paused}
                    aria-label={
                      paused ? "Resume slide rotation" : "Pause slide rotation"
                    }
                  >
                    {paused ? "Play" : "Pause"}
                  </button>
                  <button
                    type="button"
                    className="arch-hero-btn"
                    onClick={handleNext}
                    aria-label="Next project slide"
                  >
                    Next
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
