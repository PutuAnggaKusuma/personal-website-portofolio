"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import WikanMark from "./WikanMark";

interface PortfolioHeaderProps {
  overlayOnTop?: boolean;
}

const NAV_ITEMS = [
  { href: "/#about", label: "About" },
  { href: "/#works", label: "Works" },
  { href: "/#approach", label: "Approach" },
  { href: "/#contact", label: "Contact" },
];

export default function PortfolioHeader({
  overlayOnTop = false,
}: PortfolioHeaderProps) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 48);
    }

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenuOpen(false);
        toggleRef.current?.focus();
      }
    }

    window.addEventListener("keydown", onKeyDown);

    const desktopQuery = window.matchMedia("(min-width: 768px)");
    function onDesktopChange(e: MediaQueryListEvent) {
      if (e.matches) {
        setMenuOpen(false);
      }
    }
    desktopQuery.addEventListener("change", onDesktopChange);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      desktopQuery.removeEventListener("change", onDesktopChange);
    };
  }, [menuOpen]);

  function handleBrandClick(e: React.MouseEvent<HTMLAnchorElement>) {
    setMenuOpen(false);
    if (pathname === "/") {
      e.preventDefault();
      if (window.location.hash) {
        window.history.replaceState(null, "", "/");
      }
      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      window.scrollTo({
        top: 0,
        behavior: prefersReduced ? "auto" : "smooth",
      });
    }
  }

  function handleNavClick(
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) {
    setMenuOpen(false);
    if (pathname === "/" && href.startsWith("/#")) {
      const targetId = href.slice(2);
      const target = document.getElementById(targetId);
      if (target) {
        e.preventDefault();
        if (window.location.hash !== `#${targetId}`) {
          window.history.pushState(null, "", href);
        }
        const prefersReduced = window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches;
        target.scrollIntoView({
          behavior: prefersReduced ? "auto" : "smooth",
        });
      }
    }
  }

  const useOverlay = overlayOnTop && !scrolled && !menuOpen;

  return (
    <header
      className={`arch-header ${
        useOverlay ? "arch-header--overlay" : "arch-header--solid"
      }`}
    >
      <div className="arch-container">
        <nav className="arch-nav-inner" aria-label="Primary navigation">
          <Link href="/" className="arch-brand" onClick={handleBrandClick}>
            <WikanMark tone={useOverlay ? "light" : "dark"} size={28} />
            <span>Wikan</span>
          </Link>

          <ul className="arch-nav-links">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={(e) => handleNavClick(e, item.href)}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>

          <button
            ref={toggleRef}
            type="button"
            className="arch-menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? "Close" : "Menu"}
          </button>
        </nav>
      </div>

      {menuOpen && (
        <div id="mobile-nav-drawer" className="arch-mobile-drawer">
          <div className="arch-container">
            <ul>
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={(e) => handleNavClick(e, item.href)}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </header>
  );
}
