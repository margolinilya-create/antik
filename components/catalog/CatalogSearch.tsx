import { ArrowRight, Search } from "lucide-react";
import type { ReactNode } from "react";

export function CatalogSearch({ query = "", compact = false, children }: { query?: string; compact?: boolean; children?: ReactNode }) {
  return (
    <form action="/catalog" method="get" role="search" aria-label="Поиск по каталогу"
      className="catalog-search flex min-w-0 items-center gap-2 border-b border-muted text-muted focus-within:border-accent">
      {children}
      <Search size={18} aria-hidden className="shrink-0" strokeWidth={1.5} />
      <input key={query} name="q" defaultValue={query} placeholder={compact ? "Найти предмет" : "Предмет, мастер или эпоха"}
        aria-label="Запрос по каталогу" className="min-w-0 flex-1 py-3 text-base text-ink placeholder:text-muted" />
      <button type="submit" className="-mr-2 flex size-11 shrink-0 items-center justify-center hover:text-accent" aria-label="Найти">
        <ArrowRight size={20} aria-hidden strokeWidth={1.5} />
      </button>
    </form>
  );
}
