"use client";

import { useEffect, useRef } from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/admin", label: "Дашборд" },
  { href: "/admin/items", label: "Предметы" },
  { href: "/admin/journal", label: "Журнал" },
  { href: "/admin/inquiries", label: "Заявки" },
  { href: "/admin/subscribers", label: "Подписчики" },
  { href: "/admin/testimonials", label: "Отзывы" },
  { href: "/admin/taxonomy", label: "Справочники" },
  { href: "/admin/marks", label: "Марки" },
  { href: "/admin/factories", label: "Фабрики" },
  { href: "/admin/clues", label: "Надписи" },
  { href: "/admin/glossary", label: "Словарь" },
  { href: "/admin/sources", label: "Источники" },
];

/**
 * Индикатор перехода по пункту меню. Вместо loading.tsx: Suspense-граница над страницами
 * админки вешала обновление после server action до следующего клика (CLAUDE.md §8).
 * Всегда в разметке, меняется только прозрачность — без сдвига вёрстки.
 */
function PendingHint() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className={`ml-2 inline-block size-3 rounded-full border-2 border-current border-t-transparent align-[-1px] transition-opacity ${
        pending ? "animate-spin opacity-70" : "opacity-0"
      }`}
    />
  );
}

export function AdminNav({ orientation }: { orientation: "side" | "top" }) {
  const path = usePathname();
  const nav = useRef<HTMLElement>(null);
  // Верхнее меню на телефоне прокручивается вбок: текущий раздел — в видимой части.
  useEffect(() => {
    if (orientation !== "top") return;
    nav.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [orientation, path]);
  return (
    <nav
      ref={nav}
      className={
        orientation === "side"
          ? "mt-6 flex flex-col gap-1 text-sm"
          : // Своя горизонтальная прокрутка без полосы: полоса не появляется и не сдвигает шапку.
            "flex gap-1 overflow-x-auto overscroll-x-contain text-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      }
    >
      {NAV.map((n) => {
        const active =
          n.href === "/admin" ? path === "/admin" : path.startsWith(n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 whitespace-nowrap rounded-md px-3 py-2 transition-colors ${
              active
                ? "bg-stone-900 text-white"
                : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
            }`}
          >
            {n.label}
            <PendingHint />
          </Link>
        );
      })}
    </nav>
  );
}
