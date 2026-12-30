import type { MarkImage, MarkSummary, Source } from "./types";
import { isMarkType } from "./vocab";
import { markGuide } from "./guide";

// Разбор строк PostgREST справочника. Строки приходят как unknown: связанная запись может
// быть null (скрыта RLS), поля — отсутствовать; разбор не падает и не пропускает мусор.

type Row = Record<string, unknown>;

const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const strArr = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
const rows = (v: unknown): Row[] =>
  Array.isArray(v) ? v.filter((x): x is Row => x != null && typeof x === "object") : [];

const RELIABILITY_ORDER: Record<Source["reliability"], number> = {
  primary: 0,
  authoritative: 1,
  secondary: 2,
};
const KINDS: Source["kind"][] = ["museum", "book", "article", "archive", "web"];

/** Связки `mark_sources` / `maker_sources` / `clue_sources` с вложенным `source`. */
export function mapSources(input: unknown): Source[] {
  const out: Source[] = [];
  for (const r of rows(input)) {
    const s = r.source;
    if (!s || typeof s !== "object") continue;
    const src = s as Row;
    const id = str(src.id);
    const title = str(src.title);
    if (!id || !title) continue;
    const reliability = Object.hasOwn(RELIABILITY_ORDER, String(src.reliability))
      ? (src.reliability as Source["reliability"])
      : "secondary";
    const kind = KINDS.includes(src.kind as Source["kind"]) ? (src.kind as Source["kind"]) : "web";
    const url = str(src.url);
    out.push({
      id,
      title,
      author: str(src.author),
      year: num(src.year),
      publisher: str(src.publisher),
      url: url && /^https?:\/\//i.test(url) ? url : null,
      kind,
      reliability,
      locator: str(r.locator),
      supports: strArr(r.supports),
    });
  }
  return out.sort(
    (a, b) =>
      RELIABILITY_ORDER[a.reliability] - RELIABILITY_ORDER[b.reliability] ||
      (a.year ?? Infinity) - (b.year ?? Infinity),
  );
}

function toImage(r: Row, source: MarkImage["source"]): MarkImage | null {
  const storage_path = str(r.storage_path);
  if (!storage_path) return null;
  return {
    source,
    storage_path,
    alt_ru: str(r.alt_ru),
    author: str(r.author),
    license: str(r.license),
    license_url: str(r.license_url),
    source_page_url: str(r.source_page_url),
    width: num(r.width),
    height: num(r.height),
  };
}

/**
 * Сначала фото галереи, затем внешние источники (музеи, Commons, книги), потом схемы и подсказки.
 * При совпадении путей остаётся строка `mark_images` — у неё автор и лицензия.
 */
export function mapMarkImages(markImages: unknown, itemPhotos: unknown): MarkImage[] {
  const seen = new Set<string>();
  const own: MarkImage[] = [];
  const external: MarkImage[] = [];
  const guides: MarkImage[] = [];
  const add = (img: MarkImage | null) => {
    if (!img || seen.has(img.storage_path)) return;
    seen.add(img.storage_path);
    if (img.source === "own_upload" && markGuide(img.storage_path)) guides.push(img);
    else if (img.source === "commons" || img.source === "book" || img.source === "museum") external.push(img);
    else own.push(img);
  };
  const markSource = (s: unknown) => (s === "commons" || s === "book" || s === "museum" ? s : "own_upload");
  for (const r of rows(markImages)) add(toImage(r, markSource(r.source)));
  for (const r of rows(itemPhotos)) add(toImage(r, "item"));
  return [...own, ...external, ...guides];
}

/** Предыдущая и следующая марка фабрики: по году начала (без года — в конце), затем по названию. */
export function neighbors(
  marks: MarkSummary[],
  slug: string,
): { prev: MarkSummary | null; next: MarkSummary | null } {
  const sorted = [...marks].sort(
    (a, b) =>
      (a.year_from ?? Infinity) - (b.year_from ?? Infinity) || a.name_ru.localeCompare(b.name_ru, "ru"),
  );
  const i = sorted.findIndex((m) => m.slug === slug);
  if (i < 0) return { prev: null, next: null };
  return { prev: sorted[i - 1] ?? null, next: sorted[i + 1] ?? null };
}

const CONFIDENCES: MarkSummary["confidence"][] = ["high", "medium", "low"];

/**
 * Строка `marks` с `maker:makers(slug, name_ru, country_code)` и `images:mark_images(storage_path,
 * sort_order)` → краткая марка. Без фабрики (скрыта RLS) или без slug — null.
 */
export function toMarkSummary(input: unknown): MarkSummary | null {
  if (!input || typeof input !== "object") return null;
  const r = input as Row;
  const maker = r.maker && typeof r.maker === "object" ? (r.maker as Row) : null;
  const slug = str(r.slug);
  const makerSlug = maker ? str(maker.slug) : null;
  if (!slug || !maker || !makerSlug) return null;
  const firstImage = rows(r.images)
    .filter((i) => str(i.storage_path))
    .sort((a, b) =>
      Number(!!markGuide(str(a.storage_path))) - Number(!!markGuide(str(b.storage_path))) ||
      (num(a.sort_order) ?? 0) - (num(b.sort_order) ?? 0))[0];
  return {
    slug,
    maker_slug: makerSlug,
    maker_name_ru: str(maker.name_ru) ?? makerSlug,
    country_code: str(maker.country_code),
    name_ru: str(r.name_ru) ?? slug,
    inscription_text: str(r.inscription_text),
    year_from: num(r.year_from),
    year_to: num(r.year_to),
    period_text: str(r.period_text),
    is_approximate: r.is_approximate === true,
    colors: strArr(r.colors),
    mark_type: typeof r.mark_type === "string" && isMarkType(r.mark_type) ? r.mark_type : null,
    confidence: CONFIDENCES.includes(r.confidence as MarkSummary["confidence"])
      ? (r.confidence as MarkSummary["confidence"])
      : "low",
    ...(firstImage?.alt_ru ? { image_alt: String(firstImage.alt_ru) } : {}),
    ...(firstImage?.source ? { image_source: String(firstImage.source) } : {}),
    image_path: firstImage ? str(firstImage.storage_path) : str(r.image_path),
  };
}
