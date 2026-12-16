import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

const logError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logger", () => ({ logError }));
vi.mock("server-only", () => ({}));

beforeEach(() => logError.mockClear());

describe("removeStorageFiles — в журнале ни путей, ни id (отложенное a)", () => {
  it("сбой: scope, code и число файлов, без путей", async () => {
    const { removeStorageFiles } = await import("@/lib/admin/storage");
    const paths = ["items/90000000-0000-4000-8000-000000000001/a.webp", "items/90000000-0000-4000-8000-000000000001/b.webp"];
    const supabase = {
      storage: { from: () => ({ remove: async () => ({ data: [{}], error: null }) }) },
    } as never;
    expect(await removeStorageFiles(supabase, paths, "deleteItemImage")).toBe(false);
    expect(logError).toHaveBeenCalledTimes(1);
    const [message, ctx] = logError.mock.calls[0];
    expect(message).toBe("storage remove failed");
    expect(ctx).toEqual({ scope: "deleteItemImage", code: null, count: 2, removed: 1 });
    expect(JSON.stringify(logError.mock.calls)).not.toContain("90000000");
  });

  it("ошибка Storage: её код, не текст", async () => {
    const { removeStorageFiles } = await import("@/lib/admin/storage");
    const supabase = {
      storage: {
        from: () => ({ remove: async () => ({ data: null, error: { statusCode: "403", message: "items/9/a.webp denied" } }) }),
      },
    } as never;
    await removeStorageFiles(supabase, ["items/9/a.webp"], "deleteDraftItem");
    expect(JSON.stringify(logError.mock.calls)).not.toContain("items/");
    expect(logError.mock.calls[0][1]).toMatchObject({ scope: "deleteDraftItem", count: 1, removed: 0 });
  });
});

describe("onRequestError — шаблон маршрута вместо адреса, без повтора QueryError (отложенное b)", () => {
  const ctx = { routerKind: "App Router", routePath: "/(admin)/admin/items/[id]/edit", routeType: "render" } as const;

  it("пишет шаблон маршрута, не путь с id", async () => {
    const { onRequestError } = await import("@/instrumentation");
    await onRequestError(new Error("private@example.test"), { path: "/admin/items/90000000-0000-4000-8000-000000000001/edit?x=1", method: "GET", headers: {} }, ctx as never);
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError.mock.calls[0][1]).toEqual({ route: "/(admin)/admin/items/[id]/edit", routeType: "render", method: "GET" });
    expect(JSON.stringify(logError.mock.calls)).not.toContain("90000000");
    expect(JSON.stringify(logError.mock.calls)).not.toContain("private@example.test");
  });

  it("QueryError уже записан запросом — второй записи нет", async () => {
    const { onRequestError } = await import("@/instrumentation");
    const { QueryError } = await import("@/lib/queries/result");
    await onRequestError(new QueryError("getItemForEdit", "57014"), { path: "/admin", method: "GET", headers: {} }, ctx as never);
    const fromReact = Object.assign(new Error("getItemForEdit: 57014"), { name: "QueryError" });
    await onRequestError(fromReact, { path: "/admin", method: "GET", headers: {} }, ctx as never);
    expect(logError).not.toHaveBeenCalled();
  });
});

describe("DEFAULT_OG_IMAGE — из app/opengraph-image.tsx, без копии (отложенное d)", () => {
  it("размер, alt и тип совпадают с карточкой сайта", async () => {
    vi.doMock("next/og", () => ({ ImageResponse: class {} }));
    const og = await import("@/app/opengraph-image");
    const { DEFAULT_OG_IMAGE } = await import("@/lib/seo/meta");
    expect(DEFAULT_OG_IMAGE).toEqual({
      url: "/opengraph-image",
      width: og.size.width,
      height: og.size.height,
      type: og.contentType,
      alt: og.alt,
    });
    const src = readFileSync("lib/seo/meta.ts", "utf8");
    expect(src).not.toMatch(/width:\s*1200/);
    expect(src).not.toContain("RELIQUA — антикварная галерея\"");
  });
});

describe("buildBrandJsonLd — без неиспользуемых полей (отложенное c)", () => {
  it("тип параметра не требует country и founded", () => {
    const src = readFileSync("lib/seo/jsonld.ts", "utf8");
    const sig = src.slice(src.indexOf("export function buildBrandJsonLd"), src.indexOf(") {", src.indexOf("export function buildBrandJsonLd")));
    expect(sig).not.toMatch(/country|founded/);
  });
});
