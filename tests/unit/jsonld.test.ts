import { describe, it, expect, vi, afterEach } from "vitest";
import {
  buildProductJsonLd,
  buildBrandJsonLd,
  buildBreadcrumbJsonLd,
  buildOrganizationJsonLd,
  MIN_REVIEWS_FOR_RATING,
} from "@/lib/seo/jsonld";
import { site } from "@/lib/site";
import type { ItemDetail, ItemStatus } from "@/types/database";

function makeItem(over: Partial<ItemDetail> = {}): ItemDetail {
  return {
    id: "id-1",
    slug: "test-item",
    title_ru: "Тестовый предмет",
    subtitle_ru: "подзаголовок",
    description_ru: "описание",
    condition: "excellent",
    condition_note_ru: null,
    provenance_ru: null,
    year_made_text: "около 1890",
    height_mm: null,
    width_mm: null,
    depth_mm: null,
    diameter_mm: null,
    weight_g: null,
    price: 85000,
    currency: "RUB",
    price_on_request: false,
    status: "in_stock",
    seo_title: null,
    seo_description: null,
    updated_at: "2026-01-01T00:00:00Z",
    category: { slug: "samovary", name_ru: "Самовары" },
    era: null,
    maker: { slug: "batashev", name_ru: "Баташёвъ" },
    materials: [{ slug: "latun", name_ru: "Латунь" }],
    techniques: [],
    images: [{ storage_path: "items/x/a.jpg", alt_ru: null, width: 1, height: 1, blurhash: null }],
    ...over,
  } as ItemDetail;
}

async function loadJsonLd(configured: boolean) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.test");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", configured ? "https://abc.supabase.co" : "");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", configured ? "anon" : "");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_STORAGE_URL", "");
  return import("@/lib/seo/jsonld");
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("buildProductJsonLd", () => {
  it("emits a Product with an Offer when priced", async () => {
    // Env фиксируем сами (без Storage): результат не зависит от переменных оболочки.
    const { buildProductJsonLd: build } = await loadJsonLd(false);
    const ld = build(makeItem()) as Record<string, any>;
    expect(ld["@type"]).toBe("Product");
    expect(ld.name).toBe("Тестовый предмет");
    // Без Storage фото нет — свойство image не выводится; с Storage — тест ниже.
    expect(ld).not.toHaveProperty("image");
    expect(ld.offers).toBeDefined();
    expect(ld.offers.price).toBe(85000);
    expect(ld.offers.priceCurrency).toBe("RUB");
    expect(ld.offers.availability).toBe("https://schema.org/InStock");
    expect(ld.brand.name).toBe("Баташёвъ");
  });

  it("omits the Offer entirely for price-on-request", () => {
    const ld = buildProductJsonLd(
      makeItem({ price_on_request: true, price: null }),
    ) as Record<string, any>;
    expect(ld["@type"]).toBe("Product");
    expect(ld.offers).toBeUndefined();
  });

  it("maps reserved -> OutOfStock and sold -> SoldOut", () => {
    const av = (status: ItemStatus) =>
      (buildProductJsonLd(makeItem({ status })) as Record<string, any>).offers
        .availability;
    expect(av("reserved")).toBe("https://schema.org/OutOfStock");
    expect(av("sold")).toBe("https://schema.org/SoldOut");
  });

  it("maps restored condition to RefurbishedCondition", () => {
    const ld = buildProductJsonLd(makeItem({ condition: "restored" })) as Record<string, any>;
    expect(ld.offers.itemCondition).toBe("https://schema.org/RefurbishedCondition");
  });
});

describe("buildBrandJsonLd", () => {
  it("emits a Brand with name and founding date", () => {
    const ld = buildBrandJsonLd({
      slug: "faberge",
      name_ru: "Фаберже",
      name_en: "Fabergé",
      country: "Россия",
      founded: "1842",
      bio_ru: "история",
      seo_description: "описание",
    }) as Record<string, any>;
    expect(ld["@type"]).toBe("Brand");
    expect(ld.name).toBe("Фаберже");
    expect(ld.foundingDate).toBe("1842");
    expect(ld.url).toContain("/maker/faberge");
  });
});

describe("buildBreadcrumbJsonLd", () => {
  it("numbers positions from 1", () => {
    const ld = buildBreadcrumbJsonLd([
      { name: "Главная", url: "/" },
      { name: "Каталог", url: "/catalog" },
    ]) as Record<string, any>;
    expect(ld["@type"]).toBe("BreadcrumbList");
    expect(ld.itemListElement).toHaveLength(2);
    expect(ld.itemListElement[0].position).toBe(1);
    expect(ld.itemListElement[1].position).toBe(2);
  });
});

describe("buildOrganizationJsonLd", () => {
  it("describes RELIQUA as an art gallery, not a store", () => {
    const ld = buildOrganizationJsonLd() as Record<string, any>;
    expect(ld["@type"]).toBe("ArtGallery");
    expect(ld["@id"]).toMatch(/#gallery$/);
  });

  it("sameAs — профили Telegram и MAX; WhatsApp — не профиль, в sameAs не идёт", () => {
    const saved = { ...site.channels };
    try {
      site.channels = { telegram: "test_channel", whatsapp: "70000000000", max: "https://max.ru/test" };
      const org = buildOrganizationJsonLd() as Record<string, any>;
      expect(org.sameAs).toEqual(["https://t.me/test_channel", "https://max.ru/test"]);
    } finally {
      site.channels = saved;
    }
  });

  it("без телефона, почты и адреса в разметке нет telephone, email, address, contactPoint, sameAs", () => {
    const org = buildOrganizationJsonLd() as Record<string, any>;
    expect(org.telephone).toBeUndefined();
    expect(org.email).toBeUndefined();
    expect(org.address).toBeUndefined();
    expect(org.contactPoint).toBeUndefined();
    expect(org.sameAs).toBeUndefined();
    expect(JSON.stringify(org)).not.toContain("null");
  });

  it("без priceRange: все цены «по запросу», уровень цен владелец не подтверждал (§2.4)", () => {
    const org = buildOrganizationJsonLd({ ratingValue: 4.8, reviewCount: 5 }) as Record<string, any>;
    expect(org).not.toHaveProperty("priceRange");
    expect(JSON.stringify(org)).not.toContain("₽");
  });

  it("omits aggregateRating when there are no reviews", () => {
    const ld = buildOrganizationJsonLd({ ratingValue: 0, reviewCount: 0 }) as Record<string, any>;
    expect(ld.aggregateRating).toBeUndefined();
  });

  it("рейтинг появляется только от MIN_REVIEWS_FOR_RATING отзывов", () => {
    expect(MIN_REVIEWS_FOR_RATING).toBe(5);
    const few = buildOrganizationJsonLd({ ratingValue: 5, reviewCount: 4 }) as Record<string, any>;
    expect(few.aggregateRating).toBeUndefined();
    const enough = buildOrganizationJsonLd({ ratingValue: 4.8, reviewCount: 5 }) as Record<string, any>;
    expect(enough.aggregateRating).toMatchObject({ ratingValue: 4.8, reviewCount: 5 });
  });
});

describe("фото в JSON-LD — адреса на домене сайта", () => {
  const post = {
    slug: "statya",
    title_ru: "Статья",
    excerpt_ru: null,
    seo_description: null,
    published_at: "2026-01-01T00:00:00Z",
  };

  it("Product: фото — /media/w1200 на сайте, не Storage; не-фото отброшены", async () => {
    const { buildProductJsonLd: build } = await loadJsonLd(true);
    const img = (storage_path: string) => ({ storage_path, alt_ru: null, width: 1, height: 1, blurhash: null });
    const ld = build(
      makeItem({ images: [img("items/x/a.jpg"), img("items/x/b.svg"), img("items/x/c.webp")] } as Partial<ItemDetail>),
    ) as Record<string, any>;
    expect(ld.image).toEqual([
      "https://example.test/media/w1200/items/x/a.jpg",
      "https://example.test/media/w1200/items/x/c.webp",
    ]);
  });

  it("Product без фото или без Storage — без свойства image (а не /placeholder.svg)", async () => {
    let { buildProductJsonLd: build } = await loadJsonLd(true);
    expect(build(makeItem({ images: [] })) as Record<string, any>).not.toHaveProperty("image");
    ({ buildProductJsonLd: build } = await loadJsonLd(false));
    expect(build(makeItem()) as Record<string, any>).not.toHaveProperty("image");
  });

  it("Article: обложка — /media/w1200 на сайте; без обложки или Storage — без image", async () => {
    let { buildArticleJsonLd: build } = await loadJsonLd(true);
    expect(build({ ...post, cover_path: "journal/p1/cover.jpg" }).image).toEqual([
      "https://example.test/media/w1200/journal/p1/cover.jpg",
    ]);
    expect(build({ ...post, cover_path: null })).not.toHaveProperty("image");
    ({ buildArticleJsonLd: build } = await loadJsonLd(false));
    expect(build({ ...post, cover_path: "journal/p1/cover.jpg" })).not.toHaveProperty("image");
  });
});
