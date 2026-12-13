"use client";

import { useRouter } from "next/navigation";

const OPTIONS = [
  { value: "newest", label: "Сначала новые" },
  { value: "relevance", label: "По соответствию" },
  { value: "price_asc", label: "Сначала дешевле" },
  { value: "price_desc", label: "Сначала дороже" },
] as const;

/**
 * Catalog sort control. Rewrites the `sort` query param while preserving the
 * active filters (passed in as `params` so we avoid a client useSearchParams
 * bailout). Resets pagination on change.
 */
export function SortSelect({
  current,
  params,
  hasPublicPrices,
}: {
  current: string;
  params: Record<string, string | undefined>;
  hasPublicPrices: boolean;
}) {
  const router = useRouter();
  const hasQuery = Boolean(params.q?.trim());
  const options = OPTIONS.filter((option) => {
    if (option.value === "relevance") return hasQuery;
    if (option.value === "price_asc" || option.value === "price_desc") return hasPublicPrices;
    return true;
  });
  const selected = options.some((option) => option.value === current) ? current : "newest";

  function onChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v && k !== "sort" && k !== "page") next.set(k, v);
    }
    if (e.target.value !== "newest") next.set("sort", e.target.value);
    const qs = next.toString();
    router.push(qs ? `/catalog?${qs}` : "/catalog");
  }

  if (options.length === 1) return <p className="text-sm text-muted">Сначала новые</p>;

  return (
    <label className="flex flex-wrap items-center gap-2 text-xs tracking-[0.06em] text-muted">
      <span className="hidden sm:inline">Сортировка</span>
      <select
        value={selected}
        onChange={onChange}
        aria-label="Сортировка каталога"
        className="min-h-11 border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

