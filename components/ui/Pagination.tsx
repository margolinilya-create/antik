import { pageHref } from "@/lib/pagination";

const TONES = {
  storefront: {
    nav: "mt-8 flex items-center justify-center gap-2 text-sm",
    link: "border border-line px-4 py-2 text-xs uppercase tracking-[0.14em] text-muted transition-colors hover:border-accent hover:text-ink",
    info: "px-2 text-faint",
  },
  admin: {
    nav: "flex items-center justify-center gap-2 text-sm",
    link: "rounded-md border border-stone-300 bg-white px-3 py-1.5 text-stone-600 hover:border-stone-400 hover:text-stone-900",
    info: "px-2 text-stone-600",
  },
} as const;

/** Назад / «Страница N из M» / Вперёд. Обычные ссылки: страница рендерится на сервере. */
export function Pagination({
  page,
  totalPages,
  basePath,
  params = {},
  tone = "storefront",
}: {
  page: number;
  totalPages: number;
  basePath: string;
  params?: Record<string, string | undefined>;
  tone?: keyof typeof TONES;
}) {
  if (totalPages <= 1) return null;
  const t = TONES[tone];
  return (
    <nav aria-label="Страницы" className={t.nav}>
      {page > 1 && (
        <a href={pageHref(basePath, params, page - 1)} className={t.link}>
          ← Назад
        </a>
      )}
      <span className={t.info}>
        Страница {page} из {totalPages}
      </span>
      {page < totalPages && (
        <a href={pageHref(basePath, params, page + 1)} className={t.link}>
          Вперёд →
        </a>
      )}
    </nav>
  );
}
