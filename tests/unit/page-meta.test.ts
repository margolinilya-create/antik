import { describe, expect, it, vi } from "vitest";
import type { Metadata } from "next";

// Формы заявок тянут server actions; для метаданных страниц они не нужны.
vi.mock("@/app/(storefront)/leads", () => ({}));
// Корневой layout грузит шрифты через next/font/local — в тестах это заглушка.
vi.mock("next/font/local", () => ({ default: () => ({ variable: "font" }) }));

import { DEFAULT_OG_IMAGE, pageMeta } from "@/lib/seo/meta";
import { landingMetadata } from "@/lib/seo/landing";
import { catalogMetadata } from "@/lib/seo/catalog-meta";

type Og = Record<string, unknown>;
const og = (m: Metadata) => m.openGraph as Og | undefined;

describe("pageMeta — canonical и og:url одной страницы (E-14)", () => {
  it("og:url = canonical = путь; поля OG явно: вложенный openGraph целиком заменяет родительский", () => {
    const m = pageMeta({ path: "/faq", title: "Вопросы и ответы", description: "Ответы." });
    expect(m.alternates?.canonical).toBe("/faq");
    expect(og(m)?.url).toBe("/faq");
    expect(m.title).toBe("Вопросы и ответы");
    expect(m.description).toBe("Ответы.");
    expect(og(m)).toMatchObject({
      title: "Вопросы и ответы",
      description: "Ответы.",
      type: "website",
      locale: "ru_RU",
      siteName: "RELIQUA",
      // Карточка по умолчанию (app/opengraph-image.tsx) иначе пропала бы у страницы со своим openGraph.
      images: [DEFAULT_OG_IMAGE],
    });
  });

  it("absoluteTitle — заголовок без шаблона layout (главная)", () => {
    const m = pageMeta({ path: "/", title: "RELIQUA — галерея", absoluteTitle: true, description: "Текст." });
    expect(m.title).toEqual({ absolute: "RELIQUA — галерея" });
    expect(og(m)?.title).toBe("RELIQUA — галерея");
  });

  it("сегмент со своим opengraph-image: ключа images нет, иначе файл сегмента не подставится", () => {
    const m = pageMeta({ path: "/item/vaza", title: "Ваза", description: "Описание.", ogImage: "segment" });
    expect(og(m)).not.toHaveProperty("images");
  });

  it("статья: og:type article, даты публикации и правки", () => {
    const m = pageMeta({
      path: "/journal/a",
      title: "Статья",
      ogType: "article",
      publishedTime: "2026-01-01T00:00:00Z",
      modifiedTime: "2026-02-01T00:00:00Z",
      ogImage: "segment",
    });
    expect(og(m)).toMatchObject({
      type: "article",
      url: "/journal/a",
      publishedTime: "2026-01-01T00:00:00Z",
      modifiedTime: "2026-02-01T00:00:00Z",
    });
  });

  it("без canonical (path: null) — нет ни canonical, ни og:url; robots передаётся", () => {
    const m = pageMeta({ path: null, title: "Каталог", robots: { index: false, follow: true } });
    expect(m.alternates).toBeUndefined();
    expect(og(m)).not.toHaveProperty("url");
    expect(m.robots).toEqual({ index: false, follow: true });
  });
});

describe("корневой layout: общего og:url нет, иконок в metadata нет", () => {
  it("openGraph.url не задан (иначе «/» унаследовали бы все страницы без своего OG)", async () => {
    const { metadata } = await import("@/app/layout");
    expect(og(metadata)).not.toHaveProperty("url");
    // Иконки — файлами app/ (favicon.ico, icon.svg, icon.png, apple-icon.png): metadata.icons их бы отменил.
    expect(metadata).not.toHaveProperty("icons");
  });
});

describe("страницы витрины: og:url совпадает с canonical", () => {
  it.each([
    ["/", () => import("@/app/(storefront)/page")],
    ["/about", () => import("@/app/(storefront)/about/page")],
    ["/brands", () => import("@/app/(storefront)/brands/page").then(async (m) => ({
      metadata: await m.generateMetadata({ searchParams: Promise.resolve({}) }),
    }))],
    ["/concierge", () => import("@/app/(storefront)/concierge/page")],
    ["/faq", () => import("@/app/(storefront)/faq/page")],
    ["/guarantees", () => import("@/app/(storefront)/guarantees/page")],
    ["/journal", () => import("@/app/(storefront)/journal/page").then(async (m) => ({
      metadata: await m.generateMetadata({ searchParams: Promise.resolve({}) }),
    }))],
    ["/sell", () => import("@/app/(storefront)/sell/page")],
    // Юридические страницы — только метаданные через pageMeta (текст не трогаем), W2-P.
    ["/oferta", () => import("@/app/(storefront)/oferta/page")],
    ["/politika-konfidencialnosti", () => import("@/app/(storefront)/politika-konfidencialnosti/page")],
  ] as const)("%s", async (path, load) => {
    const { metadata } = (await load()) as { metadata: Metadata };
    expect(metadata.alternates?.canonical).toBe(path);
    expect(og(metadata)?.url).toBe(path);
    expect(og(metadata)?.title).toBeTruthy();
    expect(og(metadata)?.description).toBe(metadata.description);
  });

  it("лендинг: og:url = canonical, решение W1-C2 о robots сохранено", () => {
    const term = { name_ru: "Фарфор", seo_title: null, seo_description: null };
    const full = landingMetadata("category", "farfor", term, 3);
    expect(full.alternates?.canonical).toBe("/category/farfor");
    expect(og(full)?.url).toBe("/category/farfor");
    expect(full.robots).toBeUndefined();
    const empty = landingMetadata("era", "modern", term, 0);
    expect(og(empty)?.url).toBe(empty.alternates?.canonical);
    expect(empty.robots).toEqual({ index: false, follow: true });
  });

  it("каталог: og:url = canonical, где canonical есть; у noindex без canonical og:url нет", () => {
    for (const [sp, total] of [
      [{}, 30],
      [{ page: "2" }, 30],
      [{ category: "farfor" }, 5],
    ] as const) {
      const m = catalogMetadata(sp, total);
      expect(m.alternates?.canonical).toBeTruthy();
      expect(og(m)?.url).toBe(m.alternates?.canonical);
    }
    const filtered = catalogMetadata({ material: "serebro" }, 4);
    expect(filtered.alternates).toBeUndefined();
    expect(og(filtered)).not.toHaveProperty("url");
    expect(filtered.robots).toEqual({ index: false, follow: true });
  });
});

describe("тексты описаний без неверных утверждений (E-09)", () => {
  const len = (s: unknown) => String(s ?? "").length;

  it("главная не распространяет режим «цена по запросу» на всю коллекцию", async () => {
    const { metadata } = await import("@/app/(storefront)/page");
    expect(metadata.description).not.toMatch(/цен[аы]\s+(?:только\s+)?по\s+запросу/i);
    expect(og(metadata)?.description).toBe(metadata.description);
  });

  it("главная: без скрытых разделов (самовары, монеты), 120–160 символов", async () => {
    const { metadata } = await import("@/app/(storefront)/page");
    const d = String(metadata.description);
    expect(d).not.toMatch(/самовар|монет/i);
    expect(len(d)).toBeGreaterThanOrEqual(120);
    expect(len(d)).toBeLessThanOrEqual(160);
    // Описание по умолчанию в layout — тот же текст: на странице без своего описания нет скрытых разделов.
    const { metadata: root } = await import("@/app/layout");
    expect(root.description).toBe(d);
  });

  it("каталог: ни «цены» (фасета цены нет), ни «в наличии» (в каталоге и проданные), 120–160", () => {
    const d = String(catalogMetadata({}, 30).description);
    expect(d).not.toMatch(/цен[аеуы]/i);
    expect(d).not.toMatch(/в наличии/i);
    expect(len(d)).toBeGreaterThanOrEqual(120);
    expect(len(d)).toBeLessThanOrEqual(160);
  });

  it("/brands: 120–160 символов", async () => {
    const { generateMetadata } = await import("@/app/(storefront)/brands/page");
    const metadata = await generateMetadata({ searchParams: Promise.resolve({}) });
    expect(len(metadata.description)).toBeGreaterThanOrEqual(120);
    expect(len(metadata.description)).toBeLessThanOrEqual(160);
  });
  it("/brands?q: поиск не индексируется и не получает canonical", async () => {
    const { generateMetadata } = await import("@/app/(storefront)/brands/page");
    const metadata = await generateMetadata({ searchParams: Promise.resolve({ q: "Meissen" }) });
    expect(metadata.robots).toMatchObject({ index: false, follow: true });
    expect(metadata.alternates?.canonical).toBeUndefined();
  });
});
