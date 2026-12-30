"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, ChevronDown, Search } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { KnowledgeSection } from "@/lib/knowledge/navigation";

const sections = [
  ["marks", "/marki", "Клейма"],
  ["clues", "/marki/priznaki", "Надписи"],
  ["brands", "/brands", "Мануфактуры"],
  ["glossary", "/slovar", "Словарь"],
  ["journal", "/journal", "Журнал"],
] as const;
const search = "/search?scope=knowledge";
const hub = { href: "/collectors", label: "Коллекционеру" };
type Destination = { href: string; label: string };
type Props = {
  active: KnowledgeSection | "clues" | "search";
  back?: Destination;
  children?: ReactNode;
};

// Только для перехода в этой вкладке. Прямая ссылка всегда открывает обычную навигацию.
let origin: (Destination & { target: string; depth: number }) | undefined;

export function KnowledgeNav({ active, back, children }: Props) {
  const path = usePathname();
  const menu = useRef<HTMLDivElement>(null);
  const [from] = useState(() => origin?.target === path ? origin : null);
  const parent = from ?? back ?? hub;
  useEffect(() => {
    origin = undefined;
    // У обычной ссылки на букву или раздел браузер создаёт запись без
    // состояния маршрута. Сохраняем его для возврата к списку из карточки.
    const pageState = history.state;
    const position = pageState?.reliquaPosition;
    let frame = 0;
    if (position?.href === location.href && Number.isFinite(position.y)) {
      // Высота списка меняется, когда шкала восстанавливает фильтр.
      frame = requestAnimationFrame(() => {
        if (position.href === location.href) window.scrollTo({ top: position.y, behavior: "instant" });
      });
    }
    function remember(event: MouseEvent) {
      if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || event.button) return;
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (!link || link.origin !== location.origin || !link.closest(".k-page") || link.closest(".k-nav")) return;
      const isResults = path === "/marki" && location.search;
      const index = sections.find(([, url]) => url === path);
      const timeline = !!link.closest("#brand-marks") && link.pathname.startsWith(path + "/");
      const country = path.startsWith("/marki/strana/");
      if ((!timeline && !country && !index && path !== "/search") || link.pathname === path || link.target === "_blank") return;
      history.replaceState({
        ...(history.state ?? pageState),
        reliquaPosition: { href: location.href, y: window.scrollY },
      }, "");
      origin = {
        href: path + location.search + location.hash,
        target: link.pathname,
        depth: history.length,
        label: timeline ? "К клеймам" : country ? "К фабрикам" : isResults ? "К результатам" : index?.[2] ?? "К поиску",
      };
    }
    document.addEventListener("click", remember, true);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("click", remember, true);
    };
  }, [path]);

  return (
    <nav aria-label="Разделы для коллекционера" className="k-nav">
      <Link href={parent.href} className="k-back" onNavigate={event => {
        // Возвращаем именно запись списка вместе с позицией, годом и фильтрами.
        // У прямой ссылки и после переходов по оглавлению остаётся обычный href.
        if (from && from.target === location.pathname && history.length === from.depth + 1) {
          event.preventDefault();
          history.back();
        }
      }}><ArrowLeft size={17} aria-hidden />{parent.label}</Link>
      {children || (
        <button popoverTarget="collector-links" className="k-menu">
          Все разделы <ChevronDown size={16} aria-hidden />
        </button>
      )}
      <div id="collector-links" className="k-popup" ref={menu} popover="auto">
        {[hub, ...sections.map(([, href, label]) => ({ href, label })), { href: search, label: "Поиск по разделу" }].map(item => (
          <Link key={item.href} href={item.href} onClick={() => menu.current?.hidePopover?.()}>{item.label}</Link>
        ))}
      </div>
      <div className="k-links">
        {sections.map(([key, href, label]) => (
          <Link key={key} href={href} aria-current={key === active ? "location" : undefined}>{label}</Link>
        ))}
        <Link href={search} aria-current={active === "search" ? "location" : undefined}>
          <Search size={16} aria-hidden />Поиск по разделу
        </Link>
      </div>
    </nav>
  );
}
