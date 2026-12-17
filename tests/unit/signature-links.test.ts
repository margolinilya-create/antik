import { expect, it, vi } from "vitest";
import { listSignatureCards } from "@/lib/queries/signatures";
import { LIVE_STATUSES } from "@/lib/item-status";

const db = vi.hoisted(() => ({
  items: { select: vi.fn().mockReturnThis(), in: vi.fn().mockReturnThis(), data: [{ id: "sold", slug: "vase" }] },
  journal_posts: {
    select: vi.fn().mockReturnThis(), in: vi.fn().mockReturnThis(),
    not: vi.fn().mockReturnThis(), lte: vi.fn().mockReturnThis(),
    data: [{ id: "published", slug: "new-address" }],
  },
}));

vi.mock("@/lib/env", () => ({ isSupabaseConfigured: true }));
vi.mock("@/lib/supabase/static", () => ({
  createStaticClient: () => ({ from: (table: keyof typeof db) => db[table] }),
}));
vi.mock("@/lib/knowledge/signature-index", async () => {
  const { samples } = await import("../fixtures/signatures");
  return {
    publishedSignatures: [
      { ...samples[0], itemId: "sold", articleId: "published" },
      { ...samples[1], itemId: "hidden", articleId: "scheduled" },
    ],
  };
});

it("связывает записи по ID только с публичными предметами и уже вышедшими статьями", async () => {
  const [linked, hidden] = await listSignatureCards();
  expect(db.items.in).toHaveBeenCalledWith("status", LIVE_STATUSES);
  expect(db.journal_posts.not).toHaveBeenCalledWith("published_at", "is", null);
  expect(db.journal_posts.lte).toHaveBeenCalledWith("published_at", expect.any(String));
  expect(linked).toMatchObject({ itemHref: "/item/vase", articleHref: "/journal/new-address" });
  expect(hidden).toMatchObject({ itemHref: null, articleHref: null });
  expect(hidden).not.toHaveProperty("articleId");
  expect(hidden).not.toHaveProperty("itemId");
});
