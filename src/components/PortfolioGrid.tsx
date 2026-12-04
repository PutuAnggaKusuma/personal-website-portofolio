"use client";

import Link from "next/link";
import { useState } from "react";
import { KATEGORI_OPTIONS, type Portofolio } from "@/types/portofolio";

interface PortfolioGridProps {
  portofolios: Portofolio[];
  initialCategory?: string;
}

const PAGE_SIZE = 6;

export default function PortfolioGrid({
  portofolios,
  initialCategory = "",
}: PortfolioGridProps) {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filtered = selectedCategory
    ? portofolios.filter(
        (item) =>
          item.kategori_bangunan.toLowerCase() === selectedCategory.toLowerCase()
      )
    : portofolios;

  const visibleItems = filtered.slice(0, visibleCount);
  const hasMore = visibleItems.length < filtered.length;

  function handleCategoryChange(category: string) {
    setSelectedCategory(category);
    setVisibleCount(PAGE_SIZE);
  }

  return (
    <section id="project">
      <div className="project-list">
        <ul className="project-category">
          <li>
            <button
              type="button"
              className={selectedCategory === "" ? "active" : ""}
              onClick={() => handleCategoryChange("")}
            >
              All Project
            </button>
          </li>
          {KATEGORI_OPTIONS.map((category) => (
            <li key={category.value}>
              <button
                type="button"
                className={
                  selectedCategory.toLowerCase() === category.value ? "active" : ""
                }
                onClick={() => handleCategoryChange(category.value)}
              >
                {category.label}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="row">
        {visibleItems.length > 0 ? (
          <div className="wrapper">
            {visibleItems.map((item) => (
              <Link
                key={item.id}
                className="list-porto"
                href={`/projects/${item.id}`}
              >
                <img
                  src={item.foto_bangunan}
                  alt={item.nama_portofolio}
                  className="porto-image-1"
                />
                <div className="list-porto-descriptions">
                  <p className="porto-title">{item.nama_portofolio}</p>
                  <p className="porto-desc">{item.tahun_bangunan}</p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="py-12 text-center text-gray-500">Tidak Ada Data</p>
        )}
      </div>

      {hasMore && (
        <div className="load-more">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
          >
            LOAD MORE ...
          </button>
        </div>
      )}
    </section>
  );
}
