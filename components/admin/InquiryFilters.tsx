"use client";

import { useState, useRef, useEffect, useLayoutEffect, type ReactNode } from "react";
import Link from "next/link";
import { CalendarDays, ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import { INQUIRY_STATUSES, INQUIRY_STATUS_LABEL, INQUIRY_TYPES, INQUIRY_TYPE_LABEL } from "@/lib/admin/labels";
import { inboxHref, inquiryParams, type InboxParams } from "@/lib/admin/inquiry-filters";
import { searchInquiries } from "@/app/(admin)/admin/inquiries/actions";
import type { InquiryStatus } from "@/types/database";

const labels = { new: "Новые", in_progress: "В работе", won: "Сделки", lost: "Отказы" };

function TypeOptions() {
  return (
    <>
      <option value="">Все типы</option>
      {INQUIRY_TYPES.map((t) => <option value={t} key={t}>{INQUIRY_TYPE_LABEL[t]}</option>)}
    </>
  );
}

function HiddenFilters({ params }: { params: Partial<InboxParams> }) {
  return Object.entries(params).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />);
}

export function InquiryFilters({
  params, counts, query, children, selected, listHref,
}: {
  params: InboxParams;
  counts: Record<InquiryStatus, number> | null;
  query?: string;
  children: ReactNode;
  selected?: string;
  listHref: string;
}) {
  const panel = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [from, setFrom] = useState(params.from);
  const [to, setTo] = useState(params.to);
  const { status, type, item, search } = params;
  const total = counts && Object.values(counts).reduce((a, b) => a + b, 0);
  const active = type || params.from || params.to || item;
  const show = () => {
    setFrom(params.from);
    setTo(params.to);
    panel.current?.showModal();
  };

  // При смене статуса строка может выйти из фильтра. Открываем уже выбранную
  // карточку по её полному адресу, чтобы сервер сохранил выбор и при обновлении.
  // Переход не добавляет шаг в историю. На телефоне сначала нужен сам список.
  useEffect(() => {
    if (selected || window.matchMedia("(max-width: 959px)").matches) return;
    const first = list.current?.querySelector<HTMLAnchorElement>("[data-row]")?.getAttribute("href");
    if (first) window.location.replace(first);
  }, [selected, listHref]);

  // На телефоне при переходе к карточке список скрыт. Восстанавливаем его
  // прокрутку и фокус при возврате как стрелкой, так и системной кнопкой.
  useLayoutEffect(() => {
    if (!window.matchMedia("(max-width: 959px)").matches) return;
    if (selected) {
      window.scrollTo(0, 0);
      document.querySelector<HTMLElement>(".iq-back")?.focus({ preventScroll: true });
      return;
    }
    try {
      const raw = sessionStorage.getItem("reliqua.inbox.scroll");
      if (!raw) return;
      sessionStorage.removeItem("reliqua.inbox.scroll");
      const prev = JSON.parse(raw);
      if (prev.path !== listHref) return;
      const link = Array.from(list.current?.querySelectorAll<HTMLAnchorElement>("[data-row]") ?? [])
        .find((el) => el.dataset.row === prev.id);
      link?.focus({ preventScroll: true });
      window.scrollTo(0, prev.y);
    } catch { /* Хранилище отключено. Навигация всё равно доступна. */ }
  }, [selected, listHref]);

  return (
    <>
      <div className="iq-filters" data-inquiry-filters>
        <nav className="iq-tabs" aria-label="Статус заявки">
          <Link href={inboxHref({ ...params, status: undefined })} aria-current={!status ? "page" : undefined}>Все <span>{total}</span></Link>
          {INQUIRY_STATUSES.map((s) => (
            <Link key={s} href={inboxHref({ ...params, status: s })} aria-current={status === s ? "page" : undefined}>
              {labels[s]} <span>{counts?.[s]}</span>
            </Link>
          ))}
          <button type="button" onClick={show} data-current={status === "won" || status === "lost"}>
            {status === "won" || status === "lost" ? labels[status] : "Ещё"}
          </button>
        </nav>
        <div className="iq-quick">
          <label>
            <select aria-label="Тип заявки" value={type ?? ""} onChange={(e) => {
              window.location.assign(inboxHref({ ...params, type: e.target.value as InboxParams["type"] }));
            }}><TypeOptions /></select>
            <ChevronDown size={14} />
          </label>
          <button type="button" onClick={show}>
            <CalendarDays size={16} />{params.from || params.to ? "Период" : "Всё время"}<ChevronDown size={14} />
          </button>
        </div>
      </div>
      {active && <div className="iq-active">
        {item && <span>По предмету</span>}
        {type && <span>{INQUIRY_TYPE_LABEL[type]}</span>}
        {params.from && <span>с {params.from.split("-").reverse().join(".")}</span>}
        {params.to && <span>по {params.to.split("-").reverse().join(".")}</span>}
        <Link href={inboxHref({ status, search })}>Сбросить фильтры</Link>
      </div>}
      <div className="iq-list" ref={list} data-inquiry-list onClick={(event) => {
        const row = (event.target as Element).closest<HTMLElement>("[data-row]");
        if (!row || !window.matchMedia("(max-width: 959px)").matches) return;
        try {
          sessionStorage.setItem("reliqua.inbox.scroll", JSON.stringify({ path: listHref, y: window.scrollY, id: row.dataset.row }));
        } catch { /* Нет доступа к sessionStorage. */ }
      }}>
        <div className="iq-search">
          <form action={searchInquiries} role="search" key={params.search ?? ""}>
            <HiddenFilters params={params} />
            <button type="submit" aria-label="Искать"><Search size={18} /></button>
            <input name="query" type="search" placeholder="Номер, имя или контакт" aria-label="Найти заявку" maxLength={160}
              autoComplete="off" defaultValue={query ?? ""} />
            {search && <Link href={inboxHref({ ...params, search: undefined })} aria-label="Очистить поиск"><X size={16} /></Link>}
          </form>
          <button type="button" onClick={show} aria-label="Фильтры заявок"><SlidersHorizontal size={18} /></button>
        </div>
        <div className="iq-rows">{children}</div>
      </div>
      <dialog className="iq-dialog" ref={panel} aria-labelledby="iq-filters-heading">
        <div>
          <h2 id="iq-filters-heading">Фильтры заявок</h2>
          <button type="button" aria-label="Закрыть" onClick={() => panel.current?.close()}><X size={20} /></button>
        </div>
        <form key={listHref} action="/admin/inquiries" method="get" onSubmit={(e) => {
          e.preventDefault();
          const fields = Object.fromEntries(new FormData(e.currentTarget));
          window.location.assign(inboxHref(inquiryParams(fields)));
        }}>
          <HiddenFilters params={{ item, search }} />
          <label>Статус
            <select name="status" defaultValue={status ?? ""}>
              <option value="">Все статусы</option>
              {INQUIRY_STATUSES.map((s) => <option key={s} value={s}>{INQUIRY_STATUS_LABEL[s]} {counts?.[s]}</option>)}
            </select>
          </label>
          <label>Тип заявки<select name="type" defaultValue={type ?? ""}><TypeOptions /></select></label>
          <label>Дата с (МСК)<input type="date" name="from" value={from ?? ""} max={to} onChange={(e) => setFrom(e.target.value)} /></label>
          <label>Дата по (МСК)<input type="date" name="to" value={to ?? ""} min={from} onChange={(e) => setTo(e.target.value)} /></label>
          <button className="admin-primary" type="submit">Применить</button>
          <Link href="/admin/inquiries" onClick={() => panel.current?.close()}>Сбросить всё</Link>
        </form>
      </dialog>
    </>
  );
}
