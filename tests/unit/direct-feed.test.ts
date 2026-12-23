// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";

const config = vi.hoisted(() => ({
  isSupabaseConfigured: true,
  env: { siteUrl: "https://gallery.test", supabaseStorageUrl: "https://storage.test" },
}));

// Запрос проходит через настоящий обработчик. Подменяем только клиента публичной БД.
const db = vi.hoisted(() => ({
  from: vi.fn().mockReturnThis(),
  select: vi.fn().mockReturnThis(),
  in: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
  gt: vi.fn().mockReturnThis(),
  order: vi.fn(),
}));

vi.mock("@/lib/env", () => config);
vi.mock("@/lib/logger", () => ({ logError: vi.fn() }));
vi.mock("@/lib/supabase/static", () => ({ createStaticClient: () => db }));

import { GET } from "@/app/feeds/direct.xml/route";
import { directSelection } from "@/lib/direct/product-selection";

const id = "00000000-0000-4000-8000-000000000001";
const vase = {
  id,
  slug: "ispahan-lalique",
  status: "in_stock",
  price: 123456,
  currency: "RUB",
  price_on_request: false,
  images: [
    { storage_path: `items/${id}/second.webp`, is_primary: false, sort_order: 0 },
    { storage_path: `items/${id}/cover.JPG`, is_primary: true, sort_order: 1 },
  ],
};

async function read(rows: unknown[]) {
  db.order.mockResolvedValueOnce({ data: rows, error: null });
  const result = await GET();
  expect(result.status).toBe(200);
  expect(result.headers.get("content-type")).toContain("application/xml");
  expect(result.headers.get("cache-control")).toContain("no-store");
  expect(result.headers.get("x-robots-tag")).toContain("noindex");
  const xml = new DOMParser().parseFromString(await result.text(), "application/xml");
  expect(xml.querySelector("parsererror")).toBeNull();
  const offers = xml.querySelector("yml_catalog > shop > offers");
  expect(offers).not.toBeNull();
  return [...offers!.querySelectorAll("offer")];
}

beforeEach(() => {
  config.isSupabaseConfigured = true;
  vi.clearAllMocks();
  db.order.mockReset();
});

describe("Товарный фид Директа", () => {
  it("выбирает только предметы из списка одним публичным запросом с отбором по цене и наличию", async () => {
    const [offer] = await read([vase]);
    expect(db.from).toHaveBeenCalledExactlyOnceWith("items");
    expect(db.select).toHaveBeenCalledWith(expect.stringContaining("item_images"));
    expect(db.in).toHaveBeenCalledWith("slug", Object.keys(directSelection));
    expect(db.eq).toHaveBeenCalledWith("status", "in_stock");
    expect(db.eq).toHaveBeenCalledWith("price_on_request", false);
    expect(db.eq).toHaveBeenCalledWith("currency", "RUB");
    expect(db.gt).toHaveBeenCalledWith("price", 0);
    expect(offer.getAttribute("id")).toBe(id);
    expect(offer.getAttribute("available")).toBe("true");
    expect(offer.querySelector("url")?.textContent).toBe("https://gallery.test/item/ispahan-lalique");
    expect(offer.querySelector("name")?.textContent).toBe(directSelection[vase.slug].name);
    expect(offer.querySelector("currencyId")?.textContent).toBe("RUB");
    expect(offer.querySelectorAll("picture")).toHaveLength(1);
    expect(offer.querySelector("picture")?.textContent).toBe(`https://gallery.test/media/w1200/items/${id}/cover.JPG`);
  });

  it("сохраняет амперсанд в названии производителя после разбора XML", async () => {
    const slug = "para-dekorativnikh-vaz-jollet-cie";
    const [offer] = await read([{ ...vase, slug }]);
    expect(offer.querySelector("vendor")?.textContent).toBe("Jollet & Cie");
    expect(offer.querySelector("name")?.textContent).toBe(directSelection[slug].name);
  });

  it("отражает новую цену, резерв и возврат в продажу при очередном запросе", async () => {
    const [initial] = await read([vase]);
    expect(Number(initial.querySelector("price")?.textContent)).toBe(vase.price);
    const [revised] = await read([{ ...vase, price: 147000 }]);
    expect(Number(revised.querySelector("price")?.textContent)).toBe(147000);
    expect(await read([{ ...vase, status: "reserved" }])).toHaveLength(0);
    expect(await read([vase])).toHaveLength(1);
    expect(db.from).toHaveBeenCalledTimes(4);
  });

  it("пустой результат без ошибок возвращает корректный XML без предложений", async () => {
    expect(await read([])).toHaveLength(0);
  });

  it("отбрасывает неподходящие строки, даже если они пришли от БД", async () => {
    const invalid = [
      { status: "sold" }, { status: "draft" }, { status: "archived" },
      { price: null }, { price: 0 }, { price: -1 }, { price: Number.NaN },
      { price_on_request: true }, { currency: "USD" }, { price: 99.99 },
      { slug: "unlisted-item" }, { slug: "constructor" },
      { images: [] }, { images: null },
      { images: [{ storage_path: "items/other/cover.jpg" }] },
      { images: [{ storage_path: "https://storage.test/cover.jpg" }] },
      { images: [{ storage_path: `items/${id}/../cover.jpg` }] },
    ];
    expect(await read(invalid.map((fields) => ({ ...vase, ...fields })))).toHaveLength(0);
  });

  it("без настроек БД отвечает 503 и не публикует пустой каталог", async () => {
    config.isSupabaseConfigured = false;
    const result = await GET();
    expect(result.status).toBe(503);
    expect(result.headers.get("cache-control")).toContain("no-store");
    expect(db.from).not.toHaveBeenCalled();
  });

  it("при сбое БД отвечает 503 без деталей ошибки и без кэширования", async () => {
    db.order.mockResolvedValueOnce({ data: null, error: { code: "TEST_ERROR", message: "private-message" } });
    const result = await GET();
    expect(result.status).toBe(503);
    expect(result.headers.get("cache-control")).toContain("no-store");
    expect(await result.text()).not.toMatch(/TEST_ERROR|private-message|yml_catalog/);
  });
});
