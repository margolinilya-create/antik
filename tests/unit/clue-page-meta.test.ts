import { beforeEach, describe, expect, it, vi } from "vitest";

// Страница датирующей надписи: тонкая (объяснение < 300 или без источника) — noindex, follow
// без canonical, как тонкая марка (CLAUDE.md §8).
const data = vi.hoisted(() => ({ clue: null as unknown }));
vi.mock("@/lib/queries/marks", () => ({
  getDatingClue: async () => data.clue,
  getClueSlugs: async () => [],
}));

import { generateMetadata } from "@/app/(storefront)/marki/priznaki/[slug]/page";

const params = Promise.resolve({ slug: "bavaria" });
const clue = (explanation: string, sources: unknown[]) => ({
  slug: "bavaria",
  phrase: "Bavaria",
  year_from: 1871,
  year_to: null,
  confidence: "high",
  explanation_ru: explanation,
  seo_title: null,
  seo_description: null,
  updated_at: "2026-12-07T10:00:00Z",
  sources,
  marks: [],
});

beforeEach(() => {
  data.clue = null;
});

describe("страница надписи: индексация", () => {
  it("полная — canonical на свой адрес, без noindex", async () => {
    data.clue = clue("б".repeat(300), [{ source_id: "s1" }]);
    const meta = await generateMetadata({ params });
    expect(meta.alternates?.canonical).toBe("/marki/priznaki/bavaria");
    expect(meta.robots).toBeUndefined();
  });

  it("без источника — noindex, follow и без canonical", async () => {
    data.clue = clue("б".repeat(300), []);
    const meta = await generateMetadata({ params });
    expect(meta.robots).toEqual({ index: false, follow: true });
    expect(meta.alternates?.canonical).toBeUndefined();
  });

  it("короткое объяснение — noindex, follow", async () => {
    data.clue = clue("коротко", [{ source_id: "s1" }]);
    expect((await generateMetadata({ params })).robots).toEqual({ index: false, follow: true });
  });
});
