import { describe, it, expect, vi } from "vitest";

const logError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logger", () => ({ logError }));

import {
  REDIRECTABLE,
  REDIRECT_TARGET,
  createRedirectCache,
  isSafeRedirectTarget,
  lookupRedirect,
  redirectLocation,
} from "@/lib/redirects";
import { SLUG_MAX, SLUG_PATTERN } from "@/lib/validation/slug";

describe("REDIRECTABLE", () => {
  it("matches slug pages only", () => {
    for (const p of ["/item/a", "/category/b", "/era/c", "/maker/d", "/journal/e", "/item/a/"]) {
      expect(REDIRECTABLE.test(p)).toBe(true);
    }
    for (const p of ["/", "/catalog", "/item/a/opengraph-image", "/admin/items"]) {
      expect(REDIRECTABLE.test(p)).toBe(false);
    }
  });
});

describe("lookupRedirect", () => {
  const map = new Map([["/item/old", "/item/new"]]);
  it("finds a target, tolerating a trailing slash", () => {
    expect(lookupRedirect(map, "/item/old")).toBe("/item/new");
    expect(lookupRedirect(map, "/item/old/")).toBe("/item/new");
    expect(lookupRedirect(map, "/item/other")).toBeNull();
  });
});

describe("createRedirectCache", () => {
  it("fetches once per TTL and keeps the last good snapshot on errors", async () => {
    const fetchRows = vi
      .fn()
      .mockResolvedValueOnce([{ old_path: "/item/a", new_path: "/item/b" }])
      .mockRejectedValueOnce(new Error("down"));
    const get = createRedirectCache(fetchRows, 1000);
    expect((await get(0)).get("/item/a")).toBe("/item/b");
    expect((await get(500)).get("/item/a")).toBe("/item/b");
    expect(fetchRows).toHaveBeenCalledTimes(1);
    expect((await get(1500)).get("/item/a")).toBe("/item/b"); // ошибка → прошлый снимок
    expect(fetchRows).toHaveBeenCalledTimes(2);
  });
  it("shares one in-flight fetch between concurrent callers", async () => {
    const fetchRows = vi.fn().mockResolvedValue([{ old_path: "/item/a", new_path: "/item/b" }]);
    const get = createRedirectCache(fetchRows, 1000);
    const [m1, m2] = await Promise.all([get(0), get(0)]);
    expect(fetchRows).toHaveBeenCalledTimes(1);
    expect(m1).toBe(m2);
  });
  it("returns an empty map when the first fetch fails", async () => {
    const get = createRedirectCache(() => Promise.reject(new Error("down")), 1000);
    expect((await get(0)).size).toBe(0);
  });
  it("failed load is logged once per attempt: scope redirects, no error text", async () => {
    logError.mockClear();
    const fetchRows = vi
      .fn()
      .mockResolvedValueOnce([{ old_path: "/item/a", new_path: "/item/b" }])
      .mockRejectedValueOnce(new Error("slug_redirects: 503 for /item/secret-path"))
      .mockRejectedValueOnce(new Error("down"));
    const get = createRedirectCache(fetchRows, 1000);
    await get(0);
    expect(logError).not.toHaveBeenCalled();
    expect((await get(1500)).get("/item/a")).toBe("/item/b"); // прошлый снимок остался
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError.mock.calls[0][1]).toEqual({ scope: "redirects", code: null });
    expect(JSON.stringify(logError.mock.calls)).not.toContain("secret-path");
    // повтор через минуту (RETRY_MS), не раньше: внутри минуты fetch и журнал не трогаются
    await get(1500 + 500);
    expect(fetchRows).toHaveBeenCalledTimes(2);
    await get(1500 + 1000);
    expect(fetchRows).toHaveBeenCalledTimes(3);
    expect(logError).toHaveBeenCalledTimes(2);
  });
});

// Open redirect (QA D-02): строка из slug_redirects шла в url.pathname, парсер URL превращал «\» в «/»
// и выбрасывал таб и перевод строки — получалось «//evil.example», и Next отдавал абсолютный Location.
const EVIL_TARGETS = [
  "/\\evil.example",
  "/\t/evil.example",
  "/\n/evil.example",
  "/\\/evil.example",
  "//evil.example",
  "https://evil.example",
  "/%5Cevil.example",
  "/%5C/evil.example",
  "/item/a/../../admin",
  "/admin",
  "/catalog/",
  "/item/Vaza",
  "/item/" + "a".repeat(SLUG_MAX + 1),
  "",
];

describe("REDIRECT_TARGET / isSafeRedirectTarget — белый список целей, как CHECK в БД (0029)", () => {
  it("пропускает страницы со slug и ровно /catalog, /journal", () => {
    for (const p of [
      "/item/vaza-meissen-1890",
      "/category/farfor",
      "/era/xix-vek",
      "/maker/meissen",
      "/journal/kak-otlichit",
      "/catalog",
      "/journal",
      "/item/" + "a".repeat(SLUG_MAX),
    ]) {
      expect(isSafeRedirectTarget(p), p).toBe(true);
    }
  });

  it.each(EVIL_TARGETS.map((t) => [JSON.stringify(t), t]))("отклоняет %s", (_, t) => {
    expect(isSafeRedirectTarget(t)).toBe(false);
  });

  it("не строка — не цель", () => {
    for (const v of [null, undefined, 1, {}, ["/catalog"]]) expect(isSafeRedirectTarget(v)).toBe(false);
  });

  it("slug в шаблоне — тот же, что SLUG_PATTERN (lib/validation/slug.ts)", () => {
    expect(REDIRECT_TARGET.source).toContain(SLUG_PATTERN.source.replace(/^\^/, "").replace(/\$$/, ""));
  });
});

describe("redirectLocation — Location только на свой сайт", () => {
  const current = new URL("https://reliqua.ru/item/old?utm_source=share&utm_medium=tg");

  it("свой origin, путь цели, query запроса сохраняется", () => {
    const url = redirectLocation("/item/new", current);
    expect(url?.href).toBe("https://reliqua.ru/item/new?utm_source=share&utm_medium=tg");
    expect(redirectLocation("/catalog", new URL("http://127.0.0.1:4187/item/x"))?.href).toBe(
      "http://127.0.0.1:4187/catalog",
    );
  });

  it.each(EVIL_TARGETS.map((t) => [JSON.stringify(t), t]))("цель %s — редиректа нет", (_, t) => {
    expect(redirectLocation(t, current)).toBeNull();
  });
});

describe("createRedirectCache — строки с недопустимой целью пропускаются", () => {
  it("плохая цель не попадает в карту, в журнале одна запись без адреса", async () => {
    logError.mockClear();
    const get = createRedirectCache(
      () =>
        Promise.resolve([
          { old_path: "/item/a", new_path: "/item/b" },
          { old_path: "/item/r1", new_path: "/\\evil.example" },
          { old_path: "/item/r2", new_path: "/\t/evil.example" },
          { old_path: "/item/r3", new_path: "https://evil.example" },
        ]),
      1000,
    );
    const map = await get(0);
    expect(map.get("/item/a")).toBe("/item/b");
    expect(map.has("/item/r1")).toBe(false);
    expect(map.has("/item/r2")).toBe(false);
    expect(map.has("/item/r3")).toBe(false);
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError.mock.calls[0][1]).toEqual({ scope: "redirects", code: null });
    expect(JSON.stringify(logError.mock.calls)).not.toContain("evil");
  });

  it("все цели допустимы — журнал молчит", async () => {
    logError.mockClear();
    const get = createRedirectCache(() => Promise.resolve([{ old_path: "/item/a", new_path: "/catalog" }]), 1000);
    expect((await get(0)).get("/item/a")).toBe("/catalog");
    expect(logError).not.toHaveBeenCalled();
  });
});
