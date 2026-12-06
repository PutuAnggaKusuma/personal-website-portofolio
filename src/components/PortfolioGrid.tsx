"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { CardPendingOverlay } from "@/components/LinkPendingFeedback";
import { Reveal, useScrollReveal } from "@/components/ScrollReveal";
import { normalizeKategoriFilter } from "@/lib/portofolio-validation";
import {
  KATEGORI_OPTIONS,
  formatKategoriLabel,
  type Portofolio,
} from "@/types/portofolio";

interface PortfolioGridProps {
  portofolios: Portofolio[];
  initialCategory?: string;
  errorMessage?: string | null;
}

const PAGE_SIZE = 8;

function RevealProjectCard({
  item,
  index,
}: {
  item: Portofolio;
  index: number;
}) {
  const { ref, revealState } = useScrollReveal<HTMLAnchorElement>();

  return (
    <Link
      ref={ref}
      href={`/projects/${item.id}`}
      className="arch-card"
      data-reveal="shutter"
      data-reveal-state={revealState}
      style={{ "--reveal-delay": `${(index % 4) * 65}ms` } as CSSProperties}
    >
      <div className="arch-card-media">
        <img
          src={item.foto_bangunan}
          alt={item.nama_portofolio}
          loading="lazy"
        />
        <span className="arch-card-corner" aria-hidden="true" />
        <CardPendingOverlay />
      </div>

      <div className="arch-card-meta">
        <div>
          <h3 className="arch-card-title">{item.nama_portofolio}</h3>
          <p className="arch-card-sub">
            {formatKategoriLabel(item.kategori_bangunan)} /{" "}
            {item.lokasi_bangunan}
          </p>
        </div>
        <span className="arch-card-year">{item.tahun_bangunan}</span>
      </div>
    </Link>
  );
}

export default function PortfolioGrid({
  portofolios,
  initialCategory = "",
  errorMessage = null,
}: PortfolioGridProps) {
  const [selectedCategory, setSelectedCategory] = useState(() =>
    normalizeKategoriFilter(initialCategory)
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filtered = portofolios.filter((item) => {
    const matchesCategory = selectedCategory
      ? item.kategori_bangunan.trim().toLowerCase() ===
        selectedCategory.trim().toLowerCase()
      : true;

    const matchesSearch = normalizedQuery
      ? item.nama_portofolio.toLowerCase().includes(normalizedQuery) ||
        item.lokasi_bangunan.toLowerCase().includes(normalizedQuery) ||
        item.tipe_bangunan.toLowerCase().includes(normalizedQuery)
      : true;

    return matchesCategory && matchesSearch;
  });

  const visibleItems = filtered.slice(0, visibleCount);
  const hasMore = visibleItems.length < filtered.length;
  const remainingCount = filtered.length - visibleItems.length;

  function handleCategoryChange(category: string) {
    setSelectedCategory(category);
    setVisibleCount(PAGE_SIZE);
  }

  function handleReset() {
    setSelectedCategory("");
    setSearchQuery("");
    setVisibleCount(PAGE_SIZE);
  }

  return (
    <section id="works" className="arch-works" aria-labelledby="works-heading">
      <div className="arch-container">
        <Reveal className="arch-works-header">
          <div>
            <p className="arch-eyebrow">02 / Selected Works</p>
            <h2 id="works-heading" className="arch-section-heading">
              Built &amp; Concept Archive
            </h2>
          </div>

          <p className="arch-works-count">
            {hasMore
              ? `Showing ${visibleItems.length} of ${filtered.length} projects`
              : `${filtered.length} ${
                  filtered.length === 1 ? "project" : "projects"
                }`}
          </p>
        </Reveal>

        <Reveal className="arch-toolbar" delayMs={70}>
          <ul className="arch-filter-list" aria-label="Filter projects by category">
            <li>
              <button
                type="button"
                className={`arch-filter-btn ${
                  selectedCategory === "" ? "is-active" : ""
                }`}
                aria-pressed={selectedCategory === ""}
                onClick={() => handleCategoryChange("")}
              >
                All
              </button>
            </li>
            {KATEGORI_OPTIONS.map((category) => {
              const isSelected =
                selectedCategory.toLowerCase() === category.value;
              return (
                <li key={category.value}>
                  <button
                    type="button"
                    className={`arch-filter-btn ${
                      isSelected ? "is-active" : ""
                    }`}
                    aria-pressed={isSelected}
                    onClick={() => handleCategoryChange(category.value)}
                  >
                    {category.label}
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="arch-search-wrap">
            <label htmlFor="works-search" className="sr-only">
              Search projects by title, location, or type
            </label>
            <input
              id="works-search"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="Search title or location"
              className="arch-search-input"
            />
            {searchQuery.trim().length > 0 && (
              <button
                type="button"
                className="arch-search-clear"
                onClick={() => {
                  setSearchQuery("");
                  setVisibleCount(PAGE_SIZE);
                }}
                aria-label="Clear project search"
              >
                Clear
              </button>
            )}
          </div>
        </Reveal>

        {errorMessage ? (
          <div className="arch-empty-state" role="alert">
            <p className="arch-empty-title">Unable to load projects</p>
            <p className="arch-empty-desc">{errorMessage}</p>
            <Link href="/admin" className="arch-action-btn">
              Check Admin Dashboard
            </Link>
          </div>
        ) : visibleItems.length > 0 ? (
          <div
            className={`arch-grid ${
              visibleItems.length >= 3 ? "arch-grid--asymmetric" : ""
            }`}
          >
            {visibleItems.map((item, index) => (
              <RevealProjectCard key={item.id} item={item} index={index} />
            ))}
          </div>
        ) : portofolios.length === 0 ? (
          <div className="arch-empty-state">
            <p className="arch-empty-title">No projects published yet</p>
            <p className="arch-empty-desc">
              Upload your first project from the admin dashboard. Its cover
              image will populate both the homepage hero slider and this archive.
            </p>
            <Link href="/admin" className="arch-action-btn">
              Open Admin Dashboard
            </Link>
          </div>
        ) : (
          <div className="arch-empty-state">
            <p className="arch-empty-title">No matching projects</p>
            <p className="arch-empty-desc">
              No projects match the selected category or search term. Reset the
              filters to browse all archived works.
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="arch-action-btn"
            >
              Reset Filter
            </button>
          </div>
        )}

        {hasMore && (
          <div className="arch-load-more">
            <button
              type="button"
              className="arch-action-btn"
              onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
            >
              Load More ({remainingCount} remaining)
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
