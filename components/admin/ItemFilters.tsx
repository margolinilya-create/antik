"use client";

import { useEffect, useRef } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { catalogSorts, catalogStatuses, catalogTasks, type CatalogFilters } from "@/lib/admin/catalog";
import type { TaxonomyOption } from "@/lib/queries/admin";

type Props = { filters: CatalogFilters; categories: TaxonomyOption[]; makers: TaxonomyOption[] };

export function ItemFilters({ filters: f, categories, makers }: Props) {
  // При сортировке по изменению предмет после сохранения может перейти на первую
  // страницу. Если якорь исчез, оставляем сотрудника у той же строки выборки.
  useEffect(() => {
    const key = "reliqua.catalog.position";
    const anchor = window.location.hash;
    if (anchor.startsWith("#item-") && !document.getElementById(anchor.slice(1))) {
      try {
        const previous = JSON.parse(sessionStorage.getItem(key) ?? "null");
        if (previous?.anchor === anchor && Number.isFinite(previous.y)) {
          requestAnimationFrame(() => window.scrollTo(0, previous.y));
        }
      } catch { /* Хранилище отключено. */ }
    }
    function remember(event: MouseEvent) {
      const row = event.target instanceof Element && event.target.closest("[data-items-table] a")?.closest("tr");
      if (!row || event.metaKey || event.ctrlKey) return;
      try {
        sessionStorage.setItem(key, JSON.stringify({ anchor: "#" + row.id, y: window.scrollY }));
      } catch { /* Основной путь возврата — якорь. */ }
    }
    document.addEventListener("click", remember);
    return () => document.removeEventListener("click", remember);
  }, []);

  const panel = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const node = panel.current;
    if (!node) return;
    function closeOutside(event: Event) {
      if (node?.open && event.target instanceof Node && !node.contains(event.target)) node.open = false;
    }
    function closeWithEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && node?.open) {
        node.open = false;
        node.querySelector("summary")?.focus();
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", closeWithEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", closeWithEscape);
    };
  }, []);

  return (
    <form method="get" action="/admin/items" className="admin-catalog-filters" role="search" aria-label="Фильтры предметов">
      {f.view && <input type="hidden" name="view" value={f.view} />}
      <label className="admin-filter-search">
        <input type="search" name="q" maxLength={100} defaultValue={f.q} placeholder="Найти предмет…"
          aria-label="Поиск предметов по названию" />
        <button type="submit" aria-label="Найти"><Search size={17} /></button>
      </label>
      <select aria-label="Статус предметов" className="admin-mobile-status" name="status" defaultValue={f.status ?? ""}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}>
        <option value="">Все статусы</option>
        {catalogStatuses.map(([value, name]) => <option value={value} key={value}>{name}</option>)}
      </select>
      <details className="admin-filter-panel" ref={panel}>
        <summary><SlidersHorizontal size={18} /><span>Фильтры</span></summary>
        <div>
          <label>Категория
            <select name="category" defaultValue={f.category ?? ""}>
              <option value="">Все категории</option>
              {categories.map((o) => <option key={o.id} value={o.id}>{o.name_ru}</option>)}
            </select>
          </label>
          <label>Мастер или фабрика
            <select name="maker" defaultValue={f.maker ?? ""}>
              <option value="">Все производители</option>
              {makers.map((o) => <option key={o.id} value={o.id}>{o.name_ru}</option>)}
            </select>
          </label>
          <label>Требуют внимания
            <select name="task" defaultValue={f.task ?? ""}>
              <option value="">Все предметы</option>
              {Object.entries(catalogTasks).map(([v, name]) => <option key={v} value={v}>{name}</option>)}
            </select>
          </label>
          <button type="submit" className="admin-primary">Применить</button>
        </div>
      </details>
      <select name="sort" aria-label="Сортировка" className="admin-sort" defaultValue={f.sort ?? "updated"}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}>
        {Object.entries(catalogSorts).map(([v, name]) => <option key={v} value={v}>{name}</option>)}
      </select>
    </form>
  );
}
