import { describe, it, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  buildBrandJsonLd,
  buildBreadcrumbJsonLd,
  buildOrganizationJsonLd,
  MIN_REVIEWS_FOR_RATING,
} from "@/lib/seo/jsonld";
import { site } from "@/lib/site";
import { formatPrice } from "@/lib/format";
import { PRICE_MAX } from "@/lib/validation/item";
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
    year_made_from: null,
    year_made_to: null,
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
    maker: { slug: "batashev", name_ru: "Баташёвъ", name_en: "Batashev", show_in_store: true, reference_status: "draft" },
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
  it("при пустом описании и открытой цене Product не обещает цену по запросу", async () => {
    const { buildProductJsonLd } = await loadJsonLd(false);
    const product = buildProductJsonLd(makeItem({
      description_ru: null, subtitle_ru: null, category: null, condition: null,
      materials: [], maker: null, year_made_text: null,
    }));
    expect(product.description).toContain("В наличии в галерее RELIQUA.");
    expect(product.description).not.toMatch(/цена по запросу|85\s?000/i);
    expect(product).toHaveProperty("offers.price", 85000);
  });

  it("для двух фото HEIC в Product попадают обе ссылки на WebP", async () => {
    const { buildProductJsonLd } = await loadJsonLd(true);
    const item = makeItem();
    const images = ["a.heic", "b.HEIC"].map((file) => ({ ...item.images[0], storage_path: `items/x/${file}` }));
    expect(buildProductJsonLd({ ...item, images }).image).toEqual([
      "https://example.test/media/w1200/items/x/a.heic/preview.webp",
      "https://example.test/media/w1200/items/x/b.HEIC/preview.webp",
    ]);
  });

  it.each(["RUB", "EUR", "USD"] as const)("Offer в наличии совпадает с видимой ценой в %s", async (currency) => {
    const { buildProductJsonLd: build } = await loadJsonLd(false);
    const item = makeItem({ currency });
    const ld = build(item);
    expect(ld["@type"]).toBe("Product");
    expect(ld.offers).toEqual({
      "@type": "Offer", url: "https://example.test/item/test-item",
      price: 85000, priceCurrency: currency, availability: "https://schema.org/InStock",
    });
    expect(formatPrice(ld.offers!.price, ld.offers!.priceCurrency)).toBe(
      formatPrice(item.price, item.currency, item.price_on_request),
    );
    for (const key of ["price", "sku", "releaseDate", "review", "aggregateRating"]) {
      expect(ld).not.toHaveProperty(key);
    }
  });

  it("скрытая сумма и недоступные предметы не попадают в Offer", async () => {
    const { buildProductJsonLd: build } = await loadJsonLd(false);
    const hidden = makeItem({ price_on_request: true });
    expect(formatPrice(hidden.price, hidden.currency, hidden.price_on_request)).toBe("Цена по запросу");
    for (const item of [
      hidden, makeItem({ price_on_request: undefined }),
      ...(["reserved", "sold", "draft", "archived"] as const).map((status) => makeItem({ status })),
    ]) {
      const ld = build(item);
      expect(ld).not.toHaveProperty("offers");
      expect(JSON.stringify(ld)).not.toMatch(/85000|InStock|priceCurrency/);
    }
  });

  it("некорректную цену или валюту не округляет и не заменяет значением по умолчанию", async () => {
    const { buildProductJsonLd: build } = await loadJsonLd(false);
    for (const price of [null, undefined, 0, -1, 0.01, 85000.5, NaN, Infinity, PRICE_MAX + 1, "85000"]) {
      expect(build(makeItem({ price: price as ItemDetail["price"] }))).not.toHaveProperty("offers");
    }
    for (const currency of [null, undefined, "", "rub", "XXX"]) {
      expect(build(makeItem({ currency: currency as ItemDetail["currency"] }))).not.toHaveProperty("offers");
    }
    for (const price of [1, PRICE_MAX]) {
      expect(build(makeItem({ price })).offers?.price).toBe(price);
    }
  });

  it("@id и url — абсолютные адреса карточки", async () => {
    const { buildProductJsonLd: build } = await loadJsonLd(false);
    const ld = build(makeItem()) as Record<string, any>;
    expect(ld.url).toBe("https://example.test/item/test-item");
    expect(ld["@id"]).toBe("https://example.test/item/test-item#product");
  });

  it("Product и Brand ссылаются на один профиль, только если он есть на витрине", async () => {
    const { buildProductJsonLd, buildBrandJsonLd } = await loadJsonLd(false);
    const item = makeItem();
    const maker = item.maker!;
    const profile = buildBrandJsonLd({ ...maker, seo_description: null, bio_ru: null });
    const identity = {
      "@type": "Brand", name: maker.name_ru, alternateName: maker.name_en,
      "@id": "https://example.test/maker/batashev#brand", url: "https://example.test/maker/batashev",
    };
    expect(profile).toMatchObject(identity);
    expect(buildProductJsonLd(item).brand).toEqual(identity);
    const hidden = { ...maker, show_in_store: false, name_en: null };
    expect(buildProductJsonLd({ ...item, maker: hidden }).brand).toEqual({ "@type": "Brand", name: maker.name_ru });
  });

  it("description: полный текст владельца, иначе мета-описание; пустой строки нет", async () => {
    const { buildProductJsonLd: build } = await loadJsonLd(false);
    expect(build(makeItem({ description_ru: "  Ваза  с\nкрышкой. " })).description).toBe("Ваза с крышкой.");
    for (const description_ru of [null, "", "   "]) {
      const ld = build(makeItem({ description_ru, subtitle_ru: null })) as Record<string, any>;
      expect(ld.description.length).toBeGreaterThan(0);
      expect(ld.description).toContain("Тестовый предмет");
    }
  });

  it("itemCondition на Product: restored → Refurbished, иначе Used; без состояния — нет", async () => {
    const { buildProductJsonLd: build } = await loadJsonLd(false);
    expect((build(makeItem({ condition: "restored" })) as Record<string, any>).itemCondition).toBe(
      "https://schema.org/RefurbishedCondition",
    );
    expect((build(makeItem({ condition: "good" })) as Record<string, any>).itemCondition).toBe(
      "https://schema.org/UsedCondition",
    );
    expect(build(makeItem({ condition: null }))).not.toHaveProperty("itemCondition");
  });

  it("productionDate — только точный год (from === to)", async () => {
    const { buildProductJsonLd: build } = await loadJsonLd(false);
    expect(build(makeItem({ year_made_from: 1934, year_made_to: 1934 })).productionDate).toBe("1934");
    expect(build(makeItem({ year_made_from: 1912, year_made_to: 1915 }))).not.toHaveProperty("productionDate");
    expect(build(makeItem({ year_made_from: null, year_made_to: null }))).not.toHaveProperty("productionDate");
  });

  it("без раздела, материалов и мастера — ключей нет (а не undefined/null)", async () => {
    const { buildProductJsonLd: build } = await loadJsonLd(false);
    const ld = build(makeItem({ category: null, materials: [], maker: null })) as Record<string, any>;
    expect(ld).not.toHaveProperty("category");
    expect(ld).not.toHaveProperty("material");
    expect(ld).not.toHaveProperty("brand");
  });

  it("снимок разметки для в наличии / в резерве / продано — одинаковая форма", async () => {
    const { buildProductJsonLd: build } = await loadJsonLd(true);
    const base = {
      price_on_request: true,
      price: null,
      year_made_from: 1890,
      year_made_to: 1890,
    } as Partial<ItemDetail>;
    const json = (status: ItemStatus) => JSON.stringify(build(makeItem({ ...base, status })), null, 2);
    for (const status of ["in_stock", "reserved", "sold"] as const) {
      expect(json(status)).toMatchSnapshot(status);
    }
    expect(json("reserved")).toBe(json("in_stock"));
    expect(json("sold")).toBe(json("in_stock"));
  });
});

describe("buildBrandJsonLd", () => {
  it("Brand с именем и адресом; без foundingDate и areaServed (их нет у Brand / неверная семантика)", () => {
    // Строка мастера целиком (как на странице мастера): страна и год в ней есть, в Brand — нет.
    const maker = {
      slug: "faberge",
      name_ru: "Фаберже",
      name_en: "Fabergé",
      country: "Россия",
      founded: "1842",
      bio_ru: "история",
      seo_description: "описание",
    };
    const ld = buildBrandJsonLd(maker) as Record<string, any>;
    expect(ld["@type"]).toBe("Brand");
    expect(ld.name).toBe("Фаберже");
    expect(ld.url).toContain("/maker/faberge");
    // Страна и год основания видны в тексте страницы мастера; в Brand таких свойств нет.
    expect(ld).not.toHaveProperty("foundingDate");
    expect(ld).not.toHaveProperty("areaServed");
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

  it("logo — растровая иконка 512 px на домене сайта (app/icon.png)", () => {
    const ld = buildOrganizationJsonLd() as Record<string, any>;
    expect(ld.logo).toBe(`${site.url}/icon.png`);
  });

  it("с адресом владельца — PostalAddress; без адреса ключа address нет", () => {
    expect(buildOrganizationJsonLd()).not.toHaveProperty("address");
    const saved = site.address;
    try {
      site.address = { region: "Москва", city: "Москва", street: "улица, 1", postalCode: "101000", country: "RU" };
      const org = buildOrganizationJsonLd() as Record<string, any>;
      expect(org.address).toEqual({
        "@type": "PostalAddress",
        streetAddress: "улица, 1",
        addressLocality: "Москва",
        postalCode: "101000",
        addressCountry: "RU",
      });
    } finally {
      site.address = saved;
    }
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

  it("галерея и её контакт для покупателей показывают те же телефон и почту, что и витрина", () => {
    const contact = { telephone: site.phone, email: site.email };
    const org = buildOrganizationJsonLd();
    expect(org).toMatchObject({ ...contact, contactPoint: { ...contact, contactType: "sales" } });
    expect(org).not.toHaveProperty("address");
    expect(org).not.toHaveProperty("sameAs");
  });

  it("без телефона и почты не добавляет пустой контакт в разметку", () => {
    const saved = { phone: site.phone, email: site.email };
    try {
      Object.assign(site, { phone: null, email: null });
      const org = buildOrganizationJsonLd();
      expect(org).not.toHaveProperty("telephone");
      expect(org).not.toHaveProperty("email");
      expect(org).not.toHaveProperty("contactPoint");
      expect(JSON.stringify(org)).not.toContain("null");
    } finally {
      Object.assign(site, saved);
    }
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
    body_ru: "Текст статьи",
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

  it("Article без загруженной обложки — курируемая обложка из public/journal, абсолютный адрес", async () => {
    const { buildArticleJsonLd: build } = await loadJsonLd(true);
    expect(build({ ...post, slug: "samovary-istoriya-i-vybor", cover_path: null }).image).toEqual([
      "https://example.test/journal/samovary-istoriya-i-vybor.jpg",
    ]);
    // Загруженная обложка важнее курируемой — как на странице статьи.
    expect(build({ ...post, slug: "samovary-istoriya-i-vybor", cover_path: "journal/p1/cover.jpg" }).image).toEqual([
      "https://example.test/media/w1200/journal/p1/cover.jpg",
    ]);
  });
});

describe("buildArticleJsonLd — автор, издатель, страница", () => {
  const post = {
    slug: "statya",
    title_ru: "Статья",
    body_ru: "Текст статьи",
    excerpt_ru: null,
    seo_description: null,
    published_at: "2026-01-01T00:00:00Z",
  };

  it("передаёт полный текст статьи и якорь для Метрики", async () => {
    const { buildArticleJsonLd: build } = await loadJsonLd(true);
    const end = "Длинный абзац. ".repeat(60).trim();
    const ld = build({
      ...post, excerpt_ru: "Анонс",
      body_ru: `## Глава\n\n**См.** [марку](/marki).\n\n- Один\n- Два\n\n> Цитата\n\n${end}`,
    });
    expect(ld["@id"]).toBe(`${ld.url}#article-body`);
    expect(ld.articleBody).toBe(`Глава\n\nСм. марку.\n\nОдин\nДва\n\nЦитата\n\n${end}`);
    expect(ld.text).toBe(ld.articleBody);
  });

  it("автор — подпись со страницы статьи; издатель — галерея (#gallery); mainEntityOfPage — адрес статьи", async () => {
    const { buildArticleJsonLd: build } = await loadJsonLd(true);
    const { JOURNAL_AUTHOR } = await import("@/lib/site");
    const ld = build(post) as Record<string, any>;
    expect(JOURNAL_AUTHOR).toBe("Редакция RELIQUA");
    expect(ld.author).toEqual({ "@type": "Organization", name: JOURNAL_AUTHOR, url: "https://example.test/about" });
    expect(ld.publisher).toEqual({ "@id": "https://example.test/#gallery" });
    expect(ld.url).toBe("https://example.test/journal/statya");
    expect(ld.mainEntityOfPage).toBe(ld.url);
  });

  it("страница статьи подписывает текст тем же автором", () => {
    const src = readFileSync(path.join(process.cwd(), "app/(storefront)/journal/[slug]/page.tsx"), "utf8");
    expect(src).toContain("{JOURNAL_AUTHOR}");
    expect(src).not.toContain(">Редакция RELIQUA<");
  });

  it("у каждой статьи снимка витрины есть image[0] с абсолютным адресом", async () => {
    const { buildArticleJsonLd: build } = await loadJsonLd(true);
    const seed = readFileSync(path.join(process.cwd(), "supabase/seed.test.sql"), "utf8");
    const slugs = [...seed.matchAll(/^insert into journal_posts \([^)]*\) values \('[^']*', '([a-z0-9-]+)'/gm)].map((m) => m[1]);
    expect(slugs.length).toBeGreaterThan(0);
    for (const slug of slugs) {
      const ld = build({ ...post, slug, cover_path: null }) as Record<string, any>;
      expect(ld.image?.[0], slug).toMatch(/^https:\/\/example\.test\//);
    }
  });
});
