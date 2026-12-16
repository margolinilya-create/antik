import { beforeEach, describe, expect, it, vi } from "vitest";

const data = vi.hoisted(() => ({
  total: 1,
  getMakerBySlug: vi.fn<() => Promise<{ show_in_store: boolean } | null>>(),
}));
vi.mock("@/lib/queries/items", () => ({ searchCatalog: async () => ({ total: data.total }) }));
vi.mock("@/lib/queries/makers", () => ({ getMakerBySlug: data.getMakerBySlug }));

import { generateMetadata } from "@/app/(storefront)/catalog/page";
import type { CatalogSearchParams } from "@/lib/seo/catalog-meta";

const metadata = (sp: CatalogSearchParams) => generateMetadata({ searchParams: Promise.resolve(sp) });

beforeEach(() => {
  data.total = 1;
  data.getMakerBySlug.mockReset();
});

describe("canonical каталога по производителю", () => {
  it("оставляет ссылку на открытый профиль без требования биографии", async () => {
    data.getMakerBySlug.mockResolvedValue({ show_in_store: true });
    const meta = await metadata({ maker: "test-maker", sort: "newest", utm_source: "test" });
    expect(data.getMakerBySlug).toHaveBeenCalledWith("test-maker");
    expect(meta.alternates?.canonical).toBe("/maker/test-maker");
    expect(meta.openGraph).toHaveProperty("url", "/maker/test-maker");
    expect(meta.robots).toBeUndefined();
  });

  it.each([{ show_in_store: false }, null])("для скрытого или отсутствующего профиля %j нет ссылки на 308 или 404", async (maker) => {
    data.getMakerBySlug.mockResolvedValue(maker);
    const meta = await metadata({ maker: "test-maker" });
    expect(meta.robots).toEqual({ index: false, follow: true });
    expect(meta.alternates).toBeUndefined();
    expect(meta.openGraph).not.toHaveProperty("url");
  });

  it("не запрашивает производителя без кандидата на canonical", async () => {
    for (const filters of [
      {}, { category: "farfor" }, { maker: "test-maker", category: "farfor" },
      { maker: "test-maker", page: "2" }, { maker: "bad/slug" }, { maker: ["test-maker"] },
    ]) await metadata(filters);
    data.total = 0;
    await metadata({ maker: "test-maker" });
    expect(data.getMakerBySlug).not.toHaveBeenCalled();
  });

  it("не выдаёт сбой чтения профиля за отсутствие производителя", async () => {
    data.getMakerBySlug.mockRejectedValue(new Error("maker query failed"));
    await expect(metadata({ maker: "test-maker" })).rejects.toThrow("maker query failed");
  });
});
