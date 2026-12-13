import { beforeEach, describe, expect, it, vi } from "vitest";
import { ARTICLE_CONTENT_KEYS, BRAND_CONTENT_KEYS, brandContentKey } from "@/lib/knowledge/keys";
import { mergeKnowledgeBrands } from "@/lib/knowledge/brands";
import { getBrandIdentity } from "@/lib/knowledge/identity";
import { getBrandEditorial, resolveEditorialMarkHref } from "@/lib/knowledge/editorial";
import { getBrandsForArticle, getRelatedKnowledge } from "@/lib/queries/knowledge";
import type { BrandListItem } from "@/lib/queries/makers";
import type { JournalPost } from "@/lib/queries/content";
import type { FactorySummary } from "@/lib/reference/types";

const queries = vi.hoisted(() => ({
  brands: vi.fn(), factories: vi.fn(), terms: vi.fn(), posts: vi.fn(), searchMarks: vi.fn(),
}));
vi.mock("@/lib/queries/makers", () => ({ listBrands: queries.brands }));
vi.mock("@/lib/queries/marks", () => ({ listReferenceFactories: queries.factories, searchMarks: queries.searchMarks }));
vi.mock("@/lib/queries/glossary", () => ({ listGlossaryTerms: queries.terms }));
vi.mock("@/lib/queries/content", () => ({ listJournalPosts: queries.posts }));
vi.mock("@/lib/env", () => ({ env: { supabaseStorageUrl: "https://storage.test" } }));

function idFor(keys: Readonly<Record<string, string>>, key: string): string {
  const entry = Object.entries(keys).find(([, value]) => value === key);
  if (!entry) throw new Error(`Missing verified editorial key: ${key}`);
  return entry[0];
}

function brand(id: string, slug: string): BrandListItem {
  return { id, slug, name_ru: "Мануфактура", name_en: null, country: null, founded: null, tagline_ru: null,
    bio_ru: "История", seo_title: null, seo_description: null, is_featured: false, show_in_store: true, item_count: 0 };
}

beforeEach(() => {
  vi.resetAllMocks();
  queries.brands.mockResolvedValue([]);
  queries.factories.mockResolvedValue([]);
  queries.terms.mockResolvedValue([]);
  queries.posts.mockResolvedValue([]);
});

describe("редакционный контент после смены адреса", () => {
  it("сохраняет логотип, историю и выбор Meissen, но строит ссылки из нового slug", () => {
    const id = idFor(BRAND_CONTENT_KEYS, "meissen");
    const renamed = brand(id, "renamed-meissen");
    const factory: FactorySummary = { id, slug: renamed.slug, name_ru: renamed.name_ru, name_original: null,
      country_code: "DE", city: null, active_from: 1710, active_to: null, mark_count: 1 };
    expect(getBrandIdentity(renamed.slug, [], id)).toEqual(getBrandIdentity("meissen"));
    expect(getBrandEditorial(renamed.slug, id)).toEqual(getBrandEditorial("meissen"));
    expect(mergeKnowledgeBrands([renamed], [factory])).toMatchObject([
      { editorial_key: "meissen", href: "/maker/renamed-meissen", identity: { kind: "logo" } },
    ]);
    expect(mergeKnowledgeBrands([], [factory])).toMatchObject([
      { editorial_key: "meissen", href: "/marki/renamed-meissen", identity: { kind: "logo" } },
    ]);
    expect(brandContentKey({ id: "unknown", slug: "new-brand" })).toBe("new-brand");
  });

  it("сохраняет связи статьи и бренда в обе стороны после rename и не возвращает скрытые записи", async () => {
    const maker = brand(idFor(BRAND_CONTENT_KEYS, "lfz"), "renamed-factory");
    const post: JournalPost = { id: idFor(ARTICLE_CONTENT_KEYS, "imperatorskiy-farfor-kleyma"), slug: "renamed-guide",
      title_ru: "История фарфора", excerpt_ru: null, body_ru: null, cover_path: null, seo_title: null,
      seo_description: null, published_at: "2026-01-01T00:00:00.000Z", updated_at: null, is_featured: false };
    queries.brands.mockResolvedValue([maker]);
    queries.posts.mockResolvedValue([post]);

    expect((await getBrandsForArticle(post.slug, post.id)).map((row) => row.href)).toEqual(["/maker/renamed-factory"]);
    expect((await getRelatedKnowledge({ makerSlug: maker.slug, makerId: maker.id })).posts.map((row) => row.slug)).toEqual(["renamed-guide"]);

    queries.brands.mockResolvedValue([]);
    queries.posts.mockResolvedValue([]);
    expect(await getBrandsForArticle(post.slug, post.id)).toEqual([]);
    expect((await getRelatedKnowledge({ makerSlug: maker.slug, makerId: maker.id })).posts).toEqual([]);
  });

  it("ведёт к музейному клейму по новому адресу фабрики и скрывает отсутствующее клеймо", () => {
    const original = getBrandEditorial("meissen")?.contextualImage?.markHref;
    const markSlug = original?.split("/").at(-1);
    expect(markSlug).toBeTruthy();
    expect(resolveEditorialMarkHref(original, [{ maker_slug: "renamed-meissen", slug: markSlug! }]))
      .toBe(`/marki/renamed-meissen/${markSlug}`);
    expect(resolveEditorialMarkHref(original, [])).toBeNull();
    expect(resolveEditorialMarkHref(original, [{ maker_slug: "renamed-meissen", slug: "renamed-mark" }])).toBeNull();
  });
});
