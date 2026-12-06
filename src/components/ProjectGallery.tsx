"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useScrollReveal } from "@/components/ScrollReveal";
import type { PortofolioMedia } from "@/types/portofolio";

function RevealGalleryButton({
  item,
  index,
  total,
  projectName,
  onRegisterRef,
  onOpen,
}: {
  item: PortofolioMedia;
  index: number;
  total: number;
  projectName: string;
  onRegisterRef: (el: HTMLButtonElement | null) => void;
  onOpen: () => void;
}) {
  const { ref: revealRef, revealState } = useScrollReveal<HTMLButtonElement>();

  return (
    <button
      ref={(el) => {
        revealRef.current = el;
        onRegisterRef(el);
      }}
      type="button"
      className="arch-gallery-btn"
      data-reveal="shutter"
      data-reveal-state={revealState}
      style={{ "--reveal-delay": `${(index % 3) * 70}ms` } as CSSProperties}
      onClick={onOpen}
      aria-label={`View gallery image ${index + 1} of ${total} for ${projectName}`}
    >
      <img
        src={item.media}
        alt={`${projectName} view ${index + 1}`}
        loading="lazy"
      />
    </button>
  );
}

interface ProjectGalleryProps {
  medias: PortofolioMedia[];
  projectName: string;
}

export default function ProjectGallery({
  medias,
  projectName,
}: ProjectGalleryProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const triggerRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const lastOpenedIndexRef = useRef<number | null>(null);
  const isOpen = lightboxIndex !== null;

  const handleClose = useCallback(() => {
    const returnIndex = lastOpenedIndexRef.current;
    setLightboxIndex(null);
    if (returnIndex !== null) {
      window.requestAnimationFrame(() => {
        triggerRefs.current[returnIndex]?.focus();
      });
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    closeButtonRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        handleClose();
      } else if (e.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % medias.length
        );
      } else if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + medias.length) % medias.length
        );
      }
    }

    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, medias.length, handleClose]);

  if (medias.length === 0) {
    return null;
  }

  function isWideItem(index: number): boolean {
    if (medias.length === 1) return true;
    if (medias.length === 2) return false;
    if (index % 3 === 0) return true;
    if (index === medias.length - 1 && index % 3 === 1) return true;
    return false;
  }

  const activeMedia =
    lightboxIndex !== null ? medias[lightboxIndex] ?? null : null;

  return (
    <section aria-label="Project visual gallery">
      <div className="arch-gallery-grid">
        {medias.map((item, index) => (
          <div
            key={item.id}
            className={isWideItem(index) ? "arch-gallery-item--wide" : ""}
          >
            <RevealGalleryButton
              item={item}
              index={index}
              total={medias.length}
              projectName={projectName}
              onRegisterRef={(el) => {
                triggerRefs.current[index] = el;
              }}
              onOpen={() => {
                lastOpenedIndexRef.current = index;
                setLightboxIndex(index);
              }}
            />
          </div>
        ))}
      </div>

      {activeMedia && lightboxIndex !== null && (
        <div
          className="arch-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`${projectName} image ${lightboxIndex + 1} of ${
            medias.length
          }`}
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
        >
          <div className="arch-lightbox-bar">
            <span className="arch-eyebrow arch-eyebrow--dark">
              {projectName} ({String(lightboxIndex + 1).padStart(2, "0")} /{" "}
              {String(medias.length).padStart(2, "0")})
            </span>

            <button
              ref={closeButtonRef}
              type="button"
              className="arch-hero-btn"
              onClick={handleClose}
              aria-label="Close image lightbox"
            >
              Close
            </button>
          </div>

          <div
            className="arch-lightbox-stage"
            onClick={(e) => {
              if (e.target === e.currentTarget) handleClose();
            }}
          >
            <img
              src={activeMedia.media}
              alt={`${projectName} view ${lightboxIndex + 1}`}
            />
          </div>

          {medias.length > 1 && (
            <div className="arch-lightbox-controls">
              <button
                type="button"
                className="arch-hero-btn"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex - 1 + medias.length) % medias.length
                  )
                }
                aria-label="Previous gallery image"
              >
                Prev
              </button>
              <button
                type="button"
                className="arch-hero-btn"
                onClick={() =>
                  setLightboxIndex((lightboxIndex + 1) % medias.length)
                }
                aria-label="Next gallery image"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
