import { beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

/**
 * «Открыть на сайте ↗» (ADM-2) — только когда у записи есть публичная страница: у черновика и
 * архивного предмета ссылка вела на 404 / редирект, у статьи-черновика или статьи с датой
 * публикации в будущем — на 404.
 */
const data = vi.hoisted(() => ({ item: null as unknown, post: null as unknown }));
vi.mock("@/lib/supabase/auth", () => ({ adminPageGuard: async () => ({ id: "u1", role: "owner" }) }));
vi.mock("@/lib/queries/admin", () => ({
  getItemForEdit: async () => data.item,
  getTaxonomyOptions: async () => ({ categories: [], eras: [], makers: [], materials: [], techniques: [] }),
}));
vi.mock("@/lib/queries/admin-journal", () => ({ getJournalForEdit: async () => data.post }));
vi.mock("@/components/admin/ItemForm", () => ({ ItemForm: () => null }));
vi.mock("@/components/admin/ImageUploader", () => ({ ImageUploader: () => null }));
vi.mock("@/components/admin/ItemMarks", () => ({ ItemMarks: () => null }));
vi.mock("@/lib/queries/admin-reference", () => ({ listMarkOptions: async () => [] }));
vi.mock("@/components/admin/DeleteItemButton", () => ({ DeleteItemButton: () => null }));
vi.mock("@/components/admin/JournalForm", () => ({ JournalForm: () => null }));
vi.mock("@/components/admin/JournalCoverUploader", () => ({ JournalCoverUploader: () => null }));
vi.mock("next/link", () => ({
  default: (p: { href: string; children?: unknown }) => createElement("a", { href: p.href }, p.children as never),
}));

import EditItemPage from "@/app/(admin)/admin/items/[id]/edit/page";
import EditJournalPostPage from "@/app/(admin)/admin/journal/[id]/edit/page";

const ID = "71000000-0000-4000-8000-000000000001";
const params = Promise.resolve({ id: ID });
const LINK = "Открыть на сайте ↗";

beforeEach(() => {
  data.item = null;
  data.post = null;
});

describe("правка предмета: ссылка на витрину", () => {
  const item = (status: string, published_at: string | null = "2026-12-01T10:00:00Z") => ({
    id: ID, slug: "vaza", title_ru: "Ваза", status, published_at, archived_at: null, images: [],
  });

  it.each(["in_stock", "reserved", "sold"])("%s — ссылка есть", async (status) => {
    data.item = item(status);
    const html = renderToStaticMarkup(await EditItemPage({ params }));
    expect(html).toContain(LINK);
    expect(html).toContain('href="/item/vaza"');
  });

  it.each([
    ["draft", null],
    ["draft", "2026-12-01T10:00:00Z"],
    ["archived", "2026-12-01T10:00:00Z"],
  ] as const)("%s (published_at %s) — ссылки нет", async (status, published) => {
    data.item = item(status, published);
    const html = renderToStaticMarkup(await EditItemPage({ params }));
    expect(html).toContain("Ваза");
    expect(html).not.toContain(LINK);
  });
});

describe("правка статьи: ссылка на витрину", () => {
  const post = (published_at: string | null) => ({
    id: ID, slug: "kak-otlichit", title_ru: "Как отличить", published_at, cover_path: null, is_featured: false,
  });

  it("опубликована — ссылка есть", async () => {
    data.post = post("2026-01-01T10:00:00Z");
    const html = renderToStaticMarkup(await EditJournalPostPage({ params }));
    expect(html).toContain(LINK);
    expect(html).toContain('href="/journal/kak-otlichit"');
  });

  it.each([
    ["черновик", null],
    ["дата публикации в будущем", "2999-01-01T10:00:00Z"],
  ])("%s — ссылки нет", async (_n, published) => {
    data.post = post(published);
    const html = renderToStaticMarkup(await EditJournalPostPage({ params }));
    expect(html).toContain("Как отличить");
    expect(html).not.toContain(LINK);
  });
});
