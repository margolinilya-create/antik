"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { site } from "@/lib/site";
import { COLLECTORS_PATH } from "@/lib/knowledge/navigation";
import { SearchOverlay } from "@/components/search/SearchOverlay";
import { ContactChannels, ContactIcons } from "@/components/marketing/ContactChannels";
import { CartLink } from "./CartLink";
import { FavoritesLink } from "./FavoritesLink";

const NAV_LEFT = [
  { href: "/catalog", label: "Каталог" },
  { href: "/sections", label: "Разделы" },
  { href: "/concierge", label: "Подбор под запрос" },
];

const NAV_RIGHT = [
  { href: COLLECTORS_PATH, label: "Коллекционеру" },
  { href: "/about", label: "О нас" },
];

const MOBILE_LINKS = [
  NAV_LEFT[0], NAV_LEFT[2],
  { href: "/sell", label: "Предложить антиквариат" },
  ...NAV_RIGHT,
];

export function SiteHeader() {
  const pathname = usePathname();
  const navLink = ({ href, label }: { href: string; label: string }) => (
    <Link
      key={href}
      href={href}
      aria-current={pathname === href ? "page" : undefined}
      className="flex min-h-11 items-center whitespace-nowrap font-medium underline-offset-8 hover:text-accent aria-[current]:text-accent aria-[current]:underline"
    >
      {label}
    </Link>
  );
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
    <header
      className="sticky top-0 z-40 border-b border-line bg-bg"
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <div className="mx-auto flex h-[62px] max-w-[1280px] items-center gap-2 px-4 sm:px-5 xl:h-[84px] xl:justify-between">
        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Закрыть меню" : "Открыть меню"}
          aria-expanded={open}
          aria-controls={open ? "mobile-menu" : undefined}
          className="flex size-11 -ml-2 items-center justify-center text-ink xl:hidden"
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
        <Link
          href="/"
          onClick={() => setOpen(false)}
          aria-label={`${site.name} — на главную`}
          className="flex min-h-11 items-center font-display text-[clamp(1.13rem,5.7vw,2rem)] tracking-[0.17em] text-accent"
        >
          {site.name}
        </Link>
        <div className="hidden gap-8 xl:flex">
          <nav aria-label="Коллекция" className="flex gap-8">{NAV_LEFT.map(navLink)}</nav>
          <nav aria-label="Галерея" className="flex gap-8">{NAV_RIGHT.map(navLink)}</nav>
        </div>
        <div className="-mr-3 ml-auto flex items-center xl:ml-0 xl:gap-1">
          <ContactIcons />
          <SearchOverlay onOpen={() => setOpen(false)} />
          <FavoritesLink onClick={() => setOpen(false)} />
          <CartLink onClick={() => setOpen(false)} />
        </div>
      </div>

      {/* Mobile menu panel */}
      {open && (
        <div id="mobile-menu" className="absolute inset-x-0 top-full max-h-[calc(100dvh-64px)] border-b overflow-y-auto overscroll-contain border-t border-line bg-bg xl:hidden">
          <nav aria-label="Меню сайта" className="mobile-menu-nav mx-auto flex max-w-[1320px] flex-col px-5 py-4">
            {MOBILE_LINKS.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className="mobile-menu-link flex min-h-11 items-center justify-between border-b border-line py-4 text-base text-ink transition-colors hover:text-ink"
              >
                {n.label} <ArrowUpRight size={17} aria-hidden />
              </Link>
            ))}
          </nav>
          <ContactChannels
            variant="list"
            className="grid gap-x-8 bg-surface px-5 py-3 sm:grid-cols-2"
            onFollow={() => setOpen(false)}
          />
        </div>
      )}
    </header>
  );
}

