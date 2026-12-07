import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidatePath = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/server", () => ({ after: (fn: () => unknown) => fn() }));
vi.mock("@/lib/indexnow", () => ({ pingIndexNow: vi.fn() }));
vi.mock("@/lib/supabase/auth", () => {
  const admin = { id: "u1", email: null, role: "owner", full_name: null };
  return { getAdminUser: async () => admin, ensureAdmin: async () => admin, ensureOwner: async () => admin };
});

const calls = vi.hoisted(() => [] as [string, unknown[]][]);
const db = vi.hoisted(() => ({
  result: { data: { slug: "testovyj-dom" } as unknown, error: null as unknown, count: 1 },
}));
vi.mock("@/lib/supabase/server", () => {
  const query = (): unknown =>
    new Proxy(
      {},
      {
        get: (_t, p) =>
          p === "then"
            ? (ok: (v: unknown) => unknown) => Promise.resolve(db.result).then(ok)
            : (...args: unknown[]) => {
                calls.push([String(p), args]);
                return query();
              },
      },
    );
  return { createClient: async () => ({ from: () => query(), rpc: () => query() }) };
});

import { updateTaxonomyTerm } from "@/app/(admin)/admin/actions";

const M1 = "60000000-0000-4000-8000-0000000000a1";
const C1 = "60000000-0000-4000-8000-0000000000c1";
const patch = () => calls.find(([n]) => n === "update")?.[1][0] as Record<string, unknown> | undefined;

beforeEach(() => {
  calls.length = 0;
  revalidatePath.mockClear();
});

describe("updateTaxonomyTerm — поля мастера", () => {
  it("поля бренда уходят в update, пустые строки → null, пробелы обрезаются", async () => {
    const res = await updateTaxonomyTerm("makers", M1, {
      name_ru: "Тестовый дом",
      slug: "testovyj-dom",
      maker: {
        name_en: "  Test House ",
        country: "",
        founded: "1840-е",
        tagline_ru: "Короткая строка",
        bio_ru: "Абзац",
        is_featured: true,
      },
    });
    expect(res).toEqual({ ok: true });
    expect(patch()).toMatchObject({
      name_en: "Test House",
      country: null,
      founded: "1840-е",
      tagline_ru: "Короткая строка",
      bio_ru: "Абзац",
      is_featured: true,
    });
    expect(revalidatePath.mock.calls.map((c) => c[0])).toEqual(
      expect.arrayContaining(["/maker/testovyj-dom", "/brands", "/"]),
    );
  });

  it("у категории поля мастера игнорируются", async () => {
    await updateTaxonomyTerm("categories", C1, {
      name_ru: "Фарфор",
      slug: "farfor",
      maker: { name_en: "x", is_featured: true },
    });
    expect(patch()).not.toHaveProperty("name_en");
    expect(patch()).not.toHaveProperty("is_featured");
  });

  it("слишком длинный девиз — ошибка до запроса", async () => {
    const res = await updateTaxonomyTerm("makers", M1, {
      name_ru: "Тестовый дом",
      maker: { tagline_ru: "я".repeat(201), is_featured: false },
    });
    expect(res.error).toMatch(/Девиз/);
    expect(patch()).toBeUndefined();
  });
});
