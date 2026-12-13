"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { site } from "@/lib/site";
import { SearchOverlay } from "@/components/search/SearchOverlay";
import { CartLink } from "./CartLink";
import { FavoritesLink } from "./FavoritesLink";

const NAV_LEFT = [
  { href: "/catalog?category=zhivopis", label: "Живопись" },
  { href: "/catalog?category=ikony", label: "Иконы" },
  { href: "/catalog?category=farfor", label: "Фарфор" },
  { href: "/catalog", label: "Каталог" },
];

const NAV_RIGHT = [
  { href: "/brands", label: "Бренды" },
  { href: "/journal", label: "Журнал" },
  { href: "/about", label: "О нас" },
];

const MOBILE_EXTRA = [
  { href: "/concierge", label: "Подбор под запрос" },
  { href: "/sell", label: "Предложить антиквариат" },
  { href: "/marki", label: "Справочник клейм" },
];

const linkCls =
  "link-underline whitespace-nowrap py-1 text-[0.7rem] font-medium uppercase tracking-[0.2em] text-muted transition-colors hover:text-ink";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  // While the mobile menu is open: close on Escape and lock body scroll.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const desktop = window.matchMedia("(min-width: 80rem)");
    const onResize = (e: MediaQueryListEvent) => { if (e.matches) setOpen(false); };
    desktop.addEventListener("change", onResize);
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onResize);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg">
      <div className="mx-auto grid max-w-[1320px] grid-cols-[auto_1fr_auto] items-center gap-2 px-4 py-3 min-[360px]:gap-3 sm:px-5 xl:grid-cols-3 xl:py-5">
        {/* Left: mobile burger / desktop category nav */}
        <div className="flex items-center md:justify-start">
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Закрыть меню" : "Открыть меню"}
            aria-expanded={open}
            aria-controls={open ? "mobile-menu" : undefined}
            className="flex size-9 -ml-1 items-center justify-center text-ink xl:hidden"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
          <nav aria-label="Коллекция" className="hidden items-center gap-4 xl:flex xl:gap-7">
            {NAV_LEFT.map((n) => (
              <Link key={n.href} href={n.href} className={linkCls}>
                {n.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Center: wordmark */}
        <Link
          href="/"
          onClick={() => setOpen(false)}
          aria-label={`${site.name} — на главную`}
          className="flex flex-col items-center justify-center leading-none"
        >
          <span className="font-display text-[1.35rem] tracking-[0.2em] text-ink sm:text-[1.7rem] sm:tracking-[0.3em]">
            {site.name}
          </span>
          <span className="mt-2 hidden text-[0.55rem] tracking-[0.34em] text-faint sm:block">
            {site.wordmarkTagline}
          </span>
        </Link>

        {/* Right: desktop nav + utilities */}
        {/* Значки — поле касания 24 × 24 (WCAG 2.5.8); на экране уже 360 px промежутки меньше — без выхода за край. */}
        <div className="flex items-center justify-end gap-2 min-[360px]:gap-4 xl:gap-6">
          <nav aria-label="Галерея" className="hidden items-center gap-4 xl:flex xl:gap-7">
            {NAV_RIGHT.map((n) => (
              <Link key={n.href} href={n.href} className={linkCls}>
                {n.label}
              </Link>
            ))}
          </nav>
          <SearchOverlay onOpen={() => setOpen(false)} />
          <FavoritesLink onClick={() => setOpen(false)} />
          <CartLink onClick={() => setOpen(false)} />
        </div>
      </div>

      {/* Mobile menu panel */}
      {open && (
        <div id="mobile-menu" className="max-h-[calc(100svh-8rem)] overflow-y-auto overscroll-contain border-t border-line bg-bg xl:hidden">
          <nav aria-label="Меню сайта" className="mobile-menu-nav mx-auto flex max-w-[1320px] flex-col px-5 py-4">
            {[NAV_LEFT[3], ...MOBILE_EXTRA, ...NAV_RIGHT].map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className="mobile-menu-link flex min-h-11 items-center border-b border-line/60 py-4 text-sm uppercase tracking-[0.18em] text-muted transition-colors hover:text-ink"
              >
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}

