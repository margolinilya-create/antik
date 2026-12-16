"use client";

import { useEffect, useRef } from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  BookOpen, ContactRound, Inbox, Landmark, LayoutGrid, LibraryBig, ListTree, Menu, Newspaper,
  PackageOpen, PanelsTopLeft, Plus, ScanText, Stamp, Star, UsersRound, X, type LucideIcon,
} from "lucide-react";

type Destination = [string, string, LucideIcon];
const overview: Destination = ["/admin", "Обзор", LayoutGrid];
const items: Destination = ["/admin/items", "Предметы", PackageOpen];
const inquiries: Destination = ["/admin/inquiries", "Заявки", Inbox];
const groups: [string, Destination[]][] = [
  ["Галерея", [items, ["/admin/showcase", "Витрина", PanelsTopLeft], ["/admin/taxonomy", "Справочники", ListTree], ["/admin/factories", "Фабрики", Landmark]]],
  ["Клиенты", [inquiries, ["/admin/interests", "Интересанты", ContactRound], ["/admin/subscribers", "Подписчики", UsersRound], ["/admin/testimonials", "Отзывы", Star]]],
  ["Энциклопедия", [
    ["/admin/marks", "Марки и клейма", Stamp], ["/admin/clues", "Надписи", ScanText],
    ["/admin/glossary", "Словарь", BookOpen], ["/admin/sources", "Источники", LibraryBig],
  ]],
  ["Публикации", [["/admin/journal", "Журнал", Newspaper]]],
];

function PendingHint() {
  const { pending } = useLinkStatus();
  return pending ? <span className="admin-pending" aria-hidden /> : null;
}

export function AdminNav({ orientation, count, profile }: {
  orientation: "side" | "bottom";
  count?: number;
  profile?: React.ReactNode;
}) {
  const path = usePathname();
  const params = useSearchParams();
  const dialog = useRef<HTMLDialogElement>(null);
  const mobile = orientation === "bottom";
  const active = (href: string) => path === href || (href !== "/admin" && path.startsWith(href + "/"));

  useEffect(() => {
    const node = dialog.current;
    const wide = matchMedia("(min-width: 960px)");
    const close = () => node?.close();
    wide.addEventListener("change", close);
    return () => { wide.removeEventListener("change", close); close(); };
  }, [path]);

  function entry([href, label, Icon]: Destination) {
    return (
      <Link key={href} href={href} prefetch={false} aria-current={active(href) ? "page" : undefined}
        onClick={() => dialog.current?.close()}>
        <Icon size={mobile ? 21 : 18} strokeWidth={1.6} aria-hidden />
        <span>{label}</span>
        {href === inquiries[0] && !!count && <span className="admin-badge" aria-label={`Новых заявок: ${count}`}>{count}</span>}
        <PendingHint />
      </Link>
    );
  }
  const sections = groups.map(([name, links]) => {
    const visible = mobile ? links.filter((v) => v !== items && v !== inquiries) : links;
    return (
      <div key={name}>
        <p>{name}</p>
        {visible.map(entry)}
      </div>
    );
  });
  if (!mobile) {
    return <nav className="admin-sections" aria-label="Разделы админки">{entry(overview)}{sections}</nav>;
  }

  if (/^\/admin\/items\/(new|[^/]+\/edit)$/.test(path) ||
      (active(inquiries[0]) && params.has("id"))) return null;
  return (
    <>
      <nav className="admin-bottom" aria-label="Основное меню">
        {entry(overview)}{entry(items)}
        <Link className="admin-add" href="/admin/items/new" aria-label="Добавить предмет"><Plus aria-hidden /></Link>
        {entry(inquiries)}
        <button type="button" aria-haspopup="dialog" data-current={![overview, items, inquiries].some(([href]) => active(href))}
          onClick={() => dialog.current?.showModal()}>
          <Menu size={21} aria-hidden />Ещё
        </button>
      </nav>
      <dialog className="admin-more" ref={dialog} aria-labelledby="admin-more-title"
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <div>
          <div className="admin-more-head">
            <h2 id="admin-more-title">Все разделы</h2>
            <button type="button" aria-label="Закрыть" onClick={() => dialog.current?.close()}><X size={21} /></button>
          </div>
          <nav className="admin-sections" aria-label="Другие разделы">{sections}</nav>
          {profile}
        </div>
      </dialog>
    </>
  );
}
