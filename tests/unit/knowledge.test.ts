import { describe, expect, it, vi } from "vitest";
import { mergeKnowledgeBrands, findKnowledgeBrands } from "@/lib/knowledge/brands";
import { getBrandIdentity } from "@/lib/knowledge/identity";
import { getBrandEditorial } from "@/lib/knowledge/editorial";
import { brandTopicSlugs } from "@/lib/knowledge/topics";
import type { BrandListItem } from "@/lib/queries/makers";
import type { FactorySummary, MarkSummary } from "@/lib/reference/types";
import { pathsForWebhook } from "@/lib/revalidate/webhook";

vi.mock("@/lib/env", () => ({ env: { supabaseStorageUrl: "https://storage.test" } }));

const brand = (over: Partial<BrandListItem> = {}): BrandListItem => ({
  id: "b1", slug: "meissen", name_ru: "Мейсенская фарфоровая мануфактура", name_en: "Meissen", country: "Германия", founded: "1710", tagline_ru: "Скрещённые мечи", bio_ru: "История", seo_title: null, seo_description: null, is_featured: false, show_in_store: true, item_count: 0, ...over,
});
const factory = (over: Partial<FactorySummary> = {}): FactorySummary => ({
  slug: "meissen", name_ru: "Мейсенская фарфоровая мануфактура", name_original: "MEISSEN", country_code: "DE", city: "Мейсен", active_from: 1710, active_to: null, mark_count: 10, ...over,
});

describe("единый справочник брендов", () => {
  it("объединяет пересечение без дублей и сохраняет существующие адреса", () => {
    const rows = mergeKnowledgeBrands([brand()], [factory(), factory({ slug: "kpm", name_ru: "KPM" })]);
    expect(rows).toHaveLength(2);
    expect(rows.find((b) => b.slug === "meissen")).toMatchObject({ href: "/maker/meissen", mark_count: 10, item_count: 0, has_reference: true });
    expect(rows.find((b) => b.slug === "kpm")).toMatchObject({ href: "/marki/kpm", item_count: 0 });
  });
  it("не создаёт ссылку на неопубликованный справочник из одного названия бренда", () => {
    const [row] = mergeKnowledgeBrands([brand({ slug: "baccarat" })], []);
    expect(row.has_reference).toBe(false);
    expect(row.mark_count).toBe(0);
  });
  it("ищет по русскому и оригинальному имени, с диакритикой и несколькими словами", () => {
    const rows = mergeKnowledgeBrands([brand(), brand({ slug: "faberge", name_ru: "Фаберже", name_en: "Fabergé", country: "Россия" })], []);
    expect(findKnowledgeBrands(rows, "MEISSEN").map((b) => b.slug)).toEqual(["meissen"]);
    expect(findKnowledgeBrands(rows, "faberge россия").map((b) => b.slug)).toEqual(["faberge"]);
    expect(findKnowledgeBrands(rows, "faberge германия")).toEqual([]);
    expect(findKnowledgeBrands(rows, "— «»")).toEqual([]);
  });
});

describe("проверенные изображения брендов", () => {
  it("показывает официальный logo как современный, не датирует его годом основания", () => {
    expect(getBrandIdentity("meissen")).toMatchObject({ kind: "logo", caption: "Современный логотип", sourceUrl: "https://www.meissen.com/net/" });
  });
  it("историческое клеймо остаётся клеймом со ссылкой на собственный источник", () => {
    const mark = { maker_slug: "historic", maker_name_ru: "Фабрика", slug: "mechi", name_ru: "Мечи", image_path: "marks/example.webp", year_from: 1850, year_to: 1900, period_text: null } as MarkSummary;
    expect(getBrandIdentity("historic", [mark])).toMatchObject({ kind: "historical-mark", sourceUrl: "/marki/historic/mechi" });
    expect(getBrandIdentity("unrelated", [mark])).toBeNull();
    expect(getBrandIdentity("unknown")).toBeNull();
  });
  it("редакционный пример переносится с источниками, а неизвестному бренду история не выдумывается", () => {
    const meissen = getBrandEditorial("meissen");
    expect(meissen?.timeline).toHaveLength(6);
    expect(meissen?.timeline.every((e) => e.sourceUrl.startsWith("https://www.meissen.com/"))).toBe(true);
    expect(meissen?.contextualImage?.markHref).toBe("/marki/meissen/rannie-mechi-1722-1763");
    expect(getBrandEditorial("unknown")).toBeNull();
  });
});

describe("связанные материалы", () => {
  it("подбирает профильную статью и не относит часы Мозера к художественному стеклу", () => {
    expect(brandTopicSlugs("galle").posts).toContain("modern-steklo-galle-podlinnik");
    expect(brandTopicSlugs("moser").posts).not.toContain("modern-steklo-galle-podlinnik");
    expect(brandTopicSlugs("meissen").terms).toContain("shinuazri");
  });
  it.each(["makers", "marks", "mark_images", "glossary_terms", "journal_posts"])("правка %s обновляет общий раздел", (table) => {
    const paths = pathsForWebhook({ type: "UPDATE", table, record: { slug: "example" }, old_record: null });
    expect(paths).toContain("/collectors");
  });
});
