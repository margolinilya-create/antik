"use client";

import { useState, useEffect, useRef, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, Search, X } from "lucide-react";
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
  const menuRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const searchTriggerRef = useRef<HTMLButtonElement>(null);

  // Native modal keeps focus inside the menu and the page underneath inert.
  useEffect(() => {
    const menu = menuRef.current;
    if (!open || !menu) return;
    menu.showModal();
    closeRef.current?.focus();
    const desktop = window.matchMedia("(min-width: 80rem)");
    const onResize = (e: MediaQueryListEvent) => { if (e.matches) setOpen(false); };
    desktop.addEventListener("change", onResize);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      desktop.removeEventListener("change", onResize);
      document.body.style.overflow = previousOverflow;
      menu.close();
    };
  }, [open]);

  function openSearch() {
    // Release native modal inertness before focusing the shared search overlay.
    menuRef.current?.close();
    setOpen(false);
    searchTriggerRef.current?.click();
  }

  function keepMenuFocus(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== "Tab") return;
    const controls = event.currentTarget.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg">
      <div className="mx-auto grid max-w-[1320px] grid-cols-[auto_1fr_auto] items-center gap-2 px-4 py-3 min-[360px]:gap-3 sm:px-5 xl:grid-cols-3 xl:py-5">
        {/* Left: mobile burger / desktop category nav */}
        <div className="flex items-center md:justify-start">
          <button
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
          <SearchOverlay onOpen={() => setOpen(false)} triggerRef={searchTriggerRef} />
          <FavoritesLink onClick={() => setOpen(false)} />
          <CartLink onClick={() => setOpen(false)} />
        </div>
      </div>

      <dialog
        ref={menuRef}
        id="mobile-menu"
        data-mobile-menu
        aria-label="Навигация по сайту"
        onClose={() => setOpen(false)}
        onKeyDown={keepMenuFocus}
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden border-0 bg-bg p-0 text-ink"
      >
        <div className="flex h-full flex-col">
          <div className="mobile-menu-toolbar grid shrink-0 grid-cols-[auto_1fr_auto] items-center gap-2 border-b border-line px-4">
            <button
              ref={closeRef}
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Закрыть меню"
              className="-ml-2 flex size-11 items-center justify-center"
            >
              <X className="size-5" aria-hidden />
            </button>
            <Link
              href="/"
              onClick={() => setOpen(false)}
              aria-label={`${site.name} — на главную`}
              className="justify-self-center font-display text-[1.2rem] leading-none tracking-[0.2em] sm:text-[1.7rem]"
            >
              {site.name}
            </Link>
            <div className="flex items-center gap-2 min-[360px]:gap-4">
              <button
                type="button"
                onClick={openSearch}
                aria-label="Поиск по сайту"
                className="flex size-6 items-center justify-center text-muted hover:text-ink"
              >
                <Search className="size-5" aria-hidden />
              </button>
              <FavoritesLink onClick={() => setOpen(false)} />
              <CartLink onClick={() => setOpen(false)} />
            </div>
          </div>
          <nav aria-label="Меню сайта" className="mobile-menu-nav mx-auto w-full max-w-xl">
            <Link href="/catalog" onClick={() => setOpen(false)} className="mobile-menu-catalog flex items-center justify-between bg-ink px-5 text-bg transition-colors hover:bg-ink/85">
              <span className="font-display text-[2rem] leading-none">Каталог</span>
              <ArrowUpRight className="size-5" aria-hidden />
            </Link>
            <div className="mobile-menu-links">
              {[...MOBILE_EXTRA, ...NAV_RIGHT].map((n) => (
                <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="flex items-center text-ink transition-colors hover:text-accent">
                  {n.label}
                </Link>
              ))}
            </div>
          </nav>
        </div>
      </dialog>
    </header>
  );
}

