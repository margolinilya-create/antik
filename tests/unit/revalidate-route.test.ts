import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const revalidatePath = vi.hoisted(() => vi.fn());
const pingIndexNow = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (fn: () => unknown) => fn(),
}));
vi.mock("@/lib/indexnow", () => ({ pingIndexNow }));
vi.mock("@/lib/env", () => ({ env: { revalidateSecret: "s3cret-for-tests" } }));

const post = async (body: unknown, secret = "s3cret-for-tests") => {
  const { POST } = await import("@/app/api/revalidate/route");
  return POST(
    new NextRequest("http://localhost/api/revalidate", {
      method: "POST",
      headers: { "x-revalidate-secret": secret, "content-type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
};
const update = (table: string, slug: string) => ({
  type: "UPDATE",
  table,
  schema: "public",
  record: { slug },
  old_record: { slug },
});

beforeEach(() => {
  revalidatePath.mockClear();
  pingIndexNow.mockClear();
});

describe("POST /api/revalidate", () => {
  it("предмет: шаблоны лендингов — с route group и типом page, адреса — как есть", async () => {
    const res = await post(update("items", "vaza"));
    expect(res.status).toBe(200);
    expect(revalidatePath).toHaveBeenCalledWith("/(storefront)/category/[slug]", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/(storefront)/era/[slug]", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/(storefront)/maker/[slug]", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/item/vaza");
    expect(revalidatePath).not.toHaveBeenCalledWith("/category/[slug]", "page");
    // В IndexNow шаблоны не уходят.
    expect(pingIndexNow).toHaveBeenCalledWith(expect.arrayContaining(["/item/vaza"]));
  });

  it("раздел: сброс layout витрины (колонка «Разделы» в подвале); в IndexNow — только адреса", async () => {
    const res = await post(update("categories", "farfor"));
    expect(res.status).toBe(200);
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(revalidatePath).toHaveBeenCalledWith("/category/farfor");
    expect(pingIndexNow).toHaveBeenCalledWith(expect.arrayContaining(["/category/farfor"]));
  });

  it("эпоха: layout не сбрасывается", async () => {
    await post(update("eras", "modern"));
    expect(revalidatePath).not.toHaveBeenCalledWith("/", "layout");
  });

  it("чужой секрет — 401, ничего не ревалидирует", async () => {
    const res = await post(update("items", "vaza"), "wrong");
    expect(res.status).toBe(401);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("кривое тело — 400", async () => {
    expect((await post("{not json")).status).toBe(400);
    expect((await post({ type: "TRUNCATE", table: "items" })).status).toBe(400);
  });

  it("таблица «constructor» — 200 и пусто, а не 500", async () => {
    const res = await post(update("constructor", "x"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ revalidated: 0 });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
