import { countryBySlug } from "./countries";
import { isColor, isMarkType, isMotif } from "./vocab";
import type { MarkType } from "./types";
import { isSlug } from "@/lib/validation/slug";

// Фильтры определителя /marki из searchParams. Всё непонятное молча отбрасываем:
// адрес с мусором показывает обычную выдачу, а не ошибку.

export const PAGE_SIZE = 24;
const Q_MAX = 100;
const YEAR_MIN = 1500;
const YEAR_MAX = 2100;

export interface MarkFilters {
  q?: string;
  country?: string;
  maker?: string;
  color?: string;
  motif?: string;
  type?: MarkType;
  year?: number;
  page: number;
}

type Params = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined): string | undefined =>
  (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

export function parseMarkFilters(sp: Params): MarkFilters {
  const f: MarkFilters = { page: 1 };
  const q = first(sp.q);
  if (q) f.q = q.slice(0, Q_MAX);
  const country = first(sp.country);
  if (country && countryBySlug(country)) f.country = country;
  const maker = first(sp.maker);
  if (maker && isSlug(maker)) f.maker = maker;
  const color = first(sp.color);
  if (color && isColor(color)) f.color = color;
  const motif = first(sp.motif);
  if (motif && isMotif(motif)) f.motif = motif;
  const type = first(sp.type);
  if (type && isMarkType(type)) f.type = type;
  const year = first(sp.year);
  if (year && /^\d{4}$/.test(year)) {
    const y = Number(year);
    if (y >= YEAR_MIN && y <= YEAR_MAX) f.year = y;
  }
  const page = first(sp.page);
  if (page && /^\d{1,4}$/.test(page) && Number(page) > 1) f.page = Number(page);
  return f;
}

/** Любой фильтр или страница > 1: такая выдача — noindex, без canonical. */
export function hasActiveFilters(f: MarkFilters): boolean {
  return (
    f.page > 1 ||
    Boolean(f.q || f.country || f.maker || f.color || f.motif || f.type || f.year != null)
  );
}

export function filtersToRpc(f: MarkFilters): Record<string, unknown> {
  const rpc: Record<string, unknown> = {};
  if (f.q) rpc.q = f.q;
  if (f.country) rpc.country = countryBySlug(f.country)?.code;
  if (f.maker) rpc.maker = f.maker;
  if (f.color) rpc.color = f.color;
  if (f.motif) rpc.motif = f.motif;
  if (f.type) rpc.type = f.type;
  if (f.year != null) rpc.year = f.year;
  rpc.limit = PAGE_SIZE;
  rpc.offset = (f.page - 1) * PAGE_SIZE;
  return rpc;
}

const KEYS = ["q", "country", "maker", "color", "motif", "type", "year"] as const;

/** Адрес выдачи с изменениями `patch`; первая страница в адрес не пишется. */
export function filtersToQuery(f: MarkFilters, patch: Partial<MarkFilters> = {}): string {
  const next = { ...f, ...patch };
  const params = new URLSearchParams();
  for (const k of KEYS) {
    const v = next[k];
    if (v != null && v !== "") params.set(k, String(v));
  }
  if (next.page > 1) params.set("page", String(next.page));
  const s = params.toString();
  return s ? `?${s}` : "";
}
