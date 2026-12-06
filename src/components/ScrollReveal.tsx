"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type RevealVariant = "fade-up" | "line" | "shutter";
export type RevealState = "idle" | "pending" | "visible";

type RevealCallback = (isIntersecting: boolean) => void;

let sharedObserver: IntersectionObserver | null = null;
const revealCallbacks = new WeakMap<Element, RevealCallback>();

function getSharedObserver(): IntersectionObserver {
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const callback = revealCallbacks.get(entry.target);
          if (callback) {
            callback(entry.isIntersecting);
          }
        }
      },
      {
        // Keep +24px buffer above top edge (>18px translateY) so top re-entry never oscillates.
        rootMargin: "24px 0px 0px 0px",
        threshold: 0.02,
      }
    );
  }
  return sharedObserver;
}

function isNearOrInViewport(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect();
  return rect.top < window.innerHeight && rect.bottom > -24;
}

export function useScrollReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [revealState, setRevealState] = useState<RevealState>("idle");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const observer = getSharedObserver();
    let frameId: number | null = null;
    let settled = false;

    revealCallbacks.set(el, (isIntersecting) => {
      settled = true;
      setRevealState(isIntersecting ? "visible" : "pending");
    });
    observer.observe(el);

    frameId = window.requestAnimationFrame(() => {
      frameId = null;
      if (settled) return;
      setRevealState(isNearOrInViewport(el) ? "visible" : "pending");
    });

    return () => {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
      revealCallbacks.delete(el);
      observer.unobserve(el);
    };
  }, []);

  return { ref, revealState };
}

interface RevealProps {
  as?: "div" | "li" | "article";
  variant?: RevealVariant;
  delayMs?: number;
  className?: string;
  children: ReactNode;
  ariaHidden?: boolean;
}

export function Reveal({
  as = "div",
  variant = "fade-up",
  delayMs = 0,
  className,
  children,
  ariaHidden,
}: RevealProps) {
  const { ref, revealState } = useScrollReveal<HTMLElement>();
  const style =
    delayMs > 0
      ? ({ "--reveal-delay": `${delayMs}ms` } as CSSProperties)
      : undefined;

  if (as === "li") {
    return (
      <li
        ref={ref as React.RefObject<HTMLLIElement>}
        className={className}
        style={style}
        data-reveal={variant}
        data-reveal-state={revealState}
        aria-hidden={ariaHidden}
      >
        {children}
      </li>
    );
  }

  if (as === "article") {
    return (
      <article
        ref={ref as React.RefObject<HTMLElement>}
        className={className}
        style={style}
        data-reveal={variant}
        data-reveal-state={revealState}
        aria-hidden={ariaHidden}
      >
        {children}
      </article>
    );
  }

  return (
    <div
      ref={ref as React.RefObject<HTMLDivElement>}
      className={className}
      style={style}
      data-reveal={variant}
      data-reveal-state={revealState}
      aria-hidden={ariaHidden}
    >
      {children}
    </div>
  );
}
